const fs = require('fs');
const path = require('path');
const {
  prepareWAMessageMedia,
  generateWAMessageFromContent,
  proto
} = require('@whiskeysockets/baileys');

const API = 'https://api.nezuko-wa.web.id/api/games/akinator';
const DATA_FILE = path.join(__dirname, 'bot_data.json');
const games = (globalThis.__lunarAkinatorGames ??= new Map());
const answers = ['نعم', 'لا', 'أنا لا أعلم', 'من الممكن', 'الظاهر لا'];
const WIN_REWARD_LC = 150;

function loadData() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return { users: {}, missions: {} };
    }
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (!raw.users || typeof raw.users !== 'object') raw.users = {};
    if (!raw.missions || typeof raw.missions !== 'object') raw.missions = {};
    return raw;
  } catch {
    return { users: {}, missions: {} };
  }
}

function saveData(data) {
  try {
    const tmp = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
    fs.renameSync(tmp, DATA_FILE);
  } catch (err) {
    console.error('[MARID SAVE ERR]', err);
  }
}

function rewardUserLC(userId, amount = WIN_REWARD_LC) {
  const data = loadData();
  if (!data.users[userId]) {
    data.users[userId] = { lc: 0, xp: 0, level: 1, wins: 0 };
  }
  data.users[userId].lc = Number(data.users[userId].lc || 0) + Number(amount || 0);
  data.users[userId].wins = Number(data.users[userId].wins || 0) + 1;
  saveData(data);
  return data.users[userId].lc;
}

async function request(params) {
  const url = new URL(API);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      url.searchParams.set(key, String(value));
    }
  }

  const response = await fetch(url, {
    signal: AbortSignal.timeout(20000),
    headers: { accept: 'application/json' }
  });

  if (!response.ok) throw new Error(`API HTTP ${response.status}`);

  const data = await response.json();
  if (!data.success) throw new Error(data.message || 'تعذر تنفيذ طلب اللعبة');
  return data;
}

async function sendButtons(sock, chat, text, buttons, quoted, imageUrl = null) {
  const nativeButtons = buttons.map((button) => ({
    name: 'quick_reply',
    buttonParamsJson: JSON.stringify({
      display_text: button.label,
      id: button.id
    })
  }));

  const interactive = {
    body: { text },
    footer: { text: 'LUNAR BOT • BY MOONLIGHT' },
    nativeFlowMessage: {
      buttons: nativeButtons
    }
  };

  if (imageUrl && /^https?:\/\//i.test(imageUrl)) {
    try {
      const media = await prepareWAMessageMedia(
        { image: { url: imageUrl } },
        { upload: sock.waUploadToServer }
      );

      interactive.header = {
        title: '🧞 𝑨𝑲𝑰𝑵𝑨𝑻𝑶𝑹 • LUNAR',
        hasMediaAttachment: true,
        imageMessage: media.imageMessage
      };
    } catch (error) {
      console.error('[AKINATOR IMAGE]', error);
    }
  }

  try {
    const generated = generateWAMessageFromContent(
      chat,
      {
        viewOnceMessage: {
          message: {
            messageContextInfo: {
              deviceListMetadata: {},
              deviceListMetadataVersion: 2
            },
            interactiveMessage: proto.Message.InteractiveMessage.create(interactive)
          }
        }
      },
      { userJid: sock.user?.id, quoted }
    );

    await sock.relayMessage(chat, generated.message, {
      messageId: generated.key.id
    });
  } catch (err) {
    console.error('[AKINATOR BUTTONS FALLBACK]', err);
    const fallbackText =
      `${text}\n\n` +
      buttons.map((b, i) => `${i + 1}. ${b.label}`).join('\n') +
      `\n\nLUNAR BOT • BY MOONLIGHT`;
    if (imageUrl && /^https?:\/\//i.test(imageUrl)) {
      await sock.sendMessage(chat, { image: { url: imageUrl }, caption: fallbackText }, { quoted });
    } else {
      await sock.sendMessage(chat, { text: fallbackText }, { quoted });
    }
  }
}

function gameKey(sessionId, chat) {
  return `${sessionId || 'lunar'}:${chat}`;
}

function questionText(data) {
  return [
    '╭━━━〔 🧞 𝑨𝑲𝑰𝑵𝑨𝑻𝑶𝑹 • LUNAR 〕━━━╮',
    '',
    `❔ ${data.question || 'فكر في شخصية وسأحاول تخمينها.'}`,
    '',
    `📍 السؤال رقم: ${data.step ?? '-'}`,
    `🎯 نسبة التقدم: ${Math.round(Number(data.trouvitude) || 0)}%`,
    '',
    'اختر إجابتك من الأزرار بالأسفل أو اكتب (1-5) / رجوع / إلغاء.'
  ].join('\n');
}

