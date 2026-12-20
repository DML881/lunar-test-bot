const {
  FOUNDER_IDENTIFIERS,
  OWNER_IDS,
  STRICT_ADMIN_NUMBERS,
  ADMIN_NUMBERS
} = require('./config');

function normalizeId(jid) {
  if (!jid) return '';
  return String(jid).split(':')[0].split('@')[0].replace(/[^0-9]/g, '');
}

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

function getAuthState(sock, msg) {
  const isFromMe = Boolean(msg?.key?.fromMe);
  const candidates = getSenderCandidates(msg, sock);
  let isFromOwner = false;
  let isFromAdmin = false;

  for (const id of candidates) {
    const num = normalizeId(id);
    if (!num) continue;
    if (FOUNDER_IDENTIFIERS.has(num) || OWNER_IDS.has(num)) isFromOwner = true;
    if (STRICT_ADMIN_NUMBERS.has(num) || ADMIN_NUMBERS.has(num)) isFromAdmin = true;
  }

  return { isFromMe, isFromOwner, isFromAdmin, ok: Boolean(isFromOwner || isFromAdmin) };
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

function getMentionedJids(msg) {
  const ctx = getContextInfo(msg);
  return Array.isArray(ctx?.mentionedJid) && ctx.mentionedJid.length > 0 ? ctx.mentionedJid : [];
}

function getQuotedImageMessage(msg) {
  return unwrapMessage(getContextInfo(msg)?.quotedMessage)?.imageMessage || null;
}

function isFounder(msg, sock) {
  return getAuthState(sock, msg).isFromOwner;
}

function isAuthorizedMod(chatId, msg, sock) {
  return getAuthState(sock, msg).ok;
}

function isStrictThreeAdmin(sock, chatId, msg) {
  const targetMsg = msg || chatId;
  const targetSock = msg ? sock : chatId;
  return getAuthState(targetSock, targetMsg).ok;
}

module.exports = {
  getPrimarySenderJid,
  getAuthState,
  unwrapMessage,
  getQuotedStanzaId,
  getQuotedMessageObject,
  getMentionedJids,
  getQuotedImageMessage,
  isFounder,
  isAuthorizedMod,
  isStrictThreeAdmin
};
