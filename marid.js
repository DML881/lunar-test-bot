'use strict';

const axios = require('axios');

let BaileysButtons = null;
try {
  BaileysButtons = require('baileys-buttons');
} catch (_) {
  BaileysButtons = null;
}

const AKI_SERVERS = [
  'https://srv13.akinator.com:9332/ws',
  'https://srv11.akinator.com:9332/ws',
  'https://srv6.akinator.com:9332/ws',
  'https://api.akinator.com/ws'
];
const AKI_TIMEOUT = 20000;
const SESSION_TTL_MS = 15 * 60 * 1000;

global.lunarAki = global.lunarAki || {};

const BTNS = [
  { t: 'نعم', code: '0' },
  { t: 'لا', code: '1' },
  { t: 'لا أعلم', code: '2' },
  { t: 'من الممكن', code: '3' },
  { t: 'غالباً لا', code: '4' },
  { t: 'إلغاء ❌', code: 'cancel' }
];

function cleanupExpiredSessions() {
  const now = Date.now();
  for (const chatId of Object.keys(global.lunarAki)) {
    const chatSessions = global.lunarAki[chatId];
    if (!chatSessions || typeof chatSessions !== 'object') continue;
    for (const senderId of Object.keys(chatSessions)) {
      const s = chatSessions[senderId];
      if (!s || now - (s.updatedAt || 0) > SESSION_TTL_MS) {
        delete chatSessions[senderId];
      }
    }
    if (Object.keys(chatSessions).length === 0) {
      delete global.lunarAki[chatId];
    }
  }
}

function getChatJid(msg) {
  return msg?.key?.remoteJid || msg?.chat || '';
}

function getSenderJid(sock, msg) {
  return (
    msg?.key?.participant ||
    msg?.participant ||
    msg?.sender ||
    (msg?.key?.fromMe ? sock?.user?.id : '') ||
    getChatJid(msg)
  );
}

function extractCommandText(msg, explicitText = '') {
  if (typeof explicitText === 'string' && explicitText.trim()) {
    return explicitText.trim();
  }

  const m = msg?.message || {};
  const btnResp = m.buttonsResponseMessage?.selectedButtonId;
  if (btnResp) return String(btnResp).trim();

  const tplResp = m.templateButtonReplyMessage?.selectedId;
  if (tplResp) return String(tplResp).trim();

  const nativeJson = m.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson;
  if (nativeJson) {
    try {
      const parsed = JSON.parse(nativeJson);
      if (parsed?.id) return String(parsed.id).trim();
    } catch (_) {}
  }

  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    ''
  ).trim();
}