async function showQuestion(sock, chat, data, quoted) {
  await sendButtons(
    sock,
    chat,
    questionText(data),
    [
      ...answers.map((label, index) => ({
        label,
        id: `lunar_aki_answer_${index}`
      })),
      { label: '↩️ رجوع', id: 'lunar_aki_back' },
      { label: '❌ إلغاء اللعبة', id: 'lunar_aki_cancel' }
    ],
    quoted
  );
}

function getGuess(data) {
  return typeof data.guess === 'object' && data.guess !== null
    ? data.guess
    : data;
}

function guessDetails(data) {
  const guess = getGuess(data);
  const name =
    guess.name ||
    guess.title ||
    guess.character ||
    guess.nom ||
    'الشخصية التي أفكر بها';
  const description = guess.description || guess.desc || '';
  const probability =
    guess.probability_percent ??
    guess.probability ??
    guess.proba ??
    data.probability_percent ??
    data.probability;

  return [
    '╭━━━〔 🧞 𝑨𝑲𝑰𝑵𝑨𝑻𝑶𝑹 • LUNAR 〕━━━╮',
    '',
    '✨ أعتقد أنني عرفت الشخصية!',
    '',
    `🎭 التخمين: ${name}`,
    description ? `📝 ${description}` : '',
    probability !== undefined
      ? `🎯 نسبة الثقة: ${Math.round(Number(probability))}%`
      : '',
    '',
    'هل هذا هو تخمينك الصحيح؟'
  ]
    .filter(Boolean)
    .join('\n');
}

async function showResult(sock, chat, data, quoted) {
  const guess = getGuess(data);
  const photo = guess.photo || data.photo || null;

  await sendButtons(
    sock,
    chat,
    guessDetails(data),
    [
      { label: '✅ صحيح', id: 'lunar_aki_correct' },
      { label: '❌ خطأ، جرّب تاني', id: 'lunar_aki_wrong' },
      { label: 'إنهاء اللعبة', id: 'lunar_aki_cancel' }
    ],
    quoted,
    photo
  );
}

async function startAkinator(message, sock, sessionId = 'lunar') {
  const chat = message.chat;
  const key = gameKey(sessionId, chat);
  const owner = String(
    message.sender ||
      message.key?.participant ||
      message.raw?.key?.participant ||
      ''
  );

  if (!owner) {
    await sock.sendMessage(
      chat,
      { text: '❌ تعذر تحديد صاحب اللعبة.' },
      { quoted: message.raw }
    );
    return;
  }

  if (games.has(key)) {
    await sock.sendMessage(
      chat,
      {
        text: '🧞 فيه لعبة مارد شغالة بالفعل في الجروب!\nلازم تخلص اللعبة الحالية الأول.'
      },
      { quoted: message.raw }
    );
    return;
  }

  const game = { owner, starting: true, phase: 'question' };
  games.set(key, game);

  try {
    const data = await request({ action: 'start' });
    game.session = data.session;
    game.starting = false;
    game.phase = data.guess ? 'guess' : 'question';

    if (data.guess) {
      await showResult(sock, chat, data, message.raw);
    } else {
      await showQuestion(sock, chat, data, message.raw);
    }
  } catch (error) {
    if (games.get(key) === game) games.delete(key);
    await sock.sendMessage(
      chat,
      { text: `❌ تعذر تشغيل المارد: ${error.message}` },
      { quoted: message.raw }
    );
  }
}

