const fs = require('fs');
const {
  DATA_FILE,
  TEMP_DATA_FILE,
  BACKUP_DATA_FILE,
  FOUNDER_IDENTIFIERS,
  PRIMARY_OWNER_KEY,
  THREE_DAYS_MS
} = require('./config');

function normalizeGameText(s) {
  return String(s || '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function isInfinitySymbol(raw) {
  if (!raw) return false;
  const s = String(raw).trim();
  return s === '∞' || s === '♾' || s === '♾️';
}

function normalizeDigits(str) {
  if (!str) return '';
  const arabicMap = {
    '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
    '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
    '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
    '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9'
  };
  return String(str)
    .replace(/[٠-٩۰-۹]/g, (d) => arabicMap[d] || d)
    .replace(/[^0-9]/g, '');
}

function parsePositiveBigInt(raw) {
  const cleaned = normalizeDigits(raw);
  if (!cleaned) return null;
  try {
    const val = BigInt(cleaned);
    return val > 0n ? val : null;
  } catch (_) {
    return null;
  }
}

function toBigIntSafe(val) {
  if (isInfinitySymbol(val)) return 0n;
  if (typeof val === 'bigint') return val >= 0n ? val : 0n;
  const cleaned = normalizeDigits(val ?? '0');
  if (!cleaned) return 0n;
  try {
    const n = BigInt(cleaned);
    return n >= 0n ? n : 0n;
  } catch (_) {
    return 0n;
  }
}

function normalizeId(jid) {
  if (!jid) return '';
  return String(jid).split(':')[0].split('@')[0].replace(/[^0-9]/g, '');
}

function getUserKey(jid) {
  const rawNum = normalizeId(jid);
  if (FOUNDER_IDENTIFIERS.has(rawNum)) return PRIMARY_OWNER_KEY;
  if (rawNum === '201063533764' || rawNum === '23755564838934') return '201063533764';
  if (rawNum === '201126599973' || rawNum === '73169834647680') return '201126599973';
  if (rawNum) return rawNum;
  return String(jid || '').trim();
}

function isUserInfiniteMoney(profile) {
  return Boolean(profile?.infiniteMoney) || isInfinitySymbol(profile?.money);
}

function tryReadJsonFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    if (!raw || !raw.trim()) return null;
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}

function mergeUserEntry(target, incoming) {
  if (!incoming || typeof incoming !== 'object') return target;
  if (incoming.title) target.title = incoming.title;
  if (incoming.rank) target.rank = incoming.rank;
  if (incoming.avatarPath && fs.existsSync(incoming.avatarPath)) target.avatarPath = incoming.avatarPath;
  if (isInfinitySymbol(incoming.money) || incoming.infiniteMoney) {
    target.infiniteMoney = true;
    target.money = '∞';
  } else if (!target.infiniteMoney) {
    const tVal = toBigIntSafe(target.money);
    const iVal = toBigIntSafe(incoming.money);
    target.money = (iVal > tVal ? iVal : tVal).toString();
  }
  if (isInfinitySymbol(incoming.streak) || incoming.infiniteStreak) {
    target.infiniteStreak = true;
    target.streak = '∞';
  } else if (!target.infiniteStreak && typeof incoming.streak === 'number' && incoming.streak > Number(target.streak || 0)) {
    target.streak = incoming.streak;
  }
  if (isInfinitySymbol(incoming.wins) || incoming.infiniteWins) {
    target.infiniteWins = true;
    target.wins = '∞';
  } else if (!target.infiniteWins && typeof incoming.wins === 'number' && incoming.wins > Number(target.wins || 0)) {
    target.wins = incoming.wins;
  }
  if (Array.isArray(incoming.warnings) && incoming.warnings.length > target.warnings.length) target.warnings = incoming.warnings;
  if (incoming.bag && typeof incoming.bag === 'object') target.bag = { ...(target.bag || {}), ...incoming.bag };
  if (typeof incoming.shield === 'boolean') target.shield = incoming.shield;
  if (typeof incoming.luckyBoostUntil === 'number') target.luckyBoostUntil = Math.max(Number(target.luckyBoostUntil || 0), incoming.luckyBoostUntil);
  return target;
}

function loadPersistentData() {
  const empty = {
    users: {}, adminBalance: '0', modes: {},
    modeControl: { activeMode: 'guild', authorized: true },
    extraFounders: [], extraAdmins: [],
    secretConfig: { password: null, overrides: {}, customQuestions: [] }
  };
  const primary = tryReadJsonFile(DATA_FILE);
  const backup = tryReadJsonFile(BACKUP_DATA_FILE);
  const source = primary || backup;
  if (!source) return empty;
  const mergedUsers = {};
  const rawUsers = source.users && typeof source.users === 'object' ? source.users : {};
  const backupUsers = backup?.users && typeof backup.users === 'object' ? backup.users : {};
  for (const [k, v] of Object.entries({ ...backupUsers, ...rawUsers })) {
    const cleanK = String(k || '').trim();
    if (!cleanK) continue;
    if (!mergedUsers[cleanK]) {
      mergedUsers[cleanK] = {
        title: null, rank: null, money: '0', infiniteMoney: false,
        streak: 0, infiniteStreak: false, dailyMsgs: 0, streakWindowStart: Date.now(),
        warnings: [], wins: 0, infiniteWins: false, avatarPath: null, bag: {}, shield: false, luckyBoostUntil: 0
      };
    }
    mergeUserEntry(mergedUsers[cleanK], v);
  }
  const sec = source.secretConfig && typeof source.secretConfig === 'object' ? source.secretConfig : {};
  return {
    users: mergedUsers,
    adminBalance: source.adminBalance !== undefined ? String(source.adminBalance) : '0',
    modes: source.modes && typeof source.modes === 'object' ? source.modes : {},
    modeControl: { activeMode: 'guild', authorized: true },
    extraFounders: [],
    extraAdmins: [],
    secretConfig: {
      password: typeof sec.password === 'string' && sec.password.trim() ? sec.password.trim() : null,
      overrides: sec.overrides && typeof sec.overrides === 'object' ? sec.overrides : {},
      customQuestions: Array.isArray(sec.customQuestions) ? sec.customQuestions : []
    }
  };
}

