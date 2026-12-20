// LUNAR_SAFE_PROCESS_GUARD
process.on('unhandledRejection', (e) => {
  const m = String(e?.message || e || '');
  if (m.includes('MessageCounterError') || m.includes('bad-request')) return;
  console.log('SAFE_REJECTION:', m);
});
process.on('uncaughtException', (e) => {
  const m = String(e?.message || e || '');
  if (m.includes('MessageCounterError') || m.includes('bad-request')) return;
  console.log('SAFE_EXCEPTION:', m);
});
// SAFE_UNHANDLED_REJECTION
// SILENCE_SIGNAL_NOISE
const __origErr = console.error.bind(console);
console.error = (...args) => {
  const m = String(args[0] || '');
  if (
    m.includes('MessageCounterError') ||
    m.includes('Failed to decrypt message') ||
    m.includes('Session error:') ||
    m.includes('bad-request')
  ) return;
  __origErr(...args);
};

// SILENCE_LIBSIGNAL_SESSION_DUMP
const __origLog = console.log.bind(console);
console.log = (...args) => {
  const first = args[0];
  if (typeof first === 'string' && (first.includes('Closing session:') || first.includes('SessionEntry'))) return;
  if (first && typeof first === 'object' && ('currentRatchet' in first || 'indexInfo' in first || '_chains' in first)) return;
  return __origLog(...args);
};

try { if (typeof process.loadEnvFile === 'function') process.loadEnvFile('.env'); } catch (_) {}

const fs = require('fs');
const qrcode = require('qrcode-terminal');
const P = require('pino');
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  Browsers,
  downloadContentFromMessage,
  generateWAMessageFromContent,
  proto
} = require('@whiskeysockets/baileys');

const {
  KICK_EXEMPT_NUMBERS,
  ONE_DAY_MS,
  GROUP_META_CACHE_TTL_MS,
  NEW_LUNAR_MENU,
  ADMIN_ONLY_MESSAGE
} = require('./config');
const {
  isInfinitySymbol,
  parsePositiveBigInt,
  toBigIntSafe,
  normalizeId,
  isUserInfiniteMoney,
  savePersistentData,
  getStrictConfiguredMode,
  applyAuthorizedMode,
  getUserProfile
} = require('./store');
const {
  getPrimarySenderJid,
  getAuthState,
  unwrapMessage,
  getQuotedStanzaId,
  getMentionedJids,
  getQuotedImageMessage,
  isAuthorizedMod,
  isStrictThreeAdmin
} = require('./auth');
const {
  getStrictMoonBuffer,
  saveBotMoonImageBuffer,
  pickTstVideoByIndexOrDefault,
  fetchSongDetails,
  downloadImageBuffer,
  downloadSongMedia,
  handleLunarImagesCommand,
  transcribeAudioBufferToText,
  synthesizeTextToSpeechBuffer
} = require('./media');
const {
  openSwitchSession,
  closeSwitchSession,
  getActiveSwitchSession,
  generateLunarAiReply,
  isAiModeEnabled
} = require('./ai');
const {
  activeGames,
  checkAndHandleGameWinner,
  handleLunarExtraGameCommands,
  handleBasicGameCommands
} = require('./games');
const {
  handlePendingShopReply,
  handleLuckyCardCommand,
  handleLuckyNumberChoice,
  handleLunarShopCommands
} = require('./shop');
const {
  isGlobalWinLocked,
  isAntiLinkEnabled,
  containsLinkInText,
  recordIncomingMessageForDeleteLog,
  recordDeletedMessage,
  handleFounderSecretCommands,
  handleActiveSecretSessionReply
} = require('./secret');
const { handleHeartsEventCommand } = require('./heartEvent');

const pendingSongRequests = new Map();
const lastSongRequestByChat = new Map();
const processedIds = new Set();
const botSentMsgIds = new Set();
const mutedChats = new Map();
const gamesBannedChats = new Map();
const userGamesBanned = new Map();
const adminWinEnabledChats = new Map();
const groupMetaCache = new Map();

const PAIRING_PHONE = (process.env.PAIRING_PHONE || '201126599973').replace(/[^0-9]/g, '');

let isStarting = false;
let reconnectTimer = null;
let activeSock = null;
let pairingRequested = false;

function rememberBotMsgId(msgId) {
  if (!msgId) return;
  botSentMsgIds.add(msgId);
  if (botSentMsgIds.size > 1500) botSentMsgIds.delete(botSentMsgIds.values().next().value);
}

function isChatMuted(chatId) { return Boolean(mutedChats.get(chatId)); }
function setChatMuted(chatId, muted) { mutedChats.set(chatId, Boolean(muted)); }
function areGamesBanned(chatId) { return Boolean(gamesBannedChats.get(chatId)); }
function setGamesBanned(chatId, banned) { gamesBannedChats.set(chatId, Boolean(banned)); }

function getUserGameBanSet(chatId) {
  if (!userGamesBanned.has(chatId)) userGamesBanned.set(chatId, new Set());
  return userGamesBanned.get(chatId);
}
function isUserBannedFromGames(chatId, jid) {
  const num = normalizeId(jid);
  const s = getUserGameBanSet(chatId);
  return Boolean((num && s.has(num)) || (jid && s.has(jid)));
}
function setUserBannedFromGames(chatId, jid, banned) {
  const num = normalizeId(jid);
  const s = getUserGameBanSet(chatId);
  if (banned) { if (num) s.add(num); if (jid) s.add(jid); }
  else {
    for (const entry of [...s]) {
      if (entry === jid || (num && normalizeId(entry) === num)) s.delete(entry);
    }
  }
}
function isAdminWinEnabled(chatId) { return Boolean(adminWinEnabledChats.get(chatId)); }
function setAdminWinEnabled(chatId, enabled) { adminWinEnabledChats.set(chatId, Boolean(enabled)); }

