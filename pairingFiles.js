
const messageGuard = require('./messageGuard');
const luckyCardSystem = require('./luckycardsystem');
const menuSystem = require('./menu');
const systemInfo = require('./systemInfo');

async function handlePairedFiles(options) {
  const {
    sock,
    chatId,
    msg,
    text,
    isStrictAdmin,
    safeSend,
    reactWithEmoji
  } = options;

  // نظام معلومات البوت
  if (typeof systemInfo.handleSystemInfo === 'function') {
    const handled = await systemInfo.handleSystemInfo({
      sock,
      chatId,
      msg,
      text,
      isStrictAdmin,
      safeSend,
      reactWithEmoji
    });

    if (handled) return true;
  }

  return false;
}

module.exports = {
  handlePairedFiles,

  messageGuard,
  luckyCardSystem,
  menuSystem,
  systemInfo
};
