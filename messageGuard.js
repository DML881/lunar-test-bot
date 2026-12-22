
let lastStartTime = Math.floor(Date.now() / 1000);

/**
 * تسجيل وقت تشغيل البوت من جديد
 */
function resetMessageGuard() {
  lastStartTime = Math.floor(Date.now() / 1000);
}

/**
 * التحقق هل الرسالة جديدة بعد تشغيل البوت
 */
function isNewMessage(message) {
  if (!message?.messageTimestamp) return false;

  const messageTime = Number(message.messageTimestamp);

  if (!Number.isFinite(messageTime)) return false;

  return messageTime >= lastStartTime;
}

module.exports = {
  resetMessageGuard,
  isNewMessage
};
