const crypto = require('crypto');
const https = require('https');

const SESSION_TTL_MS = 15 * 60 * 1000;
const MAX_QUESTIONS = 12;
const sessions = new Map(); // chatId -> session

const FALLBACK_QUESTIONS = [
  'هل الشخصية أو الشيء حقيقي وموجود في الواقع؟',
  'هل يرتبط بعالم الأنمي أو الألعاب أو السينما؟',
  'هل هو إنسان أو شخصية ذات طابع بشري؟',
  'هل يشتهر بقدرات خارقة أو مهارة استثنائية؟',
  'هل ظهر بقوة في العصر الحديث أو السوشيال ميديا؟'
];

const CHOICE_LABELS = {
  yes: 'نعم',
  no: 'لا',
  maybe: 'من الممكن',
  probably_not: 'الظاهر لا',
  unknown: 'انا لا اعلم'
};

const TEXT_TO_CHOICE = {
  'نعم': 'yes',
  'لا': 'no',
  'من الممكن': 'maybe',
  'الظاهر لا': 'probably_not',
  'انا لا اعلم': 'unknown',
  'أنا لا أعلم': 'unknown'
};

function normalizeJid(jid) {
  return String(jid || '').split('@')[0].split(':')[0].replace(/\D/g, '');
}

function sameUser(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  const na = normalizeJid(a);
  const nb = normalizeJid(b);
  return Boolean(na && nb && na === nb);
}

function cleanupExpired() {
  const now = Date.now();
  for (const [chatId, s] of sessions.entries()) {
    if (!s || now - s.updatedAt > SESSION_TTL_MS) {
      sessions.delete(chatId);
    }
  }
}

async function safeReact(sock, chatId, msg, emoji) {
  if (!sock?.sendMessage || !msg?.key?.id) return;
  try {
    await sock.sendMessage(chatId, { react: { text: emoji, key: msg.key } });
  } catch (_) {}
}

function buildPercentBar(percent) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const blocks = clamped === 0 ? 0 : Math.max(1, Math.round(clamped / 10));
  return `*🌙[${'█'.repeat(blocks)}]${clamped}%🌙*`;
}

function httpGetJson(url, headers = {}) {
  return new Promise((resolve) => {
    try {
      const req = https.get(url, { headers }, (res) => {
        if (res.statusCode < 200 || res.statusCode >= 300) return resolve(null);
        let raw = '';
        res.on('data', (d) => (raw += d));
        res.on('end', () => {
          try {
            resolve(JSON.parse(raw));
          } catch (_) {
            resolve(null);
          }
        });
      });
      req.on('error', () => resolve(null));
      req.setTimeout(12000, () => {
        req.destroy();
        resolve(null);
      });
    } catch (_) {
      resolve(null);
    }
  });
}

function downloadBuffer(url) {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    try {
      const req = https.get(url, { headers: { 'User-Agent': 'LunarBot/1.0' } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return resolve(downloadBuffer(res.headers.location));
        }
        if (res.statusCode !== 200) return resolve(null);
        const chunks = [];
        res.on('data', (d) => chunks.push(d));
        res.on('end', () => {
          const buf = Buffer.concat(chunks);
          resolve(buf.length > 800 ? buf : null);
        });
      });
      req.on('error', () => resolve(null));
      req.setTimeout(12000, () => {
        req.destroy();
        resolve(null);
      });
    } catch (_) {
      resolve(null);
    }
  });
}

function getGeminiKey() {
  return process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
}