async function postAki(endpoint, params) {
  let lastErr = null;
  for (const base of AKI_SERVERS) {
    try {
      const { data } = await axios.post(`${base}/${endpoint}`, null, {
        timeout: AKI_TIMEOUT,
        params
      });
      if (data?.parameters) return { data, base };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('ALL_AKI_SERVERS_FAILED');
}

async function sendText(sock, chatId, text, quoted, safeSend) {
  if (typeof safeSend === 'function') {
    return safeSend(sock, chatId, { text }, quoted);
  }
  return sock.sendMessage(chatId, { text }, quoted ? { quoted } : undefined);
}

async function sendQuestion(sock, chatId, question, step, prog, quoted, safeSend) {
  const pct = Math.max(0, Math.min(100, Math.floor(Number(prog) || 0)));
  const body = `🧞 *المارد الأزرق* [${step}/100] - ${pct}%\n\n${question}`;
  const footer = 'LUNAR BOT - اختر من الأزرار';

  if (BaileysButtons) {
    try {
      const buttonsPayload = BTNS.map((b) => ({
        type: 'reply',
        displayText: b.t,
        id: `.مارد ${b.code}`
      }));

      let payload = null;
      if (typeof BaileysButtons === 'function') {
        try {
          const builder = new BaileysButtons();
          if (typeof builder.setBody === 'function' && typeof builder.build === 'function') {
            payload = builder
              .setBody(body)
              .setFooter(footer)
              .addButtons(buttonsPayload)
              .build();
          }
        } catch (_) {
          payload = null;
        }
      }

      if (!payload && typeof BaileysButtons.createButtonsMessage === 'function') {
        payload = BaileysButtons.createButtonsMessage({
          body,
          footer,
          buttons: buttonsPayload
        });
      }

      if (payload) {
        if (typeof safeSend === 'function') {
          return await safeSend(sock, chatId, payload, quoted);
        }
        return await sock.sendMessage(chatId, payload, quoted ? { quoted } : undefined);
      }
    } catch (_) {}
  }

  try {
    const baileys = require('@whiskeysockets/baileys');
    const proto = baileys.proto;
    const generateWAMessageFromContent = baileys.generateWAMessageFromContent;
    if (proto?.Message?.InteractiveMessage && typeof sock.relayMessage === 'function') {
      const content = {
        viewOnceMessage: {
          message: {
            interactiveMessage: proto.Message.InteractiveMessage.create({
              body: proto.Message.InteractiveMessage.Body.create({ text: body }),
              footer: proto.Message.InteractiveMessage.Footer.create({ text: footer }),
              nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({
                buttons: BTNS.map((b) => ({
                  name: 'quick_reply',
                  buttonParamsJson: JSON.stringify({
                    display_text: b.t,
                    id: `.مارد ${b.code}`
                  })
                }))
              })
            })
          }
        }
      };
      const built = generateWAMessageFromContent(chatId, content, quoted ? { quoted } : {});
      await sock.relayMessage(chatId, built.message, { messageId: built.key.id });
      return;
    }
  } catch (_) {}

  const fallback =
    `${body}\n\n` +
    '0: نعم | 1: لا | 2: لا أعلم | 3: من الممكن | 4: غالباً لا\n' +
    'اكتب: .مارد 0 أو .مارد cancel';
  return sendText(sock, chatId, fallback, quoted, safeSend);
}

async function handleMarid(sock, msg, options = {}) {
  cleanupExpiredSessions();

  const chatId = getChatJid(msg);
  if (!chatId) return false;

  const senderId = getSenderJid(sock, msg);
  const rawText = extractCommandText(msg, options.text);
  const match = rawText.match(/^[.!/]?(?:مارد|المارد)(?:\s+(.*))?$/i);
  if (!match) return false;

  const arg = String(match[1] || '').trim().toLowerCase();
  const safeSend = options.safeSend;

  global.lunarAki[chatId] = global.lunarAki[chatId] || {};

  if (arg === 'cancel' || arg === 'الغاء' || arg === 'إلغاء') {
    delete global.lunarAki[chatId][senderId];
    await sendText(sock, chatId, '❌ تم إلغاء لعبة المارد', msg, safeSend);
    return true;
  }

  try {
    if (/^[0-4]$/.test(arg)) {
      const session = global.lunarAki[chatId][senderId];
      if (!session) {
        await sendText(sock, chatId, 'اكتب *.مارد* عشان تبدأ لعبة جديدة.', msg, safeSend);
        return true;
      }

      const { data } = await postAki('answer', {
        session: session.session,
        signature: session.sig,
        step: session.step,
        answer: arg
      });

      const params = data?.parameters;
      if (!params) throw new Error('EMPTY_AKI_ANSWER');

      session.step = Number(params.step ?? session.step + 1);
      session.prog = Number(params.progression ?? session.prog);
      session.updatedAt = Date.now();

      if (session.prog >= 85 || session.step >= 100) {
        const { data: guessData } = await postAki('list', {
          session: session.session,
          signature: session.sig,
          step: session.step,
          size: 1
        });

        const char = guessData?.parameters?.elements?.[0]?.element;
        if (char && session.prog >= 80) {
          delete global.lunarAki[chatId][senderId];
          const caption =
            `🧞 توقعتك!\n\n*${char.name}*\n${char.description || ''}\n` +
            `النسبة: ${Math.floor(session.prog)}%\n\nلو غلط اكتب *.مارد* من جديد`;

          if (char.absolute_picture_path) {
            try {
              if (typeof safeSend === 'function') {
                await safeSend(sock, chatId, { image: { url: char.absolute_picture_path }, caption }, msg);
              } else {
                await sock.sendMessage(chatId, { image: { url: char.absolute_picture_path }, caption }, { quoted: msg });
              }
              return true;
            } catch (_) {}
          }

          await sendText(sock, chatId, caption, msg, safeSend);
          return true;
        }
      }

      if (session.step >= 100) {
        delete global.lunarAki[chatId][senderId];
        await sendText(sock, chatId, 'المارد احتار بعد 100 سؤال 😅 اكتب *.مارد* تاني', msg, safeSend);
        return true;
      }

      await sendQuestion(sock, chatId, params.question, session.step, session.prog, msg, safeSend);
      return true;
    }

    const { data } = await postAki('new_session', { partner: 1 });

    const p = data?.parameters;
    if (!p?.identification?.session || !p?.identification?.signature) {
      throw new Error('INVALID_AKI_SESSION');
    }

    global.lunarAki[chatId][senderId] = {
      session: p.identification.session,
      sig: p.identification.signature,
      step: Number(p.step || 0),
      prog: 0,
      updatedAt: Date.now()
    };

    await sendQuestion(sock, chatId, p.question, 0, 0, msg, safeSend);
    return true;
  } catch (err) {
    console.error('[AKINATOR ERROR]', err?.message || err);
    await sendText(sock, chatId, '⚠️ تعذر الاتصال بخادم المارد حالياً، جرّب لاحقاً.', msg, safeSend);
    return true;
  }
}

module.exports = {
  command: ['مارد', 'المارد'],
  handleMarid,
  async run(m, context = {}) {
    const sock = context.sock || m?.sock;
    const syntheticMsg = {
      key: m?.key || { remoteJid: m?.chat, participant: m?.sender, fromMe: false },
      message: m?.message || { conversation: `.مارد ${(m?.args || []).join(' ')}`.trim() }
    };
    return handleMarid(sock, syntheticMsg, {
      text: `.مارد ${(m?.args || []).join(' ')}`.trim(),
      safeSend: context.safeSend
    });
  }
};