async function handleAkinatorInteraction(id, message, sock, sessionId = 'lunar', onGameWin = null) {
  if (!id || (!id.startsWith('lunar_aki_') && !id.startsWith('conan_aki_'))) return false;
  const normalizedId = id.replace(/^conan_aki_/, 'lunar_aki_');

  const chat = message.chat;
  const key = gameKey(sessionId, chat);
  const game = games.get(key);

  const sender = String(
    message.sender ||
      message.key?.participant ||
      message.raw?.key?.participant ||
      ''
  );

  if (game && sender !== game.owner) {
    await sock.sendMessage(
      chat,
      { text: '⛔ الأزرار دي خاصة بالشخص اللي بدأ لعبة المارد.' },
      { quoted: message.raw }
    );
    return true;
  }

  if (game?.starting) {
    await sock.sendMessage(
      chat,
      { text: '⏳ استنى، المارد بيجهز اللعبة.' },
      { quoted: message.raw }
    );
    return true;
  }

  if (normalizedId === 'lunar_aki_cancel') {
    if (game?.session) {
      request({ action: 'delete', session: game.session }).catch(() => {});
    }
    games.delete(key);
    await sock.sendMessage(chat, { text: '🧞 تم إنهاء لعبة المارد.' });
    return true;
  }

  if (!game?.session) {
    await sock.sendMessage(
      chat,
      { text: '⚠️ مفيش لعبة مارد شغالة هنا. اكتب .مارد لبدء لعبة جديدة.' }
    );
    return true;
  }

  try {
    let data;

    if (normalizedId.startsWith('lunar_aki_answer_')) {
      const answer = Number(normalizedId.slice('lunar_aki_answer_'.length));
      if (!Number.isInteger(answer) || answer < 0 || answer > 4) return true;

      data = await request({
        action: 'answer',
        session: game.session,
        answer
      });
    } else if (normalizedId === 'lunar_aki_back') {
      data = await request({
        action: 'back',
        session: game.session
      });
    } else if (normalizedId === 'lunar_aki_wrong') {
      data = await request({
        action: 'wrong',
        session: game.session
      });
    } else if (normalizedId === 'lunar_aki_correct') {
      await request({ action: 'delete', session: game.session }).catch(() => {});
      games.delete(key);
      const balanceLC = rewardUserLC(sender, WIN_REWARD_LC);
      if (typeof onGameWin === 'function') {
        try {
          await onGameWin(sender, 'marid');
        } catch {}
      }
      await sock.sendMessage(
        chat,
        {
          text:
            `🎉 المارد عرف الشخصية بنجاح!\n` +
            `💰 الجائزة: *+${WIN_REWARD_LC} LC*\n` +
            `💳 رصيدك الحالي: *${balanceLC} LC*\n\n` +
            `شكراً للعب مع LUNAR BOT.`
        }
      );
      return true;
    } else {
      return false;
    }

    game.phase = data.guess ? 'guess' : 'question';
    if (data.guess) {
      await showResult(sock, chat, data, message.raw);
    } else {
      await showQuestion(sock, chat, data, message.raw);
    }
  } catch (error) {
    await sock.sendMessage(
      chat,
      { text: `❌ حصل خطأ أثناء اللعبة: ${error.message}` }
    );
  }

  return true;
}

async function handleMarid({ sock, msg, jid, sender, text, sessionId = 'lunar', onGameWin = null }) {
  const trimmed = (text || '').trim();
  const wrappedMessage = {
    chat: jid,
    sender,
    raw: msg,
    key: msg?.key
  };

  if (trimmed === '.مارد' || trimmed.startsWith('.مارد ')) {
    await startAkinator(wrappedMessage, sock, sessionId);
    return true;
  }

  const key = gameKey(sessionId, jid);
  const game = games.get(key);
  if (!game) return false;

  const lower = trimmed.toLowerCase();
  if (lower === '.انسحاب' || lower === '.الغاء' || lower === '.إلغاء' || lower === 'إلغاء اللعبة') {
    return handleAkinatorInteraction('lunar_aki_cancel', wrappedMessage, sock, sessionId, onGameWin);
  }

  if (game.phase === 'guess') {
    if (['صحيح', 'نعم', 'اه', 'ايه', '1'].includes(lower)) {
      return handleAkinatorInteraction('lunar_aki_correct', wrappedMessage, sock, sessionId, onGameWin);
    }
    if (['خطأ', 'غلط', 'لا', '2'].includes(lower)) {
      return handleAkinatorInteraction('lunar_aki_wrong', wrappedMessage, sock, sessionId, onGameWin);
    }
    return false;
  }

  if (['رجوع', 'باك', 'back'].includes(lower)) {
    return handleAkinatorInteraction('lunar_aki_back', wrappedMessage, sock, sessionId, onGameWin);
  }

  const mapIdx = {
    '1': 0, 'نعم': 0, 'اه': 0, 'ايه': 0, 'اي': 0, 'صح': 0,
    '2': 1, 'لا': 1, 'لأ': 1, 'غلط': 1,
    '3': 2, 'أنا لا أعلم': 2, 'انا لا اعلم': 2, 'مش متأكد': 2, 'لا اعرف': 2,
    '4': 3, 'من الممكن': 3, 'ممكن': 3,
    '5': 4, 'الظاهر لا': 4, 'الظاهر': 4
  };

  if (Object.prototype.hasOwnProperty.call(mapIdx, lower)) {
    return handleAkinatorInteraction(
      `lunar_aki_answer_${mapIdx[lower]}`,
      wrappedMessage,
      sock,
      sessionId,
      onGameWin
    );
  }

  return false;
}

module.exports = {
  startAkinator,
  handleAkinatorInteraction,
  handleMarid
};