async function askGeminiGenie(history, forceGuess = false) {
  const apiKey = getGeminiKey();
  if (!apiKey) {
    if (forceGuess) return { guess: 'شخصية غامضة', confidence: 100 };
    const idx = Math.min(history.length, FALLBACK_QUESTIONS.length - 1);
    return {
      question: FALLBACK_QUESTIONS[idx],
      confidence: Math.min(85, 15 + history.length * 14),
      readyToGuess: history.length >= MAX_QUESTIONS
    };
  }

  const transcript = history
    .map((h, i) => `${i + 1}. س: ${h.question} | ج: ${h.answerLabel}`)
    .join('\n');

  const prompt = [
    'أنت نظام "المارد" (Akinator) لتخمين أي شخصية أو كيان أو شيء يفكر فيه اللاعب.',
    'قواعد صارمة:',
    '- أجب بصيغة JSON فقط بدون أي نص إضافي أو markdown.',
    '- الأسئلة يجب أن تكون قصيرة وواضحة ومختلفة عن الأسئلة السابقة.',
    `- عدد الأسئلة حتى الآن: ${history.length} من أقصى حد ${MAX_QUESTIONS}.`,
    forceGuess
      ? '- يجب الآن إصدار التخمين النهائي: {"done":true,"guess":"اسم الشخصية أو الشيء","confidence":100}'
      : '- إذا أصبحت واثقاً جداً (بعد 5 أسئلة على الأقل) أرجع {"done":true,"guess":"الاسم","confidence":100}، وإلا أرجع {"done":false,"question":"السؤال التالي","confidence":رقم_بين_15_و_92}.',
    transcript ? `سجل الإجابات:\n${transcript}` : 'لا توجد إجابات بعد.'
  ].join('\n');

  const body = JSON.stringify({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.6 }
  });

  const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
  for (const model of models) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const parsed = await new Promise((resolve) => {
      try {
        const url = new URL(endpoint);
        const req = https.request(
          {
            hostname: url.hostname,
            path: url.pathname + url.search,
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(body)
            }
          },
          (res) => {
            let raw = '';
            res.on('data', (d) => (raw += d));
            res.on('end', () => {
              if (res.statusCode < 200 || res.statusCode >= 300) return resolve(null);
              try {
                const j = JSON.parse(raw);
                const txt = j?.candidates?.[0]?.content?.parts?.map((p) => p?.text || '').join('') || '';
                const clean = txt.replace(/```json|```/gi, '').trim();
                resolve(JSON.parse(clean));
              } catch (_) {
                resolve(null);
              }
            });
          }
        );
        req.on('error', () => resolve(null));
        req.setTimeout(15000, () => {
          req.destroy();
          resolve(null);
        });
        req.write(body);
        req.end();
      } catch (_) {
        resolve(null);
      }
    });

    if (parsed && (parsed.question || parsed.guess)) {
      return parsed;
    }
  }

  if (forceGuess) return { done: true, guess: 'شخصية غامضة', confidence: 100 };
  const idx = Math.min(history.length, FALLBACK_QUESTIONS.length - 1);
  return {
    done: false,
    question: FALLBACK_QUESTIONS[idx],
    confidence: Math.min(85, 15 + history.length * 14)
  };
}