function canPlayGamesInChat(chatId, msg, isFromMe, sock) {
  const senderJid = getPrimarySenderJid(msg);
  if (isUserBannedFromGames(chatId, senderJid)) return false;
  if (areGamesBanned(chatId)) return Boolean(isAuthorizedMod(chatId, msg, sock));
  return true;
}
function shouldCountWinForSender(chatId, msg, isFromMe, sock) {
  if (isGlobalWinLocked(chatId)) return false;
  if (isAuthorizedMod(chatId, msg, sock)) return isAdminWinEnabled(chatId);
  return true;
}

async function getCachedGroupMetadata(sock, chatId) {
  if (!chatId || !chatId.endsWith('@g.us') || !sock?.groupMetadata) return null;
  const now = Date.now();
  const cached = groupMetaCache.get(chatId);
  if (cached && now - cached.ts < GROUP_META_CACHE_TTL_MS) return cached.data;
  try {
    const data = await sock.groupMetadata(chatId);
    if (data) groupMetaCache.set(chatId, { ts: now, data });
    return data;
  } catch (_) {
    return cached?.data || null;
  }
}

async function resolveGroupTargetJid(sock, chatId, targetJid) {
  if (!chatId.endsWith('@g.us')) return targetJid;
  const meta = await getCachedGroupMetadata(sock, chatId);
  if (!meta) return targetJid;
  const targetNum = normalizeId(targetJid);
  const matched = (meta?.participants || []).find(
    (p) => p.id === targetJid || (targetNum && normalizeId(p.id) === targetNum)
  );
  return matched?.id || targetJid;
}
async function updateGroupAdminRole(sock, chatId, targetJid, action) {
  if (!chatId.endsWith('@g.us')) return;
  try { await sock.groupParticipantsUpdate(chatId, [await resolveGroupTargetJid(sock, chatId, targetJid)], action); } catch (_) {}
}
async function setGroupAnnouncementMode(sock, chatId, lockForMembers) {
  if (!chatId.endsWith('@g.us')) return;
  try { await sock.groupSettingUpdate(chatId, lockForMembers ? 'announcement' : 'not_announcement'); } catch (_) {}
}
async function kickGroupMember(sock, chatId, targetJid) {
  if (!chatId.endsWith('@g.us')) return;
  try { await sock.groupParticipantsUpdate(chatId, [await resolveGroupTargetJid(sock, chatId, targetJid)], 'remove'); } catch (_) {}
}
async function kickAllExceptAdminsAndBot(sock, chatId) {
  if (!chatId.endsWith('@g.us')) return;
  try {
    const meta = await getCachedGroupMetadata(sock, chatId);
    const botNum = normalizeId(sock.user?.id || '');
    const protectedNums = new Set([...KICK_EXEMPT_NUMBERS, botNum].filter(Boolean));
    const toKick = (meta?.participants || [])
      .map((p) => p.id)
      .filter((jid) => jid && !(normalizeId(jid) && protectedNums.has(normalizeId(jid))));
    for (const targetJid of toKick) {
      try { await sock.groupParticipantsUpdate(chatId, [targetJid], 'remove'); } catch (_) {}
    }
  } catch (_) {}
}

async function reactWithEmoji(sock, chatId, msg, emoji) {
  if (!emoji || !msg?.key?.id || !sock?.sendMessage) return;
  const targetChat = msg.key.remoteJid || chatId;
  const key = {
    remoteJid: targetChat,
    fromMe: Boolean(msg.key.fromMe),
    id: msg.key.id
  };
  if (msg.key.participant) key.participant = msg.key.participant;
  try {
    await sock.sendMessage(targetChat, { react: { text: emoji, key } });
  } catch (_) {}
}

function getMessageText(msg) {
  let m = msg?.message;
  for (let i = 0; i < 5 && m; i++) {
    if (m.ephemeralMessage?.message) m = m.ephemeralMessage.message;
    else if (m.viewOnceMessage?.message) m = m.viewOnceMessage.message;
    else if (m.viewOnceMessageV2?.message) m = m.viewOnceMessageV2.message;
    else if (m.viewOnceMessageV2Extension?.message) m = m.viewOnceMessageV2Extension.message;
    else if (m.deviceSentMessage?.message) m = m.deviceSentMessage.message;
    else break;
  }
  if (!m) return '';
  if (typeof m.conversation === 'string') return m.conversation.trim();
  if (typeof m.extendedTextMessage?.text === 'string') return m.extendedTextMessage.text.trim();
  if (typeof m.imageMessage?.caption === 'string') return m.imageMessage.caption.trim();
  if (typeof m.videoMessage?.caption === 'string') return m.videoMessage.caption.trim();
  if (m.buttonsResponseMessage) {
    return String(m.buttonsResponseMessage.selectedDisplayText || m.buttonsResponseMessage.selectedButtonId || '').trim();
  }
  if (m.templateButtonReplyMessage) {
    return String(m.templateButtonReplyMessage.selectedDisplayText || m.templateButtonReplyMessage.selectedId || '').trim();
  }
  if (m.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson) {
    try {
      const parsed = JSON.parse(m.interactiveResponseMessage.nativeFlowResponseMessage.paramsJson);
      if (parsed?.id) return String(parsed.id).trim();
    } catch (_) {}
  }
  if (m.protocolMessage?.type === 0 && m.protocolMessage?.key?.id) return `__DELETE__::${m.protocolMessage.key.id}`;
  return '';
}

