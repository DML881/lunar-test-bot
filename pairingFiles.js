
const { handleSystemInfo } = require('./systemInfo');

// ================= PAIRING FILES =================

async function handlePairedCommands(deps) {
  const {
    text
  } = deps;

  // SYSTEM INFO
  const systemHandled = await handleSystemInfo(deps);

  if (systemHandled) return true;

  return false;
}

// ================= EXPORTS =================

module.exports = {
  handlePairedCommands
};