async function fetchCharacterImageFromGoogle(characterName) {
  const cseKey = process.env.GOOGLE_CSE_KEY || '';
  const cseCx = process.env.GOOGLE_CSE_CX || '';

  if (cseKey && cseCx) {
    const q = encodeURIComponent(`${characterName} character`);
    const url = `https://www.googleapis.com/customsearch/v1?key=${encodeURIComponent(cseKey)}&cx=${encodeURIComponent(cseCx)}&searchType=image&num=3&q=${q}`;
    const data = await httpGetJson(url);
    const items = Array.isArray(data?.items) ? data.items : [];
    for (const item of items) {
      const buf = await downloadBuffer(item?.link);
      if (buf) return buf;
    }
  }

  // Fallback مجاني من ويكيبيديا لجلب صورة الشخصية/الكيان تلقائياً
  const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages&piprop=original&titles=${encodeURIComponent(characterName)}&redirects=1`;
  const wiki = await httpGetJson(searchUrl, { 'User-Agent': 'LunarBot/1.0' });
  const pages = wiki?.query?.pages ? Object.values(wiki.query.pages) : [];
  for (const p of pages) {
    const imgUrl = p?.original?.source;
    if (imgUrl) {
      const buf = await downloadBuffer(imgUrl);
      if (buf) return buf;
    }
  }

  return null;
}

async function sendGenieButtons(sock, chatId, bodyText, buttons, quotedMsg) {
  const quickReplyButtons = buttons.map((b) => ({
    name: 'quick_reply',
    buttonParamsJson: JSON.stringify({
      display_text: b.displayText,
      id: b.id
    })
  }));

  try {
    await sock.relayMessage(
      chatId,
      {
        viewOnceMessage: {
          message: {
            interactiveMessage: {
              body: { text: bodyText },
              nativeFlowMessage: { buttons: quickReplyButtons }
            }
          }
        }
      },
      { messageId: crypto.randomBytes(8).toString('hex').toUpperCase() }
    );
    return;
  } catch (_) {}

  try {
    await sock.sendMessage(
      chatId,
      { text: bodyText, interactiveButtons: quickReplyButtons },
      quotedMsg ? { quoted: quotedMsg } : undefined
    );
    return;
  } catch (_) {}

  const fallback = buttons.map((b, i) => `${i + 1}. ${b.displayText}`).join('\n');
  await sock.sendMessage(chatId, { text: `${bodyText}\n\n${fallback}` }, quotedMsg ? { quoted: quotedMsg } : undefined);
}

async function sendStartLobby(sock, chatId, msg, session) {
  await sendGenieButtons(
    sock,
    chatId,
    '*🌙مرحبا انا المارد لنبدأ التخمين🌙*',
    [
      { id: `genie_start_${session.id}`, displayText: 'لنبدأ🧞‍♂️' },
      { id: `genie_cancel_lobby_${session.id}`, displayText: 'الغاء اللعبة❌' }
    ],
    msg
  );
}

async function sendQuestionCard(sock, chatId, msg, session) {
  const qNum = session.history.length + 1;
  const percent = session.confidence || 20;

  const bodyText = [
    '*🌙سؤال المارد/𝐺𝑒𝑛𝑖𝑒 𝑄𝑢𝑒𝑠𝑡𝑖𝑜𝑛🌙*',
    '*🌙سؤال🌙*',
    `*🌙رقم السؤال: ${qNum}🌙*`,
    `*🌙${session.currentQuestion}🌙*`,
    '*🌙نسبة التخمين:🌙*',
    buildPercentBar(percent)
  ].join('\n');

  await sendGenieButtons(
    sock,
    chatId,
    bodyText,
    [
      { id: `genie_ans_yes_${session.id}`, displayText: 'نعم' },
      { id: `genie_ans_no_${session.id}`, displayText: 'لا' },
      { id: `genie_ans_maybe_${session.id}`, displayText: 'من الممكن' },
      { id: `genie_ans_probably_not_${session.id}`, displayText: 'الظاهر لا' },
      { id: `genie_ans_unknown_${session.id}`, displayText: 'انا لا اعلم' },
      { id: `genie_cancel_${session.id}`, displayText: '❌الغاء اللعبة❌' }
    ],
    msg
  );
}

async function advanceGenie(sock, chatId, msg, session, onGameWin) {
  const forceGuess = session.history.length >= MAX_QUESTIONS;
  const decision = await askGeminiGenie(session.history, forceGuess);

  if (decision?.done && decision?.guess) {
    sessions.delete(chatId);
    const name = String(decision.guess).trim();
    const caption = `*🌙انا اتوقع شخصية ${name}🌙*`;
    const imgBuf = await fetchCharacterImageFromGoogle(name);

    if (imgBuf) {
      await sock.sendMessage(chatId, { image: imgBuf, caption }, msg ? { quoted: msg } : undefined);
    } else {
      await sock.sendMessage(chatId, { text: caption }, msg ? { quoted: msg } : undefined);
    }

    if (typeof onGameWin === 'function') {
      await onGameWin(session.ownerJid);
    }
    return;
  }

  session.currentQuestion = String(decision?.question || FALLBACK_QUESTIONS[0]).trim();
  session.confidence = Math.max(15, Math.min(92, Number(decision?.confidence) || 20));
  session.updatedAt = Date.now();
  await sendQuestionCard(sock, chatId, msg, session);
}

async function handleMarid({ sock, msg, jid, sender, text, sessionId = 'lunar', onGameWin }) {
  cleanupExpired();
  const cleanText = String(text || '').trim();
  const isStartCmd = cleanText === '.مارد' || cleanText.startsWith('.مارد ');

  if (isStartCmd) {
    const active = sessions.get(jid);
    if (active && Date.now() - active.updatedAt <= SESSION_TTL_MS) {
      await safeReact(sock, jid, msg, '❌');
      await sock.sendMessage(jid, { text: '*🌙يوجد لعبة مارد بالفعل🌙*' }, msg ? { quoted: msg } : undefined);
      return true;
    }

    const session = {
      id: crypto.randomBytes(4).toString('hex'),
      sessionId,
      ownerJid: sender,
      stage: 'lobby',
      history: [],
      currentQuestion: null,
      confidence: 0,
      updatedAt: Date.now()
    };
    sessions.set(jid, session);

    await safeReact(sock, jid, msg, '🧞‍♂️');
    await sendStartLobby(sock, jid, msg, session);
    return true;
  }

  const session = sessions.get(jid);
  if (!session || !sameUser(sender, session.ownerJid)) return false;

  if (session.stage === 'lobby') {
    if (cleanText === 'لنبدأ🧞‍♂️' || cleanText === 'لنبدأ') {
      session.stage = 'playing';
      await advanceGenie(sock, jid, msg, session, onGameWin);
      return true;
    }
    if (cleanText === 'الغاء اللعبة❌' || cleanText === 'الغاء اللعبة') {
      sessions.delete(jid);
      await sock.sendMessage(jid, { text: '*🌙تم الغاء لعبة المارد🌙*' }, msg ? { quoted: msg } : undefined);
      return true;
    }
    return false;
  }

  if (cleanText === '❌الغاء اللعبة❌' || cleanText === 'الغاء اللعبة') {
    sessions.delete(jid);
    await sock.sendMessage(jid, { text: '*🌙تم الغاء اللعبة🌙*' }, msg ? { quoted: msg } : undefined);
    return true;
  }

  const choiceKey = TEXT_TO_CHOICE[cleanText];
  if (!choiceKey) return false;

  session.history.push({
    question: session.currentQuestion,
    choiceKey,
    answerLabel: CHOICE_LABELS[choiceKey]
  });
  await advanceGenie(sock, jid, msg, session, onGameWin);
  return true;
}

async function handleAkinatorInteraction(interactiveId, ctx, sock, sessionId = 'lunar', onGameWin) {
  cleanupExpired();
  const chatId = ctx?.chat;
  const sender = ctx?.sender;
  const msg = ctx?.raw;
  if (!chatId || !interactiveId) return;

  const session = sessions.get(chatId);
  if (!session) return;
  if (sender && !sameUser(sender, session.ownerJid)) return;

  const id = String(interactiveId);
  if (!id.endsWith(`_${session.id}`)) return;

  if (id.startsWith('genie_cancel_lobby_')) {
    sessions.delete(chatId);
    await sock.sendMessage(chatId, { text: '*🌙تم الغاء لعبة المارد🌙*' });
    return;
  }

  if (id.startsWith('genie_cancel_')) {
    sessions.delete(chatId);
    await sock.sendMessage(chatId, { text: '*🌙تم الغاء اللعبة🌙*' });
    return;
  }

  if (id.startsWith('genie_start_')) {
    session.stage = 'playing';
    await advanceGenie(sock, chatId, msg, session, onGameWin);
    return;
  }

  const match = id.match(/^genie_ans_(yes|no|maybe|probably_not|unknown)_/);
  if (!match) return;

  const choiceKey = match[1];
  session.history.push({
    question: session.currentQuestion,
    choiceKey,
    answerLabel: CHOICE_LABELS[choiceKey]
  });
  await advanceGenie(sock, chatId, msg, session, onGameWin);
}

module.exports = {
  handleMarid,
  handleAkinatorInteraction
};