function isBotOwnReply(msg, text) {
  if (msg?.key?.id && botSentMsgIds.has(msg.key.id)) return true;
  const t = String(text || '').trim();
  if (!t) return true;
  if (t.startsWith('.')) return false;
  return [
    '[Lunar-AI]', 'Lunar Connected', 'LUNAR MENU', 'LUNAR MINIGAMES',
    'LUNAR SHOP', 'LUNAR BAG', 'LUCKY CARD', '𝐿𝑈𝐶𝐾𝑌 𝐶𝐴𝑅𝐷',
    'فكك الكلمة', 'ركب الكلمة', 'ما هو هذا العلم', 'اكتب الجملة',
    'ما هي الاجابة', 'مبروك لقد فزت'
  ].some((k) => t.includes(k));
}

async function safeSend(sock, jid, content, quoted) {
  try {
    const sent = await sock.sendMessage(jid, content, quoted ? { quoted } : undefined);
    rememberBotMsgId(sent?.key?.id);
    return sent;
  } catch (_) {
    return null;
  }
}

async function sendLunarButtons(sock, chatId, quoted, bodyText, buttons) {
  const nativeButtons = buttons.map((b, idx) => {
    let displayText = `زر ${idx + 1}`;
    let id = `btn_${idx + 1}`;
    try {
      const parsed = JSON.parse(b.buttonParamsJson || '{}');
      if (parsed.display_text) displayText = String(parsed.display_text);
      if (parsed.id) id = String(parsed.id);
    } catch (_) {}
    return {
      name: b.name || 'quick_reply',
      buttonParamsJson: JSON.stringify({ display_text: displayText, id })
    };
  });

  try {
    const msgContent = {
      viewOnceMessage: {
        message: {
          messageContextInfo: {
            deviceListMetadata: {},
            deviceListMetadataVersion: 2
          },
          interactiveMessage: proto.Message.InteractiveMessage.create({
            body: proto.Message.InteractiveMessage.Body.create({ text: bodyText }),
            footer: proto.Message.InteractiveMessage.Footer.create({ text: 'LUNAR' }),
            nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({
              buttons: nativeButtons
            })
          })
        }
      }
    };

    const waMsg = generateWAMessageFromContent(chatId, msgContent, {
      userJid: sock.user?.id || chatId,
      ...(quoted ? { quoted } : {})
    });

    const additionalNodes = [
      {
        tag: 'biz',
        attrs: {},
        content: [
          {
            tag: 'interactive',
            attrs: { type: 'native_flow', v: '1' },
            content: [{ tag: 'native_flow', attrs: { v: '9', name: 'quick_reply' } }]
          }
        ]
      }
    ];

    await sock.relayMessage(chatId, waMsg.message, {
      messageId: waMsg.key.id,
      additionalNodes
    });

    rememberBotMsgId(waMsg.key.id);
    return waMsg;
  } catch (err) {
    console.log('RELAY_BTN_ERR:', err?.message || err);
  }

  const fallbackLines = nativeButtons.map((b, i) => {
    try {
      const parsed = JSON.parse(b.buttonParamsJson || '{}');
      return `${i + 1}. ${parsed.display_text || 'زر'}`;
    } catch (_) {
      return `${i + 1}. زر`;
    }
  });
  return safeSend(sock, chatId, { text: `${bodyText}\n${fallbackLines.join('\n')}` }, quoted);
}

function scheduleReconnect(delayMs = 3500) {
  if (reconnectTimer) clearTimeout(reconnectTimer);
  isStarting = false;
  reconnectTimer = setTimeout(() => { reconnectTimer = null; startBot(); }, delayMs);
}

function recordDailyStreakMessage(senderJid) {
  if (!senderJid) return;
  const u = getUserProfile(senderJid);
  if (u.infiniteStreak || isInfinitySymbol(u.streak)) return;
  const now = Date.now();
  if (now - u.streakWindowStart >= ONE_DAY_MS) { u.streak = 0; u.dailyMsgs = 0; u.streakWindowStart = now; }
  u.dailyMsgs += 1;
  if (u.dailyMsgs >= 200) { u.streak += Math.floor(u.dailyMsgs / 200); u.dailyMsgs = u.dailyMsgs % 200; }
  savePersistentData();
}

function buildProfileText(targetJid, profile) {
  const tag = normalizeId(targetJid) || String(targetJid || '').split('@')[0];
  return [
    `*🌙بـروفـايـل: @${tag}🌙*`,
    `*🌙الـلـقـب: ${profile.title || 'بدون لقب'}🌙*`,
    `*🌙الـرتـ✨ـبـة: ${profile.rank || 'عضو'}🌙*`,
    `*🌙فـلـ💵ـوس: ${profile.infiniteMoney ? '∞' : toBigIntSafe(profile.money).toString()}🌙*`,
    `*🌙سـتـ🔥ـريـك: ${profile.infiniteStreak ? '∞' : profile.streak}🌙*`,
    `*🌙انـذا📛ـرات: ${Array.isArray(profile.warnings) ? profile.warnings.length : 0}🌙*`,
    `*🌙الانـتـ🏆ـصـارات: ${profile.infiniteWins ? '∞' : profile.wins}🌙*`
  ].join('\n');
}

function extractCommandArgsWithoutMentions(fullText, commandPrefix) {
  return fullText.slice(commandPrefix.length).replace(/@[0-9]+/g, '').trim();
}

