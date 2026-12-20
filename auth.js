const {
  FOUNDER_IDENTIFIERS,
  STRICT_ADMIN_NUMBERS,
  OWNER_IDS,
  ADMIN_NUMBERS
} = require('./config');
const { normalizeId } = require('./store');

const knownAdminIds = new Set();

function getSenderCandidates(msg, sock) {
  const raw = [
    msg?.key?.participant,
    msg?.key?.participantPn,
    msg?.key?.participantLid,
    msg?.key?.remoteJid,
    msg?.key?.remoteJidAlt,
    msg?.participant
  ].filter(Boolean);

  if (msg?.key?.fromMe) {
    if (sock?.user?.id) raw.push(sock.user.id);
    if (sock?.user?.lid) raw.push(sock.user.lid);
  }
  return [...new Set(raw)];
}

function getPrimarySenderJid(msg) {
  return (
    msg?.key?.participant ||
    msg?.key?.participantPn ||
    msg?.key?.participantLid ||
    msg?.key?.remoteJid ||
    ''
  );
}

function isFounderSender(sock, msg) {
  for (const id of getSenderCandidates(msg, sock)) {
    const num = normalizeId(id);
    if (FOUNDER_IDENTIFIERS.has(num) || FOUNDER_IDENTIFIERS.has(String(id || '').trim())) {
      return true;
    }
  }
  return false;
}

function getAuthState(sock, msg) {
  const isFromMe = Boolean(msg?.key?.fromMe);
  let isFromOwner = false;
  let isFromAdmin = false;

  for (const id of getSenderCandidates(msg, sock)) {
    const num = normalizeId(id);
    if (!num) continue;
    if (FOUNDER_IDENTIFIERS.has(num) || OWNER_IDS.has(num)) isFromOwner = true;
    if (STRICT_ADMIN_NUMBERS.has(num) || ADMIN_NUMBERS.has(num)) isFromAdmin = true;
  }

  return { isFromMe, isFromOwner, isFromAdmin, ok: Boolean(isFromOwner || isFromAdmin) };
}

function registerAdminIfMatched(msg, sock) {
  const st = getAuthState(sock, msg);
  if (!st.ok) return;
  for (const jid of getSenderCandidates(msg, sock)) {
    const num = normalizeId(jid);
    if (num && STRICT_ADMIN_NUMBERS.has(num)) knownAdminIds.add(num);
  }
}

function isPrimaryAdmin(msg, sock) {
  registerAdminIfMatched(msg, sock);
  return getAuthState(sock, msg).ok;
}

function unwrapMessage(m) {
  let curr = m;
  while (curr) {
    if (curr.ephemeralMessage?.message) curr = curr.ephemeralMessage.message;
    else if (curr.viewOnceMessage?.message) curr = curr.viewOnceMessage.message;
    else if (curr.viewOnceMessageV2?.message) curr = curr.viewOnceMessageV2.message;
    else if (curr.documentWithCaptionMessage?.message) curr = curr.documentWithCaptionMessage.message;
    else if (curr.editedMessage?.message) curr = curr.editedMessage.message;
    else break;
  }
  return curr;
}

function getContextInfo(msg) {
  const m = unwrapMessage(msg?.message);
  return m ? (m.extendedTextMessage?.contextInfo || m.imageMessage?.contextInfo || null) : null;
}

function getQuotedStanzaId(msg) {
  return getContextInfo(msg)?.stanzaId || null;
}

function getQuotedMessageObject(msg) {
  return unwrapMessage(getContextInfo(msg)?.quotedMessage) || null;
}

function getQuotedAudioMessage(msg) {
  return getQuotedMessageObject(msg)?.audioMessage || null;
}

function getQuotedTextFromMessage(msg) {
  const q = getQuotedMessageObject(msg);
  if (!q) return '';
  return (
    q.conversation ||
    q.extendedTextMessage?.text ||
    q.imageMessage?.caption ||
    q.videoMessage?.caption ||
    ''
  ).trim();
}

function getMentionedJids(msg) {
  const ctx = getContextInfo(msg);
  return Array.isArray(ctx?.mentionedJid) && ctx.mentionedJid.length > 0 ? ctx.mentionedJid : [];
}

function getQuotedImageMessage(msg) {
  return unwrapMessage(getContextInfo(msg)?.quotedMessage)?.imageMessage || null;
}

function isAuthorizedMod(chatId, msg, sock) {
  return isPrimaryAdmin(msg, sock);
}

async function isStrictThreeAdmin(sock, chatId, msg) {
  const st = getAuthState(sock, msg);
  if (st.ok) {
    registerAdminIfMatched(msg, sock);
    return true;
  }
  return false;
}

module.exports = {
  knownAdminIds,
  getSenderCandidates,
  getPrimarySenderJid,
  isFounderSender,
  getAuthState,
  registerAdminIfMatched,
  isPrimaryAdmin,
  unwrapMessage,
  getContextInfo,
  getQuotedStanzaId,
  getQuotedMessageObject,
  getQuotedAudioMessage,
  getQuotedTextFromMessage,
  getMentionedJids,
  getQuotedImageMessage,
  isAuthorizedMod,
  isStrictThreeAdmin
};