const db = loadPersistentData();

function savePersistentData() {
  try {
    const payload = JSON.stringify(db, null, 2);
    fs.writeFileSync(TEMP_DATA_FILE, payload, 'utf8');
    fs.renameSync(TEMP_DATA_FILE, DATA_FILE);
    fs.writeFileSync(BACKUP_DATA_FILE, payload, 'utf8');
  } catch (_) {}
}
savePersistentData();

function getStrictConfiguredMode(chatId) {
  if (chatId && db.modes && (db.modes[chatId] === 'basic' || db.modes[chatId] === 'guild')) return db.modes[chatId];
  return 'guild';
}

function applyAuthorizedMode(mode, chatId = null) {
  const normalized = mode === 'basic' ? 'basic' : 'guild';
  db.modeControl = { activeMode: normalized, authorized: true };
  if (!db.modes || typeof db.modes !== 'object') db.modes = {};
  if (chatId) db.modes[chatId] = normalized;
  else for (const k of Object.keys(db.modes)) db.modes[k] = normalized;
  savePersistentData();
  return normalized;
}

function getUserProfile(jid) {
  const key = getUserKey(jid);
  if (!db.users[key]) {
    db.users[key] = {
      title: null, rank: null, money: '0', infiniteMoney: false,
      streak: 0, infiniteStreak: false, dailyMsgs: 0, streakWindowStart: Date.now(),
      warnings: [], wins: 0, infiniteWins: false, avatarPath: null, bag: {}, shield: false, luckyBoostUntil: 0
    };
    savePersistentData();
  }
  const u = db.users[key];
  if (!Array.isArray(u.warnings)) u.warnings = [];
  if (!u.bag || typeof u.bag !== 'object') u.bag = {};
  if (typeof u.shield !== 'boolean') u.shield = false;
  if (typeof u.luckyBoostUntil !== 'number') u.luckyBoostUntil = Number(u.luckyBoostUntil) || 0;
  if (isInfinitySymbol(u.money)) { u.infiniteMoney = true; u.money = '∞'; }
  else { u.infiniteMoney = Boolean(u.infiniteMoney); u.money = u.infiniteMoney ? '∞' : toBigIntSafe(u.money).toString(); }
  if (isInfinitySymbol(u.streak) || u.infiniteStreak) { u.infiniteStreak = true; u.streak = '∞'; }
  else { u.streak = Number(u.streak) || 0; }
  if (isInfinitySymbol(u.wins) || u.infiniteWins) { u.infiniteWins = true; u.wins = '∞'; }
  else { u.wins = Number(u.wins) || 0; }
  if (typeof u.dailyMsgs !== 'number') u.dailyMsgs = Number(u.dailyMsgs) || 0;
  if (!u.streakWindowStart) u.streakWindowStart = Date.now();
  const now = Date.now();
  const filtered = u.warnings.filter((ts) => now - ts < THREE_DAYS_MS);
  if (filtered.length !== u.warnings.length) { u.warnings = filtered; savePersistentData(); }
  return u;
}

function findUserByTitle(titleQuery) {
  const qNorm = normalizeGameText(titleQuery);
  if (!qNorm || !db.users || typeof db.users !== 'object') return null;
  for (const [key, prof] of Object.entries(db.users)) {
    if (!prof || !prof.title) continue;
    if (normalizeGameText(prof.title) === qNorm) {
      return { jid: String(key).includes('@') ? key : `${normalizeId(key) || key}@s.whatsapp.net`, key, profile: prof };
    }
  }
  for (const [key, prof] of Object.entries(db.users)) {
    if (!prof || !prof.title) continue;
    if (normalizeGameText(prof.title).includes(qNorm)) {
      return { jid: String(key).includes('@') ? key : `${normalizeId(key) || key}@s.whatsapp.net`, key, profile: prof };
    }
  }
  return null;
}

module.exports = {
  db,
  normalizeGameText,
  isInfinitySymbol,
  normalizeDigits,
  parsePositiveBigInt,
  toBigIntSafe,
  normalizeId,
  getUserKey,
  isUserInfiniteMoney,
  savePersistentData,
  getStrictConfiguredMode,
  applyAuthorizedMode,
  getUserProfile,
  findUserByTitle
};