async function handleIncomingMessage(sock, msg) {
  if (!msg || !msg.message || !msg.key?.id) return;
  const msgId = msg.key.id;
  if (processedIds.has(msgId)) return;
  processedIds.add(msgId);
  if (processedIds.size > 1500) processedIds.delete(processedIds.values().next().value);

  const chatId = msg.key.remoteJid;
  if (!chatId || chatId.endsWith('@newsletter')) return;
  const senderJid = getPrimarySenderJid(msg) || sock.user?.id || '';
  const text = getMessageText(msg);

  if (!text) {
    if (unwrapMessage(msg?.message)?.imageMessage && !isChatMuted(chatId)) {
      await handlePendingShopReply({ sock, chatId, msg, senderJid, text: '', safeSend });
    }
    return;
  }
  if (text.startsWith('__DELETE__::')) {
    recordDeletedMessage(chatId, text.slice('__DELETE__::'.length).trim());
    return;
  }
  recordIncomingMessageForDeleteLog(chatId, msg, text);
  if (isBotOwnReply(msg, text)) return;

  const auth = getAuthState(sock, msg);
  const isFromMe = auth.isFromMe;
  const isStrictAdmin = await isStrictThreeAdmin(sock, chatId, msg);
  const isGuild = getStrictConfiguredMode(chatId) === 'guild';

  if (isAntiLinkEnabled(chatId) && !isStrictAdmin && containsLinkInText(text)) {
    try {
      await sock.sendMessage(chatId, {
        delete: {
          remoteJid: msg.key.remoteJid || chatId,
          fromMe: Boolean(msg.key.fromMe),
          id: msg.key.id,
          ...(msg.key.participant ? { participant: msg.key.participant } : {})
        }
      });
    } catch (_) {}
    return;
  }

  if (text === '.تشغيل') {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    setChatMuted(chatId, false);
    await reactWithEmoji(sock, chatId, msg, '▶️');
    return void await safeSend(sock, chatId, { text: '*🌙تم تشغيل البوت🌙*' }, msg);
  }
  if (text === '.ايقاف') {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    setChatMuted(chatId, true);
    await reactWithEmoji(sock, chatId, msg, '⏸');
    return void await safeSend(sock, chatId, { text: '*🌙تم ايقاف البوت🌙*' }, msg);
  }
  if (isChatMuted(chatId)) return;

  if (text === '.تجربة') {
    const buttons = [
      { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'تجربة 1', id: 'exp_1' }) },
      { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'تجربة 2', id: 'exp_2' }) },
      { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'تجربة 3', id: 'exp_3' }) }
    ];
    await sendLunarButtons(sock, chatId, msg, '*🌙هذا هو نتيجة التجربة🌙*', buttons);
    return;
  }

  if (text === 'exp_1' || text === 'exp_2' || text === 'exp_3') {
    const label = text === 'exp_1' ? 'تجربة 1' : text === 'exp_2' ? 'تجربة 2' : 'تجربة 3';
    return void await safeSend(sock, chatId, { text: `*🌙اخترت ${label}🌙*` }, msg);
  }

  if (await handleHeartsEventCommand({
    sock, chatId, msg, text, senderJid, isAdmin: isStrictAdmin,
    mentionedJids: getMentionedJids(msg), safeSend, reactWithEmoji,
    adminOnlyMessage: ADMIN_ONLY_MESSAGE
  })) return;

  if (await handleFounderSecretCommands({ sock, chatId, msg, text, safeSend, reactWithEmoji, setAdminWinEnabled })) return;
  if (await handleActiveSecretSessionReply({ sock, chatId, msg, text, safeSend, reactWithEmoji })) return;
  if (await handlePendingShopReply({ sock, chatId, msg, senderJid, text, safeSend })) return;
  if (await handleLuckyCardCommand({ sock, chatId, msg, senderJid, text, safeSend, reactWithEmoji })) return;
  if (await handleLuckyNumberChoice({ sock, chatId, msg, senderJid, text, safeSend, reactWithEmoji })) return;
  if (await handleLunarShopCommands({ sock, chatId, msg, senderJid, text, safeSend, reactWithEmoji })) return;

  if (text === '.مود النقابة' || text === '.مود الاساسي' || text === '.مود الأساسي' || text === '.مود') {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    if (text === '.مود النقابة') { applyAuthorizedMode('guild', chatId); return void await safeSend(sock, chatId, { text: '*🌙تم تفعيل مود النقابة🌙*' }, msg); }
    if (text === '.مود الاساسي' || text === '.مود الأساسي') { applyAuthorizedMode('basic', chatId); return void await safeSend(sock, chatId, { text: '*🌙تم تفعيل مود الاساسي🌙*' }, msg); }
    return void await safeSend(sock, chatId, { text: '*🌙اكتب .مود اسم مثلا: .مود النقابة🌙*' }, msg);
  }

  const testMatch = text.match(/^\.تست(?:\s+(\d+))?$/);
  if (testMatch) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    await reactWithEmoji(sock, chatId, msg, '🌙');
    await safeSend(sock, chatId, { text: '_*🌙Lunar Connected🌙*_' }, msg);
    const num = testMatch[1] ? Number(testMatch[1]) : null;
    if (num !== null && (num < 1 || num > 76)) {
      return void await safeSend(sock, chatId, { text: '*🌙رقم التست لازم يكون من 1 إلى 76🌙*' }, msg);
    }
    const picked = pickTstVideoByIndexOrDefault(num, chatId);
    if (picked?.buf) { await safeSend(sock, chatId, { video: picked.buf, ptv: true }, msg); return; }
    return void await safeSend(sock, chatId, { text: '*🌙الفيديو ده مش موجود أو غير صالح في TstCMDLB🌙*' }, msg);
  }

  const unwrapped = unwrapMessage(msg?.message);
  if (text === '.نص') {
    const audioMsg = unwrapped?.audioMessage || unwrapMessage(unwrapped?.extendedTextMessage?.contextInfo?.quotedMessage)?.audioMessage;
    if (!audioMsg) return void await safeSend(sock, chatId, { text: '*🌙اعمل ريبلاي على فويس واكتب .نص🌙*' }, msg);
    await reactWithEmoji(sock, chatId, msg, '📝');
    const stream = await downloadContentFromMessage(audioMsg, 'audio');
    const chunks = [];
    for await (const c of stream) chunks.push(c);
    const transcript = await transcribeAudioBufferToText(Buffer.concat(chunks), audioMsg.mimetype || 'audio/ogg');
    return void await safeSend(sock, chatId, {
      text: transcript ? `*🌙📝 النص:\n${transcript}🌙*` : '*🌙تعذر تفريغ الفويس (تأكد من GEMINI_API_KEY)🌙*'
    }, msg);
  }
  if (text.startsWith('.فويس ')) {
    const phrase = text.slice('.فويس ').trim();
    if (!phrase) return void await safeSend(sock, chatId, { text: '*🌙اكتب النص بعد .فويس🌙*' }, msg);
    await reactWithEmoji(sock, chatId, msg, '🔊');
    const tts = await synthesizeTextToSpeechBuffer(phrase);
    if (!tts?.buf) return void await safeSend(sock, chatId, { text: '*🌙تعذر تحويل النص إلى صوت حالياً🌙*' }, msg);
    return void await safeSend(sock, chatId, { audio: tts.buf, mimetype: tts.mimetype, ptt: true }, msg);
  }

  if (await handleLunarExtraGameCommands({ sock, chatId, msg, text, isFromMe, canPlayGamesInChat, safeSend, reactWithEmoji })) return;
  if (!text.startsWith('.') && await checkAndHandleGameWinner({ sock, chatId, msg, senderJid, rawText: text, isFromMe, canPlayGamesInChat, shouldCountWinForSender, safeSend, reactWithEmoji })) return;
  if (senderJid) recordDailyStreakMessage(senderJid);

  if (text === '.قفل') { if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg); await setGroupAnnouncementMode(sock, chatId, true); return void await safeSend(sock, chatId, { text: '*🌙تم قفل الشات للاعضاء🌙*' }, msg); }
  if (text === '.فتح') { if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg); await setGroupAnnouncementMode(sock, chatId, false); return void await safeSend(sock, chatId, { text: '*🌙تم فتح الشات للكل🌙*' }, msg); }

  const quotedId = getQuotedStanzaId(msg);
  if (text === '1' || text === '2') {
    let songEntry = quotedId ? pendingSongRequests.get(quotedId) : null;
    if (!songEntry) {
      const last = lastSongRequestByChat.get(chatId);
      if (last && Date.now() - last.createdAt < 3 * 60 * 1000) songEntry = last;
    }
    if (songEntry && songEntry.chatId === chatId) {
      await safeSend(sock, chatId, { text: text === '1' ? '*🌙جاري التحميل صوت MP3🌙*' : '*🌙جاري التحميل فيديو🌙*' }, msg);
      try {
        const downloaded = await downloadSongMedia(songEntry.info, text);
        const buf = fs.readFileSync(downloaded.filePath);
        if (downloaded.type === 'audio') {
          await safeSend(sock, chatId, { audio: buf, mimetype: downloaded.mimetype || 'audio/mpeg', ptt: false }, msg);
        } else {
          await safeSend(sock, chatId, { video: buf, mimetype: 'video/mp4', caption: `*🌙${songEntry.info.title}🌙*` }, msg);
        }
        try { fs.unlinkSync(downloaded.filePath); } catch (_) {}
      } catch (err) {
        await safeSend(sock, chatId, { text: `*🌙تعذر تحميل الأغنية حالياً: ${String(err?.message || '').slice(0, 80)}🌙*` }, msg);
      }
      return;
    }
  }

  if (activeGames.has(chatId)) {
    const handledGame = await handleBasicGameCommands({
      sock, chatId, msg, text, isFromMe, isStrictAdmin,
      canPlayGamesInChat, shouldCountWinForSender, safeSend, reactWithEmoji
    });
    if (handledGame) return;
  }

  if (!text.startsWith('.') && text !== '1' && text !== '2' && text !== '3' && isAiModeEnabled(getUserProfile(senderJid), chatId, senderJid)) {
    const cleanPrompt = text.replace(/@[^\s]+/g, '').trim() || text.trim();
    const aiReply = await generateLunarAiReply(cleanPrompt, senderJid, chatId);
    return void await safeSend(sock, chatId, { text: '*🌙' + aiReply + '🌙*' }, msg);
  }

  if (text === '.صور' || text.startsWith('.صور ')) {
    return void await handleLunarImagesCommand({ sock, chatId, msg, rawArgs: text.slice(4).trim(), safeSend, reactWithEmoji });
  }
  if (text === '.اوامر' || text === '.أوامر') {
    await reactWithEmoji(sock, chatId, msg, '📜');
    const imgBuf = getStrictMoonBuffer();
    return imgBuf ? void await safeSend(sock, chatId, { image: imgBuf, caption: NEW_LUNAR_MENU }, msg) : void await safeSend(sock, chatId, { text: NEW_LUNAR_MENU }, msg);
  }
  if (text === '.اغنية' || text.startsWith('.اغنية')) {
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '🎧');
    const query = text.slice('.اغنية').trim();
    if (!query) return void await safeSend(sock, chatId, { text: NEW_LUNAR_MENU }, msg);
    await safeSend(sock, chatId, { text: '*🌙جاري البحث عن الاغنية🌙*' }, msg);
    try {
      const info = await fetchSongDetails(query);
      const captionText = [
        `*🌙اسم الاغنية: ${info.title}🌙*`,
        `*🌙اسم المغني: ${info.singer}🌙*`,
        `*🌙عدد مشاهدات: ${info.views}🌙*`,
        `*🌙تاريخ: ${info.uploadDate}🌙*`,
        `*🌙لغة: ${info.language}🌙*`,
        '*🌙1 (MP3)🌙*',
        '*🌙2 (MP4)🌙*'
      ].join('\n');
      const thumbBuf = await downloadImageBuffer(info.thumbnail);
      const sentCard = thumbBuf ? await safeSend(sock, chatId, { image: thumbBuf, caption: captionText }, msg) : await safeSend(sock, chatId, { text: captionText }, msg);
      if (sentCard?.key?.id) {
        const entry = { chatId, info, createdAt: Date.now() };
        pendingSongRequests.set(sentCard.key.id, entry);
        lastSongRequestByChat.set(chatId, entry);
      }
    } catch (_) { await safeSend(sock, chatId, { text: '*🌙لم يتم العثور على الاغنية🌙*' }, msg); }
    return;
  }
  if (text === '.سويتش' || text.startsWith('.سويتش ')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const currentlyAi = Boolean(getActiveSwitchSession(chatId, senderJid)?.active);
    if (currentlyAi) { closeSwitchSession(chatId, senderJid); await reactWithEmoji(sock, chatId, msg, '⏸'); return void await safeSend(sock, chatId, { text: '*🌙تم الرجوع لمود البوت🌙*' }, msg); }
    openSwitchSession(chatId, senderJid); await reactWithEmoji(sock, chatId, msg, '▶️'); return void await safeSend(sock, chatId, { text: '_*🌙تم التبديل لمود Lunar-AI🌙*_' }, msg);
  }
  if (text === '.منشن' || text.startsWith('.منشن ')) {
    if (!isStrictAdmin || !chatId.endsWith('@g.us')) return;
    const meta = await getCachedGroupMetadata(sock, chatId);
    const memberJids = (meta?.participants || []).map((p) => p.id).filter(Boolean);
    if (memberJids.length) {
      await safeSend(sock, chatId, {
        text: `${text.slice('.منشن'.length).trim() || 'ميتين'}:\n${memberJids.map((id) => `@${normalizeId(id) || id.split('@')[0]}`).join(' ')}`,
        mentions: memberJids
      }, msg);
    }
    return;
  }
  if (text === '.القاب' && chatId.endsWith('@g.us')) {
    const meta = await getCachedGroupMetadata(sock, chatId);
    const memberJids = [], memberLines = [];
    for (const p of meta?.participants || []) {
      if (!p.id) continue;
      memberJids.push(p.id);
      memberLines.push(`*🌙@${normalizeId(p.id)} = ${getUserProfile(p.id).title || 'بدون لقب'}🌙*`);
    }
    await safeSend(sock, chatId, { text: ['*🌙القاب اعضاء المملكة🌙*', ...memberLines, '*🌙القاب اعضاء المملكة🌙*'].join('\n'), mentions: memberJids }, msg);
    return;
  }
  if (text === '.بروفايل' || text.startsWith('.بروفايل ')) {
    const targetJid = getMentionedJids(msg)[0] || senderJid;
    const profile = getUserProfile(targetJid);
    const profileText = buildProfileText(targetJid, profile);
    if (profile.avatarPath && fs.existsSync(profile.avatarPath)) await safeSend(sock, chatId, { image: fs.readFileSync(profile.avatarPath), caption: profileText, mentions: [targetJid] }, msg);
    else await safeSend(sock, chatId, { text: profileText, mentions: [targetJid] }, msg);
    return;
  }
  if (text.startsWith('.منح')) {
    const mentioned = getMentionedJids(msg);
    if (!mentioned.length) return void await safeSend(sock, chatId, { text: '*يرجى منشن الشخص المطلوب*' }, msg);
    const rawAmount = extractCommandArgsWithoutMentions(text, '.منح');
    const senderProfile = getUserProfile(senderJid);
    const targetJid = mentioned[0], targetProfile = getUserProfile(targetJid);
    if (isInfinitySymbol(rawAmount)) {
      if (!isUserInfiniteMoney(senderProfile)) return void await safeSend(sock, chatId, { text: '*🌙ليس معك رصيد كافي🌙*' }, msg);
      targetProfile.infiniteMoney = true; targetProfile.money = '∞'; savePersistentData();
      return void await safeSend(sock, chatId, { text: `*🌙تم منح ∞ ل @${normalizeId(targetJid)}🌙*`, mentions: [targetJid] }, msg);
    }
    const amount = parsePositiveBigInt(rawAmount);
    if (!amount) return void await safeSend(sock, chatId, { text: '*🌙يرجى كتابة رقم صحيح🌙*' }, msg);
    const senderBal = toBigIntSafe(senderProfile.money);
    if (!isUserInfiniteMoney(senderProfile) && senderBal < amount) return void await safeSend(sock, chatId, { text: '*🌙ليس معك رصيد كافي🌙*' }, msg);
    if (!isUserInfiniteMoney(senderProfile)) senderProfile.money = (senderBal - amount).toString();
    if (!isUserInfiniteMoney(targetProfile)) targetProfile.money = (toBigIntSafe(targetProfile.money) + amount).toString();
    savePersistentData();
    return void await safeSend(sock, chatId, { text: `*🌙تم منح ${amount.toString()} ل @${normalizeId(targetJid)}🌙*`, mentions: [targetJid] }, msg);
  }
  if (text === '.صورة بوت') {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const quotedImg = getQuotedImageMessage(msg);
    if (!quotedImg) return void await safeSend(sock, chatId, { text: '*🌙اعمل ريبلاي على صورة واكتب .صورة بوت🌙*' }, msg);
    const stream = await downloadContentFromMessage(quotedImg, 'image');
    const chunks = [];
    for await (const c of stream) chunks.push(c);
    saveBotMoonImageBuffer(Buffer.concat(chunks));
    return void await safeSend(sock, chatId, { text: '*🌙تم حفظ الصورة للبوت🌙*' }, msg);
  }
  if (text.startsWith('.لقب')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const titleVal = extractCommandArgsWithoutMentions(text, '.لقب');
    if (!titleVal) return void await safeSend(sock, chatId, { text: '*يرجى كتابة اللقب المطلوب*' }, msg);
    const targetJid = getMentionedJids(msg)[0] || senderJid;
    getUserProfile(targetJid).title = titleVal; savePersistentData();
    return void await safeSend(sock, chatId, { text: `*🌙تم حفظ اللقب ${titleVal} ل @${normalizeId(targetJid)}🌙*`, mentions: [targetJid] }, msg);
  }
  if (text.startsWith('.رتبة')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const rankVal = extractCommandArgsWithoutMentions(text, '.رتبة');
    if (!rankVal) return void await safeSend(sock, chatId, { text: '*يرجى كتابة الرتبة المطلوبة*' }, msg);
    const targetJid = getMentionedJids(msg)[0] || senderJid;
    getUserProfile(targetJid).rank = rankVal; savePersistentData();
    return void await safeSend(sock, chatId, { text: `*🌙تم حفظ الرتبة ${rankVal} ل @${normalizeId(targetJid)}🌙*`, mentions: [targetJid] }, msg);
  }
  if (text.startsWith('.فلوس')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const mentioned = getMentionedJids(msg);
    const rawVal = extractCommandArgsWithoutMentions(text, '.فلوس');
    const targetJid = mentioned[0] || senderJid;
    const targetProfile = getUserProfile(targetJid);
    if (isInfinitySymbol(rawVal)) { targetProfile.infiniteMoney = true; targetProfile.money = '∞'; savePersistentData(); return void await safeSend(sock, chatId, { text: '*🌙تم حفظ ∞🌙*' }, msg); }
    const amount = parsePositiveBigInt(rawVal);
    if (!amount) return void await safeSend(sock, chatId, { text: '*🌙يرجى كتابة رقم صحيح🌙*' }, msg);
    if (!isUserInfiniteMoney(targetProfile)) targetProfile.money = (toBigIntSafe(targetProfile.money) + amount).toString();
    savePersistentData();
    return void await safeSend(sock, chatId, { text: `*🌙تم حفظ ${amount.toString()}🌙*` }, msg);
  }
  if (text === '.انذار' || text.startsWith('.انذار ')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const targetJid = getMentionedJids(msg)[0];
    if (!targetJid) return void await safeSend(sock, chatId, { text: '*🌙منشن الشخص المطلوب لإعطائه إنذار🌙*' }, msg);
    const reason = extractCommandArgsWithoutMentions(text, '.انذار') || 'مخالفة';
    const profile = getUserProfile(targetJid);
    profile.warnings = Array.isArray(profile.warnings) ? profile.warnings : [];
    profile.warnings.push({ reason, at: Date.now() });
    savePersistentData();
    await reactWithEmoji(sock, chatId, msg, '⚠️');
    return void await safeSend(sock, chatId, {
      text: `*🌙⚠️ تم إعطاء إنذار لـ @${normalizeId(targetJid)} (العدد: ${profile.warnings.length}) — السبب: ${reason}🌙*`,
      mentions: [targetJid]
    }, msg);
  }
  if (text === '.خصم انذار' || text.startsWith('.خصم انذار ')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const targetJid = getMentionedJids(msg)[0];
    if (!targetJid) return void await safeSend(sock, chatId, { text: '*🌙منشن الشخص المطلوب لخصم إنذار منه🌙*' }, msg);
    const profile = getUserProfile(targetJid);
    profile.warnings = Array.isArray(profile.warnings) ? profile.warnings : [];
    if (!profile.warnings.length) {
      await reactWithEmoji(sock, chatId, msg, 'ℹ️');
      return void await safeSend(sock, chatId, {
        text: `*🌙@${normalizeId(targetJid)} لا يملك أي إنذارات🌙*`,
        mentions: [targetJid]
      }, msg);
    }
    profile.warnings.pop();
    savePersistentData();
    await reactWithEmoji(sock, chatId, msg, '✅');
    return void await safeSend(sock, chatId, {
      text: `*🌙تم خصم إنذار من @${normalizeId(targetJid)} (المتبقي: ${profile.warnings.length})🌙*`,
      mentions: [targetJid]
    }, msg);
  }
  if (text.startsWith('.خصم') && !text.startsWith('.خصم انذار')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const mentioned = getMentionedJids(msg);
    const rawVal = extractCommandArgsWithoutMentions(text, '.خصم');
    const targetJid = mentioned[0] || senderJid;
    const targetProfile = getUserProfile(targetJid);
    if (isInfinitySymbol(rawVal)) {
      targetProfile.infiniteMoney = false; targetProfile.money = '0'; savePersistentData();
      return void await safeSend(sock, chatId, { text: mentioned.length ? `*🌙تم تصفير فلوس @${normalizeId(targetJid)}🌙*` : '*🌙تم تصفير فلوسك🌙*', mentions: mentioned.length ? [targetJid] : [] }, msg);
    }
    const amount = parsePositiveBigInt(rawVal);
    if (!amount) return void await safeSend(sock, chatId, { text: '*🌙يرجى كتابة رقم صحيح🌙*' }, msg);
    if (!isUserInfiniteMoney(targetProfile)) {
      const currBal = toBigIntSafe(targetProfile.money);
      targetProfile.money = (currBal > amount ? currBal - amount : 0n).toString();
      savePersistentData();
    }
    return void await safeSend(sock, chatId, { text: `*🌙تم خصم ${amount.toString()}🌙*` }, msg);
  }
  if (text.startsWith('.طرد')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const argsText = text.slice('.طرد').trim();
    if (argsText === 'الكل' || argsText === '@الكل') { await kickAllExceptAdminsAndBot(sock, chatId); return void await safeSend(sock, chatId, { text: '*🌙تم طرد الكل🌙*' }, msg); }
    const mentioned = getMentionedJids(msg);
    if (!mentioned.length) return void await safeSend(sock, chatId, { text: '*يرجى منشن الشخص المطلوب*' }, msg);
    await safeSend(sock, chatId, { text: `*🌙تم طرد @${normalizeId(mentioned[0])}🌙*`, mentions: [mentioned[0]] }, msg);
    await kickGroupMember(sock, chatId, mentioned[0]);
    return;
  }
  if (text === '.حظر' || text.startsWith('.حظر ')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const mentioned = getMentionedJids(msg);
    if (mentioned.length) { setUserBannedFromGames(chatId, mentioned[0], true); return void await safeSend(sock, chatId, { text: `*🌙تم حظر @${normalizeId(mentioned[0])} من الالعاب🌙*`, mentions: [mentioned[0]] }, msg); }
    setGamesBanned(chatId, true); return void await safeSend(sock, chatId, { text: '*🌙تم حظر الالعاب🌙*' }, msg);
  }
  if (text === '.فك' || text.startsWith('.فك ')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const mentioned = getMentionedJids(msg);
    if (mentioned.length) { setUserBannedFromGames(chatId, mentioned[0], false); return void await safeSend(sock, chatId, { text: `*🌙تم فك حظر الالعاب عن @${normalizeId(mentioned[0])}🌙*`, mentions: [mentioned[0]] }, msg); }
    setGamesBanned(chatId, false); return void await safeSend(sock, chatId, { text: '*🌙تم فتح الالعاب🌙*' }, msg);
  }
  if (text.startsWith('.اشراف')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const m = getMentionedJids(msg); if (!m[0]) return;
    await updateGroupAdminRole(sock, chatId, m[0], 'promote'); return void await safeSend(sock, chatId, { text: '*🌙تم الاشراف🌙*' }, msg);
  }
  if (text.startsWith('.تنزيل')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const m = getMentionedJids(msg); if (!m[0]) return;
    await updateGroupAdminRole(sock, chatId, m[0], 'demote'); return void await safeSend(sock, chatId, { text: '*🌙تم التنزيل🌙*' }, msg);
  }

  await handleBasicGameCommands({
    sock, chatId, msg, text, isFromMe, isStrictAdmin,
    canPlayGamesInChat, shouldCountWinForSender, safeSend, reactWithEmoji
  });
}

async function startBot() {
  if (isStarting) return;
  isStarting = true;
  try {
    const { state, saveCreds } = await useMultiFileAuthState('./auth_info');
    const { version } = await fetchLatestBaileysVersion();
    try { activeSock?.ws?.close(); } catch (_) {}
    const sock = makeWASocket({
      version,
      logger: P({ level: 'silent' }),
      auth: state,
      browser: Browsers.ubuntu('Chrome'),
      keepAliveIntervalMs: 25000,
      connectTimeoutMs: 60000
    });
    activeSock = sock;

    if (!state.creds.registered && PAIRING_PHONE && !pairingRequested) {
      pairingRequested = true;
      setTimeout(async () => {
        try {
          const codeStr = await sock.requestPairingCode(PAIRING_PHONE);
          console.log(`\nPAIR CODE (${PAIRING_PHONE}):`, codeStr, '\n');
        } catch (err) {
          pairingRequested = false;
          console.log('PAIR_ERR:', err?.message || err);
        }
      }, 2500);
    }

    sock.ev.on('creds.update', saveCreds);
    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update;
      if (qr && state.creds.registered) {
        console.log('\n=== SCAN QR CODE ===\n');
        qrcode.generate(qr, { small: true });
      }
      if (connection === 'close') {
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        if (statusCode === DisconnectReason.loggedOut) { isStarting = false; return; }
        scheduleReconnect(statusCode === 428 ? 12000 : 6000);
      } else if (connection === 'open') {
        isStarting = false;
        pairingRequested = false;
        console.log('CONNECTED');
      }
    });
    sock.ev.on('messages.upsert', async ({ messages }) => {
      if (!Array.isArray(messages)) return;
      for (const msg of messages) await handleIncomingMessage(sock, msg);
    });
  } catch (_) {
    scheduleReconnect(5000);
  }
}

startBot();
