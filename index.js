// LUNAR_SAFE_PROCESS_GUARD
process.on("unhandledRejection", (e) => {
  const m = String(e?.message || e || "");
  if (m.includes("MessageCounterError") || m.includes("bad-request")) return;
  console.log("SAFE_REJECTION:", m);
});
process.on("uncaughtException", (e) => {
  const m = String(e?.message || e || "");
  if (m.includes("MessageCounterError") || m.includes("bad-request")) return;
  console.log("SAFE_EXCEPTION:", m);
});
// SAFE_UNHANDLED_REJECTION
// SILENCE_SIGNAL_NOISE
const __origErr = console.error.bind(console);
console.error = (...args) => {
  const m = String(args[0] || "");
  if (m.includes("MessageCounterError") || m.includes("Failed to decrypt message") || m.includes("Session error:") || m.includes("bad-request")) return;
  __origErr(...args);
};

// SILENCE_LIBSIGNAL_SESSION_DUMP
const __origLog = console.log.bind(console);
console.log = (...args) => {
  const first = args[0];
  if (typeof first === "string" && (first.includes("Closing session:") || first.includes("SessionEntry"))) return;
  if (first && typeof first === "object" && ("currentRatchet" in first || "indexInfo" in first || "_chains" in first)) return;
  return __origLog(...args);
};

try { if (typeof process.loadEnvFile === "function") process.loadEnvFile(".env"); } catch (_) {}

const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  Browsers,
  downloadContentFromMessage
} = require('@whiskeysockets/baileys');
const qrcode = require('qrcode-terminal');
const P = require('pino');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { handleAutoMenus } = require("./autoMenus");
const { resetMessageGuard, isNewMessage } = require("./messageGuard");

// =====================================================
// =               اعدادات الصلاحيات والملفات          =
// =====================================================
const FOUNDER_ID = '201002707721';

const FOUNDER_IDENTIFIERS = new Set([
  '201002707721',
  '261761747910732'
]);

const STRICT_ADMIN_NUMBERS = new Set([
  '201002707721',
  '261761747910732',
  '201063533764',
  '23755564838934',
  '201126599973',
  '73169834647680',
  '212653038845',
  '214933803393091',
]);

const OWNER_IDS = new Set([
  '201002707721',
  '261761747910732'
]);

const ADMIN_NUMBERS = new Set([
  '201002707721',
  '261761747910732',
  '201063533764',
  '23755564838934',
  '201126599973',
  '73169834647680',
  '212653038845',
  '214933803393091'
]);

const KICK_EXEMPT_NUMBERS = new Set([
  '201002707721',
  '261761747910732',
  '201063533764',
  '23755564838934',
  '201126599973',
  '73169834647680',
  '212653038845',
  '214933803393091'
]);

const PRIMARY_OWNER_KEY = '201002707721';

const BASE_DIR = path.resolve(__dirname);
const DATA_FILE = path.join(BASE_DIR, 'bot_data.json');
const TEMP_DATA_FILE = path.join(BASE_DIR, 'bot_data.json.tmp');
const BACKUP_DATA_FILE = path.join(BASE_DIR, 'bot_data.backup.json');
const AVATARS_DIR = path.join(BASE_DIR, 'avatars');
const MEDIA_TEMP_DIR = path.join(BASE_DIR, 'temp_songs');
const DELETED_LOG_FILE = path.join(BASE_DIR, 'deleted_messages.json');

// =====================================================
// =               قائمة فيديوهات TstCMDLB              =
// =====================================================
const PRIMARY_VIDEO_NAMES = new Set(['ss.mp4', 'ss2.mp4', 'ss3.mp4']);
const BLOCKED_VIDEO_NAMES = new Set(['test_circle.mp4']);
const MAX_TST_VIDEO_BYTES = 8 * 1024 * 1024;

const TST_VIDEO_NAMES = [
  'AB.mp4', 'AK.mp4', 'AK2.mp4', 'AS.mp4', 'B1.mp4', 'B2.mp4', 'B3.mp4',
  'BAKA.mp4', 'bllk.mp4', 'bllk2.mp4', 'bllk3.mp4', 'CNE.mp4', 'DM.mp4', 'DMC.mp4',
  'DMDMS.mp4', 'DMK.mp4', 'dmslayer.mp4', 'DMTJ.mp4', 'Fairy.mp4', 'GF.mp4',
  'GJ.mp4', 'GJ2.mp4', 'GJ9.mp4', 'gjjk.mp4', 'GJO.mp4', 'GK.mp4', 'GS.mp4',
  'GS2.mp4', 'Hcats.mp4', 'HJ.mp4', 'JDAS.mp4', 'JG.mp4', 'JG2.mp4', 'JJ4.mp4',
  'jjk.mp4', 'jjk2.mp4', 'jjk3.mp4', 'JP.mp4', 'KK.mp4', 'KLYN.mp4', 'LV.mp4',
  'MG.mp4', 'MGE.mp4', 'ML.mp4', 'mn.mp4', 'NBE.mp4', 'NEW.mp4', 'NFGJ.mp4',
  'NFGJ2.mp4', 'NN.mp4', 'OB.mp4', 'RT.mp4', 'SBMW.mp4', 'SE.mp4', 'SG.mp4',
  'SK.mp4', 'SKJ.mp4', 'SKK.mp4', 'SKKK.mp4', 'SKKKK.mp4', 'SKKKKK.mp4',
  'SMN.mp4', 'SN.mp4', 'Ss.mp4', 'Ss2.mp4', 'Ss3.mp4', 'Sukunaedit.mp4',
  'Sukunaedit2.mp4', 'TJ.mp4', 'tokitoslayer.mp4', 'TYJJK.mp4', 'YA.mp4',
  'YE.mp4', 'YOGJ.mp4', 'ZN.mp4'
];

// =====================================================
// =               إعدادات متجر وحقيبة LUNAR            =
// =====================================================
const LUNAR_SHOP_ITEMS = [
  { name: 'طلب ملصقات', price: 100, emoji: '✨' },
  { name: 'تغيير اللقب', price: 250, emoji: '🪪' },
  { name: 'محو انذار', price: 500, emoji: '📛' },
  { name: 'درع الحماية', price: 450, emoji: '🛡' },
  { name: 'مرسوم الانذار', price: 300, emoji: '⚠️' },
  { name: 'رتبة النجم',price: 5000, emoji: '🌟' },
  { name: 'مقابلة النخبة', price: 7500, emoji: '🎙️' },
  { name: 'رتبة التاج الملكي', price: 10000, emoji: '👑' },
  { name: 'صندوق الجوائز', price: 500, emoji: '🎁' },
  { name: 'بطاقة الحظ', price: 250, emoji: '🍀', maintenance: true }
];

const pendingShopActions = new Map();

function getShopActionKey(chatId, senderJid) {
  return `${chatId}::${getUserKey(senderJid) || senderJid}`;
}

function addItemToUserBag(profile, itemName, qty = 1) {
  if (!profile.bag || typeof profile.bag !== 'object') profile.bag = {};
  profile.bag[itemName] = (Number(profile.bag[itemName]) || 0) + qty;
}

function removeItemFromUserBag(profile, itemName, qty = 1) {
  if (!profile.bag || typeof profile.bag !== 'object') return false;
  const curr = Number(profile.bag[itemName]) || 0;
  if (curr < qty) return false;
  const next = curr - qty;
  if (next <= 0) {
    delete profile.bag[itemName];
  } else {
    profile.bag[itemName] = next;
  }
  return true;
}

function drawWeightedShopPrize() {
  const pool = LUNAR_SHOP_ITEMS.filter((item) => item.name !== 'صندوق الجوائز' && !item.maintenance);
  const weights = pool.map((item) => 1 / item.price);
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let rand = Math.random() * totalWeight;
  for (let i = 0; i < pool.length; i++) {
    rand -= weights[i];
    if (rand <= 0) return pool[i];
  }
  return pool[0];
}

function getTstFolderCandidates() {
  const homeDir = process.env.HOME || '/data/data/com.termux/files/home';
  return [
    path.join(BASE_DIR, 'TstCMDLB'),
    path.join(homeDir, 'TstCMDLB'),
    '/storage/emulated/0/TstCMDLB',
    path.join(homeDir, 'storage', 'shared', 'TstCMDLB'),
    path.join(homeDir, 'storage', 'shared', 'Download', 'TstCMDLB'),
    path.join(homeDir, 'storage', 'shared', 'DCIM', 'TstCMDLB'),
    path.join(homeDir, 'storage', 'shared', 'Movies', 'TstCMDLB'),
    path.join(BASE_DIR, 'media', 'TstCMDLB')
  ];
}

function getValidMediaBuffer(filePath, minBytes = 1024, maxBytes = Infinity) {
  try {
    if (!filePath || !fs.existsSync(filePath)) return null;
    const base = path.basename(filePath).toLowerCase();
    if (BLOCKED_VIDEO_NAMES.has(base)) return null;
    const st = fs.statSync(filePath);
    if (!st.isFile() || st.size < minBytes || st.size > maxBytes) return null;
    return fs.readFileSync(filePath);
  } catch (_) {
    return null;
  }
}

function getStrictMoonBuffer() {
  const candidates = [
    path.join(BASE_DIR, 'moon.jpg'),
    path.join(BASE_DIR, 'media', 'moon.jpg')
  ];
  for (const p of candidates) {
    const buf = getValidMediaBuffer(p, 1024);
    if (buf) return buf;
  }
  return null;
}

function saveBotMoonImageBuffer(buf) {
  if (!buf || !Buffer.isBuffer(buf) || buf.length < 100) return false;
  let savedAny = false;
  const targets = [
    path.join(BASE_DIR, 'moon.jpg'),
    path.join(BASE_DIR, 'media', 'moon.jpg')
  ];
  for (const target of targets) {
    try {
      const dir = path.dirname(target);
      if (dir === path.join(BASE_DIR, 'media') && !fs.existsSync(dir)) continue;
      fs.writeFileSync(target, buf);
      savedAny = true;
    } catch (_) {}
  }
  return savedAny;
}

function getSukunaReplacementBuffer() {
  const folders = getTstFolderCandidates();
  for (const dir of folders) {
    const p1 = path.join(dir, 'Sukunaedit.mp4');
    const b1 = getValidMediaBuffer(p1, 1024, MAX_TST_VIDEO_BYTES);
    if (b1) return { buf: b1, name: 'Sukunaedit.mp4', folder: dir };
    const p2 = path.join(dir, 'Sukunaedit2.mp4');
    const b2 = getValidMediaBuffer(p2, 1024, MAX_TST_VIDEO_BYTES);
    if (b2) return { buf: b2, name: 'Sukunaedit2.mp4', folder: dir };
  }
  return null;
}

const lastSentByChat = new Map();

function collectAvailableTstVideos() {
  const folders = getTstFolderCandidates().filter((dir) => {
    try {
      return fs.existsSync(dir) && fs.statSync(dir).isDirectory();
    } catch (_) {
      return false;
    }
  });

  const foundByName = new Map();

  for (const dir of folders) {
    let entries = [];
    try {
      entries = fs.readdirSync(dir);
    } catch (_) {
      continue;
    }
    const exactLowerMap = new Map();
    for (const entry of entries) {
      exactLowerMap.set(String(entry).toLowerCase(), path.join(dir, entry));
    }

    for (const name of TST_VIDEO_NAMES) {
      const low = name.toLowerCase();
      if (BLOCKED_VIDEO_NAMES.has(low) || foundByName.has(low)) continue;
      const fullPath = exactLowerMap.get(low);
      if (fullPath && fs.existsSync(fullPath)) {
        foundByName.set(low, {
          name,
          filePath: fullPath,
          weight: PRIMARY_VIDEO_NAMES.has(low) ? 35 : 1
        });
      }
    }

    for (const entry of entries) {
      const low = String(entry).toLowerCase();
      if (!low.endsWith('.mp4') || BLOCKED_VIDEO_NAMES.has(low) || foundByName.has(low)) continue;
      foundByName.set(low, {
        name: entry,
        filePath: path.join(dir, entry),
        weight: PRIMARY_VIDEO_NAMES.has(low) ? 35 : 1
      });
    }
  }

  return [...foundByName.values()];
}

function pickWeightedTstVideoBuffer(chatId = null) {
  const pool = collectAvailableTstVideos();
  if (pool.length > 0) {
    const validPool = [];
    for (const item of pool) {
      const buf = getValidMediaBuffer(item.filePath, 1024, MAX_TST_VIDEO_BYTES);
      if (buf) validPool.push({ ...item, buf });
    }
    if (validPool.length > 0) {
      const lastFile = chatId ? lastSentByChat.get(chatId) : null;
      const filteredPool = (lastFile && validPool.length > 1)
        ? validPool.filter((x) => x.filePath !== lastFile)
        : validPool;
      const activePool = filteredPool.length > 0 ? filteredPool : validPool;

      const totalWeight = activePool.reduce((acc, item) => acc + item.weight, 0);
      let roll = Math.random() * totalWeight;
      for (const item of activePool) {
        roll -= item.weight;
        if (roll <= 0) {
          if (chatId) lastSentByChat.set(chatId, item.filePath);
          return { buf: item.buf, name: item.name, folder: path.dirname(item.filePath) };
        }
      }
      const last = activePool[activePool.length - 1];
      if (chatId) lastSentByChat.set(chatId, last.filePath);
      return { buf: last.buf, name: last.name, folder: path.dirname(last.filePath) };
    }
  }

  return getSukunaReplacementBuffer();
}

if (!fs.existsSync(AVATARS_DIR)) fs.mkdirSync(AVATARS_DIR, { recursive: true });
if (!fs.existsSync(MEDIA_TEMP_DIR)) fs.mkdirSync(MEDIA_TEMP_DIR, { recursive: true });

const characters = [
  'لوفي', 'زورو', 'نامي', 'سابو', 'تشوبر', 'باغي', 'سانجي', 'اس', 'روجر', 'لاو',
  'يسوب', 'ساكورا', 'ناروتو', 'ايتاتشي', 'مادارا', 'كاكاشي', 'غوجو', 'سوكونا', 'يوجي', 'ميغومي',
  'هاكاري', 'ماكي', 'باندا', 'اينوماكي', 'توجي', 'غيتو', 'تودو', 'تانجيرو', 'نيزوكو', 'ميتسوري',
  'زينيتسو', 'اينوسكي', 'شينوبو', 'غيومي', 'غيو', 'توكيتو', 'سانيمي', 'رينجوكو', 'تينغن', 'اوباناي',
  'كاغايا', 'مايكل', 'إل', 'كيرا', 'ايساغي', 'رين', 'ناجي', 'باتشيرا', 'شيجيري', 'كونيجامي',
  'بارو', 'ريو', 'كاراسو', 'اوتويا', 'اريو', 'جاجامارو', 'ايكي', 'ايكو', 'كينيو', 'رانزي',
  'كورونا', 'شيدو', 'ايجو', 'ايجاراشي', 'ناروهايا', 'هيوري', 'نيجيرو', 'تسوروجي', 'كايزر', 'ساي',
  'نيس', 'لوكي', 'نويل', 'انيا', 'كيلوا', 'غون', 'غوكو', 'بيروس', 'فيجيتا', 'ايرين', 'ليفاي'
];

const flagsList = [
  { flag: '🇪🇬', name: 'مصر' }, { flag: '🇯🇴', name: 'الاردن' }, { flag: '🇦🇪', name: 'الامارات' },
  { flag: '🇮🇶', name: 'العراق' }, { flag: '🇸🇦', name: 'السعودية' }, { flag: '🇾🇪', name: 'اليمن' },
  { flag: '🇱🇧', name: 'لبنان' }, { flag: '🇵🇸', name: 'فلسطين' }, { flag: '🇸🇩', name: 'السودان' },
  { flag: '🇸🇾', name: 'سوريا' }, { flag: '🇱🇾', name: 'ليبيا' }, { flag: '🇹🇳', name: 'تونس' },
  { flag: '🇰🇼', name: 'الكويت' }, { flag: '🇶🇦', name: 'قطر' }, { flag: '🇲🇦', name: 'المغرب' },
  { flag: '🇩🇿', name: 'الجزائر' }, { flag: '🇧🇭', name: 'البحرين' }, { flag: '🇦🇷', name: 'الارجنتين' },
  { flag: '🇧🇷', name: 'البرازيل' }, { flag: '🇳🇿', name: 'نيوزلندا' }, { flag: '🇨🇳', name: 'الصين' },
  { flag: '🇪🇸', name: 'اسبانيا' }, { flag: '🇫🇷', name: 'فرنسا' }, { flag: '🇺🇸', name: 'الولايات المتحدة' },
  { flag: '🇮🇷', name: 'ايران' }, { flag: '🇯🇵', name: 'اليابان' }, { flag: '🇮🇳', name: 'الهند' },
  { flag: '🇮🇹', name: 'ايطاليا' }, { flag: '🇵🇱', name: 'بولاندا' }, { flag: '🇳🇬', name: 'نيجيريا' },
  { flag: '🇵🇹', name: 'البرتغال' }, { flag: '🇵🇰', name: 'باكستان' }, { flag: '🇹🇷', name: 'تركيا' },
  { flag: '🇻🇳', name: 'فيتنام' }, { flag: '🇲🇽', name: 'المكسيك' }, { flag: '🇰🇷', name: 'كوريا' },
  { flag: '🇸🇴', name: 'الصومال' }
];

const DEFAULT_SECRET_QUESTIONS = [
  { q: 'من هو افضل شخص في حياتك', answers: ['عبير'] },
  { q: 'من هو افضل صديق في حياتك', answers: ['عبدالرحمن', 'عبد الرحمن'] },
  { q: 'ما هي بلد صديقك المفضل', answers: ['مصر'] },
  { q: 'ما هي بلد افضل شخص بحياتك', answers: ['المغرب', 'مغرب'] },
  { q: 'ما البلد الذي تريد ان تسافرها', answers: ['المغرب', 'مغرب'] },
  { q: 'ما تاريخ ميلادك', answers: ['2014/5/23', '2014-5-23', '2014/05/23', '23/5/2014'] },
  { q: 'ما اسم اول نقابة دخلتها', answers: ['هينوكامي'] },
  { q: 'ما لونك المفضل', answers: ['الاسود', 'الأسود', 'اسود', 'أسود'] },
  { q: 'كم مره ركبت طائرة', answers: ['0', 'صفر', 'ولا مره', 'ولا مرة'] },
  { q: 'ما هو اكتر شي ندمت عليه', answers: ['حب اشخاص لم يستحقو حبي', 'حب أشخاص لم يستحقوا حبي'] },
  { q: 'ما هو اكتر كائن تخشاه', answers: ['العنكبوت', 'عنكبوت'] },
  { q: 'كم عدد اخوتك', answers: ['3', 'ثلاثة', 'ثلاث', 'تلاتة', 'تلات'] },
  { q: 'ما اغنيتك المفضلة', answers: ['Moonlight', 'moonlight'] },
  { q: 'من افضل مغني اجنبي لك', answers: ['XXXTENTACION', 'xxxtentacion'] },
  { q: 'من افضل مغني عربي لك', answers: ['توليت', 'توليت '] },
  { q: 'من اول صديق عرفته', answers: ['فارس'] },
  { q: 'ما افضل نوع كيك طبخته', answers: ['كيك اوريو', 'كيك أوريو', 'اوريو', 'أوريو'] }
];

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const GROUP_META_CACHE_TTL_MS = 30 * 1000;

const activeGames = new Map();
const pendingSongRequests = new Map();
const processedIds = new Set();
const botSentMsgIds = new Set();
const chatModerators = new Map();
const knownAdminIds = new Set();
const mutedChats = new Map();
const gamesBannedChats = new Map();
const userGamesBanned = new Map();
const adminWinEnabledChats = new Map();
const activeSwitchSessions = new Map();
const activeSecretSessions = new Map();
const groupMetaCache = new Map();

// =====================================================
// =               حالة الأوامر السرية الـ 14             =
// =====================================================
const globalWinLockedChats = new Map();
const antiLinkChats = new Map();
const messageHistoryStore = new Map();
const deletedMessagesStore = new Map();

function loadDeletedMessagesFromDisk() {
  try {
    if (!fs.existsSync(DELETED_LOG_FILE)) return;
    const raw = fs.readFileSync(DELETED_LOG_FILE, 'utf8');
    if (!raw || !raw.trim()) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      for (const [chatId, list] of Object.entries(parsed)) {
        if (Array.isArray(list)) {
          deletedMessagesStore.set(chatId, list.slice(-100));
        }
      }
    }
  } catch (_) {}
}

function saveDeletedMessagesToDisk() {
  try {
    const obj = {};
    for (const [chatId, list] of deletedMessagesStore.entries()) {
      obj[chatId] = Array.isArray(list) ? list.slice(-100) : [];
    }
    fs.writeFileSync(DELETED_LOG_FILE, JSON.stringify(obj, null, 2), 'utf8');
  } catch (_) {}
}

loadDeletedMessagesFromDisk();

function isGlobalWinLocked(chatId) {
  return Boolean(globalWinLockedChats.get(chatId));
}

function setGlobalWinLocked(chatId, locked) {
  globalWinLockedChats.set(chatId, Boolean(locked));
}

function isAntiLinkEnabled(chatId) {
  return Boolean(antiLinkChats.get(chatId));
}

function setAntiLinkEnabled(chatId, enabled) {
  antiLinkChats.set(chatId, Boolean(enabled));
}

function recordIncomingMessageForDeleteLog(chatId, msg, text) {
  if (!chatId || !msg?.key?.id) return;
  const cleanText = String(text || '').trim();
  if (!cleanText) return;
  if (!messageHistoryStore.has(chatId)) {
    messageHistoryStore.set(chatId, new Map());
  }
  const chatMap = messageHistoryStore.get(chatId);
  chatMap.set(msg.key.id, {
    id: msg.key.id,
    text: cleanText,
    sender: getPrimarySenderJid(msg),
    ts: Date.now()
  });
  if (chatMap.size > 400) {
    const oldestKey = chatMap.keys().next().value;
    chatMap.delete(oldestKey);
  }
}

function recordDeletedMessage(chatId, targetMsgId, fallbackText = null) {
  if (!chatId) return;
  const chatMap = messageHistoryStore.get(chatId);
  const found = targetMsgId && chatMap ? chatMap.get(targetMsgId) : null;
  const finalText = String(found?.text || fallbackText || '').trim();
  if (!finalText) return;

  if (!deletedMessagesStore.has(chatId)) {
    deletedMessagesStore.set(chatId, []);
  }
  const list = deletedMessagesStore.get(chatId);
  list.push({
    text: finalText,
    ts: Date.now()
  });
  if (list.length > 100) {
    deletedMessagesStore.set(chatId, list.slice(-100));
  }
  saveDeletedMessagesToDisk();
}

function containsLinkInText(rawText) {
  const s = String(rawText || '');
  return /(?:https?:\/\/|www\.|chat\.whatsapp\.com\/|whatsapp\.com\/channel\/|t\.me\/|telegram\.me\/|discord\.gg\/|youtu\.be\/|youtube\.com\/|instagram\.com\/|tiktok\.com\/|facebook\.com\/|fb\.watch\/|x\.com\/|twitter\.com\/)/i.test(s);
}

function extractMentionedOrSenderTarget(msg, fallbackSenderJid) {
  const mentioned = getMentionedJids(msg);
  if (mentioned && mentioned.length > 0) return mentioned[0];
  return fallbackSenderJid;
}

function extractNumberBeforeMention(rawText, prefix) {
  const withoutCmd = String(rawText || '').slice(prefix.length);
  const withoutMentions = withoutCmd.replace(/@[0-9]+/g, ' ').trim();
  const num = parsePositiveBigInt(withoutMentions);
  return num ? Number(num) : null;
}

async function getCachedGroupMetadata(sock, chatId) {
  if (!chatId || !chatId.endsWith('@g.us') || !sock?.groupMetadata) return null;
  const now = Date.now();
  const cached = groupMetaCache.get(chatId);
  if (cached && now - cached.ts < GROUP_META_CACHE_TTL_MS) {
    return cached.data;
  }
  try {
    const data = await sock.groupMetadata(chatId);
    if (data) {
      groupMetaCache.set(chatId, { ts: now, data });
    }
    return data;
  } catch (_) {
    return cached?.data || null;
  }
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
  return String(str).replace(/[٠-٩۰-۹]/g, (d) => arabicMap[d] || d).replace(/[^0-9]/g, '');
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

function isUserInfiniteMoney(profile) {
  return Boolean(profile?.infiniteMoney) || isInfinitySymbol(profile?.money);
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
  if (typeof incoming.streak === 'number' && incoming.streak > target.streak) target.streak = incoming.streak;
  if (typeof incoming.wins === 'number' && incoming.wins > target.wins) target.wins = incoming.wins;
  if (Array.isArray(incoming.warnings) && incoming.warnings.length > target.warnings.length) target.warnings = incoming.warnings;
  if (incoming.bag && typeof incoming.bag === 'object') {
    target.bag = { ...(target.bag || {}), ...incoming.bag };
  }
  if (typeof incoming.shield === 'boolean') target.shield = incoming.shield;
  return target;
}

function loadPersistentData() {
  const empty = {
    users: {},
    adminBalance: '0',
    modes: {},
    modeControl: { activeMode: 'guild', authorized: true },
    extraFounders: [],
    extraAdmins: [],
    secretConfig: {
      password: null,
      overrides: {},
      customQuestions: []
    }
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
        streak: 0, dailyMsgs: 0, streakWindowStart: Date.now(),
        warnings: [], wins: 0, avatarPath: null, bag: {}, shield: false
      };
    }
    mergeUserEntry(mergedUsers[cleanK], v);
  }
  const sec = source.secretConfig && typeof source.secretConfig === 'object' ? source.secretConfig : {};
  return {
    users: mergedUsers,
    adminBalance: source.adminBalance !== undefined ? String(source.adminBalance) : '0',
    modes: source.modes && typeof source.modes === 'object' ? source.modes : {},
    modeControl: {
      activeMode: 'guild',
      authorized: true
    },
    extraFounders: Array.isArray(source.extraFounders)
      ? [...new Set(source.extraFounders.map(normalizeDigits).filter(Boolean))]
      : [],
    extraAdmins: Array.isArray(source.extraAdmins)
      ? [...new Set(source.extraAdmins.map(normalizeDigits).filter(Boolean))]
      : [],
    secretConfig: {
      password: typeof sec.password === 'string' && sec.password.trim() ? sec.password.trim() : null,
      overrides: sec.overrides && typeof sec.overrides === 'object' ? sec.overrides : {},
      customQuestions: Array.isArray(sec.customQuestions) ? sec.customQuestions : []
    }
  };
}

const db = loadPersistentData();
db.extraFounders = [];
db.extraAdmins = [];
if (!db.secretConfig || typeof db.secretConfig !== 'object') {
  db.secretConfig = { password: null, overrides: {}, customQuestions: [] };
}
if (!Array.isArray(db.secretConfig.customQuestions)) {
  db.secretConfig.customQuestions = [];
}
db.modeControl = { activeMode: 'guild', authorized: true };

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
  if (chatId && db.modes && (db.modes[chatId] === 'basic' || db.modes[chatId] === 'guild')) {
    return db.modes[chatId];
  }
  return 'guild';
}

function applyAuthorizedMode(mode, chatId = null) {
  const normalized = mode === 'basic' ? 'basic' : 'guild';
  db.modeControl = { activeMode: normalized, authorized: true };
  if (!db.modes || typeof db.modes !== 'object') db.modes = {};
  if (chatId) {
    db.modes[chatId] = normalized;
  } else {
    for (const k of Object.keys(db.modes)) {
      db.modes[k] = normalized;
    }
  }
  savePersistentData();
  return normalized;
}

async function reactWithEmoji(sock, chatId, msg, emoji) {
  if (!emoji || !msg?.key || !sock?.sendMessage) return;
  try {
    await sock.sendMessage(chatId, {
      react: {
        text: emoji,
        key: {
          remoteJid: msg.key.remoteJid || chatId,
          fromMe: Boolean(msg.key.fromMe),
          id: msg.key.id,
          ...(msg.key.participant ? { participant: msg.key.participant } : {})
        }
      }
    });
  } catch (_) {}
}

function getUserProfile(jid) {
  const key = getUserKey(jid);
  if (!db.users[key]) {
    db.users[key] = {
      title: null, rank: null, money: '0', infiniteMoney: false,
      streak: 0, dailyMsgs: 0, streakWindowStart: Date.now(),
      warnings: [], wins: 0, avatarPath: null, bag: {}, shield: false
    };
    savePersistentData();
  }
  const u = db.users[key];
  if (!Array.isArray(u.warnings)) u.warnings = [];
  if (!u.bag || typeof u.bag !== 'object') u.bag = {};
  if (typeof u.shield !== 'boolean') u.shield = false;
  if (isInfinitySymbol(u.money)) {
    u.infiniteMoney = true; u.money = '∞';
  } else {
    u.infiniteMoney = Boolean(u.infiniteMoney);
    u.money = u.infiniteMoney ? '∞' : toBigIntSafe(u.money).toString();
  }
  if (typeof u.streak !== 'number') u.streak = Number(u.streak) || 0;
  if (typeof u.dailyMsgs !== 'number') u.dailyMsgs = Number(u.dailyMsgs) || 0;
  if (!u.streakWindowStart) u.streakWindowStart = Date.now();
  if (typeof u.wins !== 'number') u.wins = Number(u.wins) || 0;
  const now = Date.now();
  const filtered = u.warnings.filter((ts) => now - ts < THREE_DAYS_MS);
  if (filtered.length !== u.warnings.length) {
    u.warnings = filtered;
    savePersistentData();
  }
  return u;
}

function findUserByTitle(titleQuery) {
  const qNorm = normalizeGameText(titleQuery);
  if (!qNorm || !db.users || typeof db.users !== 'object') return null;

  for (const [key, prof] of Object.entries(db.users)) {
    if (!prof || !prof.title) continue;
    if (normalizeGameText(prof.title) === qNorm) {
      const jid = String(key).includes('@') ? key : `${normalizeId(key) || key}@s.whatsapp.net`;
      return { jid, key, profile: prof };
    }
  }

  for (const [key, prof] of Object.entries(db.users)) {
    if (!prof || !prof.title) continue;
    if (normalizeGameText(prof.title).includes(qNorm)) {
      const jid = String(key).includes('@') ? key : `${normalizeId(key) || key}@s.whatsapp.net`;
      return { jid, key, profile: prof };
    }
  }

  return null;
}

const WIN_MESSAGE = '*🌙مبروك لقد فزت🌙*';
const ADMIN_ONLY_MESSAGE = '*🌙هذا الأمر للأدمن فقط🌙*';
const FOUNDER_ONLY_MESSAGE = '*⚠️هذا الامر للمؤسس فقط⚠️*';
const GAMES_BANNED_MESSAGE = '*🌙الالعاب مقفولة حاليا🌙*';
const MAX_GAME_ATTEMPTS = 3;

const NEW_LUNAR_MENU = [
  "*🌙👑اوامر المؤسس👑🌙*",
  "*🌙تحكم الملفات—قايمة اوامر الملفات🌙*",
  "*🌙سكريت—فتح الاوامر السرية🌙*",
  "*🌙تعيين باس—اضافة باسورد🌙*",
  "*🌙ازالة الباس—ازالة الباسورد🌙*",
  "*🌙تعيين اجابة—تغيير اجابة🌙*",
  "*🌙تعيين سؤال—اضافة سؤال🌙*",
  "*🌙ازالة سؤال—حذف سؤال🌙*",
  "*🌙🛡اوامر الأدمن🛡🌙*",
  "*🌙تست—تأكيد ان البوت شغال🌙*",
  "*🌙فلوس رقم—اضافة للادمن🌙*",
  "*🌙خصم رقم—خصم من الادمن🌙*",
  "*🌙حظر @شخص—حظر شخص🌙*",
  "*🌙فك @شخص—فك حظر🌙*",
  "*🌙حظر—حظر الكل من الالعاب🌙*",
  "*🌙فك—فك حظر الكل من الالعاب🌙*",
  "*🌙اشراف @شخص—اشراف حد🌙*",
  "*🌙تنزيل @شخص—تنزيل حد🌙*",
  "*🌙ايقاف—ايقاف البوت🌙*",
  "*🌙تشغيل—تشغيل البوت🌙*",
  "*🌙صورة بوت—حفظ صورة البوت🌙*",
  "*🌙صورة @شخص—حفظ صورة🌙*",
  "*🌙صورة—حفظ صورة للادمن🌙*",
  "*🌙لقب @شخص اسم—حفظ لقب🌙*",
  "*🌙لقب اسم—حفظ لقب للادمن🌙*",
  "*🌙فلوس رقم شخص—فلوس لشخص🌙*",
  "*🌙خصم رقم @شخص—خصم لشخص🌙*",
  "*🌙انذار @شخص—اعطاء انذار🌙*",
  "*🌙خصم انذار @شخص—خصم انذار🌙*",
  "*🌙طرد @شخص—طرد شخص🌙*",
  "*🌙طرد @الكل—طرد الكل🌙*",
  "*🌙رتبة @شخص اسم—حفظ رتبة🌙*",
  "*🌙رتبة اسم—حفظ رتبة للادمن🌙*",
  "*🌙بروفايل @شخص—بروفايل شخص🌙*",
  "*🌙القاب—منشن الكل مع القابهم🌙*",
  "*🌙فتح—فتح الشات للكل🌙*",
  "*🌙قفل—قفل الشات للاعضاء🌙*",
  "*🌙منشن—منشن الكل🌙*",
  "*🌙اغنية اسم—معلومات اغنية🌙*",
  "*🌙صور اسم—عشر صور للطلب🌙*",
  "*🌙سويتش—فتح مود الAI🌙*",
  "*🌙🎮اوامر الالعاب🎮🌙*",
  "*🌙تفكيك—تفكيك اسم شخصية🌙*",
  "*🌙تركيب—تركيب اسم شخصية🌙*",
  "*🌙اعلام—علم دولة عشوائي🌙*",
  "*🌙سؤال—فزورة عشوائية🌙*",
  "*🌙كتابة—حكمة عشوائية🌙*",
  "*🌙العاب—قايمة الالعاب🌙*",
  "*🌙🧢اوامر للكل🧢🌙*",
  "*🌙اوامر—معرفة الاوامر🌙*",
  "*🌙بروفايل—فتح بروفايلك🌙*",
  "*🌙منح @شخص—منح شخص🌙*",
  "*🌙متجر—عرض متجر البوت🌙*",
  "*🌙حقيبة—عرض حقيبتك🌙*"
].join("\n");

const NEW_LUNAR_GAMES_LIST = [
  "_*🌙LUNAR MINIGAMES🌙*_",
  "_*🌙اعلام🌙*_",
  "_*🌙كتابة🌙*_",
  "_*🌙تفكيك🌙*_",
  "_*🌙تركيب🌙*_",
  "_*🌙سؤال🌙*_",
  "_*🌙.شرح لشرح الالعاب🌙*_",
  "_*🌙LUNAR MINIGAMES🌙*_"
].join("\n");

const LUNAR_RIDDLES = [
  { q: "ما هو الشيء الذي له عين واحدة ولا يرى؟", a: ["الإبرة", "الابرة", "إبرة", "ابرة"] },
  { q: "ما هو الشيء الذي كلما أخذت منه كَبُر؟", a: ["الحفرة", "حفرة"] },
  { q: "ما هو الشيء الذي يصعد ولا ينزل أبدًا؟", a: ["العمر", "عمر"] },
  { q: "ما هو الشيء الذي له أسنان ولا يعض؟", a: ["المشط", "مشط"] },
  { q: "ما هو الشيء الذي يمشي بلا رجلين ويدخل الأذن؟", a: ["الصوت", "صوت"] },
  { q: "ما هو الشيء الذي أمامك دائمًا ولا تراه؟", a: ["أنفك", "انفك", "الأنف", "الانف", "أنفي", "انفي"] },
  { q: "ما هو الشيء الذي ينكسر بمجرد أن تنطق باسمه؟", a: ["الصمت", "صمت"] },
  { q: "ما هو الشيء الذي له أربع أرجل ولا يمشي؟", a: ["الكرسي", "كرسي"] },
  { q: "ما هو الشيء الذي في وسط السماء؟", a: ["حرف الميم", "الميم", "ميم"] },
  { q: "ما هو الشيء الذي تستطيع أن تمسكه دون أن تلمسه؟", a: ["أنفاسك", "انفاسك", "النفس", "نفسك", "أنفاسي", "انفاسي"] },
  { q: "ما هو الشيء الذي يتكلم جميع اللغات دون أن يتعلم؟", a: ["الصدى", "صدى"] },
  { q: "ما هو الشيء الذي يمشي وهو واقف؟", a: ["الساعة", "ساعة"] },
  { q: "ما هو الشيء الذي له قلب ولا يشعر؟", a: ["الخس", "خس"] },
  { q: "ما هو الشيء الذي يصعد إلى الأعلى دون أن يتحرك؟", a: ["السلم", "سلم", "الدرج", "درج"] },
  { q: "ما هو الشيء الذي يملأ الغرفة دون أن يشغل مكانًا؟", a: ["الضوء", "ضوء", "النور", "نور"] },
  { q: "ما هو الشيء الذي له رقبة بلا رأس؟", a: ["الزجاجة", "زجاجة", "القارورة", "قارورة"] },
  { q: "ما هو البيت الذي ليس له باب ولا نافذة؟", a: ["البيضة", "بيضة"] },
  { q: "ما هو الشيء الذي يخترق الزجاج دون أن يكسره؟", a: ["الضوء", "ضوء", "النور", "نور"] },
  { q: "ما هو الشيء الذي إذا وضعته في الثلاجة لا يبرد؟", a: ["الفلفل الحار", "فلفل حار", "الشطة", "شطة"] },
  { q: "ما هو الشيء الذي يمشي على الماء دون أن يبتل؟", a: ["الظل", "ظل"] },
  { q: "ما هو الشيء الذي له أوراق وليس شجرة؟", a: ["الكتاب", "كتاب", "الدفتر", "دفتر"] },
  { q: "ما هو الشيء الذي تراه في الليل ثلاث مرات وفي النهار مرة واحدة؟", a: ["حرف اللام", "اللام", "لام"] },
  { q: "ما هو الشيء الذي كلما أخذت منه زاد؟", a: ["العلم", "علم", "المعرفة", "معرفة"] },
  { q: "ما هو الشيء الذي له لسان ولا يتكلم؟", a: ["الحذاء", "حذاء"] },
  { q: "ما هو الشيء الذي يبكي بلا عيون؟", a: ["السحاب", "سحاب", "الغيم", "غيم", "الغيمة", "غيمة"] },
  { q: "ما هو الشيء الذي يصعد وينزل ولا يتحرك؟", a: ["المصعد", "مصعد", "الاسانسير", "أسانسير", "اسانسير"] },
  { q: "ما هو الشيء الذي يوجد في كل مكان ولا يراه أحد؟", a: ["الهواء", "هواء"] },
  { q: "ما هو الشيء الذي له وجهان ولا يضحك؟", a: ["العملة", "عملة", "النقود", "نقود"] },
  { q: "ما هو الشيء الذي يأكل ولا يشبع؟", a: ["النار", "نار"] },
  { q: "ما هو الشيء الذي يجري ولا يمشي؟", a: ["النهر", "نهر"] },
  { q: "ما هو الشيء الذي يكون أمامك وخلفك في نفس الوقت؟", a: ["الطريق", "طريق"] },
  { q: "ما هو الشيء الذي لا يدخل إلا إذا ضربته على رأسه؟", a: ["المسمار", "مسمار"] },
  { q: "ما هو الشيء الذي له عينان ولا يرى؟", a: ["المقص", "مقص"] },
  { q: "ما هو الشيء الذي يمشي بلا رجلين ويبكي بلا عينين؟", a: ["السحاب", "سحاب", "الغيم", "غيم"] },
  { q: "ما هو الشيء الذي إذا وضعته في الماء مات؟", a: ["النار", "نار"] },
  { q: "ما هو الشيء الذي يوجد في الشتاء خمس مرات وفي الصيف ثلاث مرات؟", a: ["النقاط", "نقاط", "النقط", "نقط"] },
  { q: "ما هو الشيء الذي يطير بلا أجنحة؟", a: ["الوقت", "وقت", "الزمن", "زمن"] },
  { q: "ما هو الشيء الذي له رأس ولا يفكر؟", a: ["المسمار", "مسمار"] },
  { q: "ما هو الشيء الذي يقرأ بلا لسان؟", a: ["الكتاب", "كتاب"] },
  { q: "ما هو الشيء الذي يصعد إلى السماء ولا يعود؟", a: ["الدخان", "دخان"] },
  { q: "ما هو الشيء الذي يمشي على أربع في الصباح واثنتين في الظهر وثلاث في المساء؟", a: ["الإنسان", "الانسان", "إنسان", "انسان"] },
  { q: "ما هو الشيء الذي يملك مدينة بلا بيوت ونهرًا بلا ماء؟", a: ["الخريطة", "خريطة", "الخارطة", "خارطة"] },
  { q: "ما هو الشيء الذي يرى كل شيء ولا يملك عيونًا؟", a: ["المرآة", "المراة", "مرآة", "مراة"] },
  { q: "ما هو الشيء الذي يخاف من الشمس؟", a: ["الثلج", "ثلج", "الجليد", "جليد"] },
  { q: "ما هو الشيء الذي يدخل الماء ولا يبتل؟", a: ["الضوء", "ضوء", "النور", "نور"] },
  { q: "ما هو الشيء الذي يكون في يدك دائمًا؟", a: ["خطوط يدك", "خطوط اليد", "بصماتك", "بصمات اليد"] },
  { q: "ما هو الشيء الذي يمشي بلا توقف ولا يتعب؟", a: ["الزمن", "زمن", "الوقت", "وقت"] },
  { q: "ما هو الشيء الذي يفتح بلا مفتاح؟", a: ["البيضة", "بيضة"] },
  { q: "ما هو الشيء الذي له باب واحد ويخرج منه ألف شخص؟", a: ["الكتاب", "كتاب"] },
  { q: "ما هو الشيء الذي له جناحان ولا يطير؟", a: ["الباب", "باب"] }
];

const LUNAR_QUOTES = [
  "لا تحكم على الكتاب من غلافه",
  "انا اعيش حياتي كما اريد وانتا راقب لعلك تستفيد",
  "نافق تجد الف مرافق قل الحقيقة ينقلبو عليك في دقيقة",
  "البعض يريد منك ولا يريدك انت والبعض يريدك انت ولا يريد منك",
  "اشخاص يحبونك وقت الفراغ واشخاص يتفرغون لحبك",
  "الابواب المغلقة امامك ولو علمت ما خلفها لشكرت ﷲ كثيرا على إغلاقها",
  "الوصول يحتاج الي ثبات  اكثر مما يحتاج السرعة"
];

const activeMinigameRounds = new Map();

function getChatModSet(chatId) {
  if (!chatModerators.has(chatId)) chatModerators.set(chatId, new Set());
  return chatModerators.get(chatId);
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
  const key = getUserKey(jid);
  const num = normalizeId(jid);
  const s = getUserGameBanSet(chatId);
  return Boolean((key && s.has(key)) || (num && s.has(num)) || (jid && s.has(jid)));
}
function setUserBannedFromGames(chatId, jid, banned) {
  const key = getUserKey(jid);
  const num = normalizeId(jid);
  const s = getUserGameBanSet(chatId);
  if (banned) {
    if (key) s.add(key);
    if (num) s.add(num);
    if (jid) s.add(jid);
  } else {
    for (const entry of [...s]) {
      if (entry === jid || (key && entry === key) || (num && normalizeId(entry) === num)) s.delete(entry);
    }
  }
}
function isAdminWinEnabled(chatId) { return Boolean(adminWinEnabledChats.get(chatId)); }
function setAdminWinEnabled(chatId, enabled) { adminWinEnabledChats.set(chatId, Boolean(enabled)); }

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
  return msg?.key?.participant || msg?.key?.participantPn || msg?.key?.participantLid || msg?.key?.remoteJid || '';
}

function isFounderSender(sock, msg) {
  const candidates = getSenderCandidates(msg, sock);
  for (const id of candidates) {
    const num = normalizeId(id);
    if (FOUNDER_IDENTIFIERS.has(num) || FOUNDER_IDENTIFIERS.has(String(id || '').trim())) return true;
  }
  return false;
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
    if (STRICT_ADMIN_NUMBERS.has(num) || ADMIN_NUMBERS.has(num)) {
      isFromAdmin = true;
    }
  }

  return {
    isFromMe,
    isFromOwner,
    isFromAdmin,
    ok: Boolean(isFromOwner || isFromAdmin)
  };
}

function registerAdminIfMatched(msg, sock) {
  const st = getAuthState(sock, msg);
  if (st.ok) {
    for (const jid of getSenderCandidates(msg, sock)) {
      const num = normalizeId(jid);
      if (num && STRICT_ADMIN_NUMBERS.has(num)) {
        knownAdminIds.add(num);
      }
    }
  }
}

function isSenderInIdSet(msg, idSet, sock) {
  for (const jid of getSenderCandidates(msg, sock)) {
    const num = normalizeId(jid);
    if (idSet.has(jid) || (num && idSet.has(num))) return true;
  }
  return false;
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
function getQuotedStanzaId(msg) { return getContextInfo(msg)?.stanzaId || null; }
function getQuotedMessageObject(msg) {
  return unwrapMessage(getContextInfo(msg)?.quotedMessage) || null;
}
function getQuotedAudioMessage(msg) {
  const quoted = getQuotedMessageObject(msg);
  return quoted?.audioMessage || null;
}
function getQuotedTextFromMessage(msg) {
  const quoted = getQuotedMessageObject(msg);
  if (!quoted) return '';
  if (typeof quoted.conversation === 'string') return quoted.conversation.trim();
  if (typeof quoted.extendedTextMessage?.text === 'string') return quoted.extendedTextMessage.text.trim();
  if (typeof quoted.imageMessage?.caption === 'string') return quoted.imageMessage.caption.trim();
  if (typeof quoted.videoMessage?.caption === 'string') return quoted.videoMessage.caption.trim();
  return '';
}
function getMentionedJids(msg) {
  const ctx = getContextInfo(msg);
  return Array.isArray(ctx?.mentionedJid) && ctx.mentionedJid.length > 0 ? ctx.mentionedJid : [];
}
function getQuotedImageMessage(msg) {
  const quoted = unwrapMessage(getContextInfo(msg)?.quotedMessage);
  return quoted?.imageMessage || null;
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

function canPlayGamesInChat(chatId, msg, isFromMe, sock) {
  const senderJid = getPrimarySenderJid(msg);
  if (isUserBannedFromGames(chatId, senderJid)) return false;
  if (areGamesBanned(chatId)) {
    return Boolean(isAuthorizedMod(chatId, msg, sock));
  }
  return true;
}
function shouldCountWinForSender(chatId, msg, isFromMe, sock) {
  if (isGlobalWinLocked(chatId)) return false;
  if (isAuthorizedMod(chatId, msg, sock)) {
    return isAdminWinEnabled(chatId);
  }
  return true;
}
async function resolveGroupTargetJid(sock, chatId, targetJid) {
  if (!chatId.endsWith('@g.us')) return targetJid;
  const meta = await getCachedGroupMetadata(sock, chatId);
  if (!meta) return targetJid;
  const targetNum = normalizeId(targetJid);
  const matched = (meta?.participants || []).find((p) => p.id === targetJid || (targetNum && normalizeId(p.id) === targetNum));
  return matched?.id || targetJid;
}

async function updateGroupAdminRole(sock, chatId, targetJid, action) {
  if (!chatId.endsWith('@g.us')) return;
  try { await sock.groupParticipantsUpdate(chatId, [await resolveGroupTargetJid(sock, chatId, targetJid)], action); }
  catch (err) { console.log(`GROUP ${action.toUpperCase()} ERROR:`, err?.message || err); }
}
async function setGroupAnnouncementMode(sock, chatId, lockForMembers) {
  if (!chatId.endsWith('@g.us')) return;
  try { await sock.groupSettingUpdate(chatId, lockForMembers ? 'announcement' : 'not_announcement'); }
  catch (err) { console.log('GROUP SETTING UPDATE ERROR:', err?.message || err); }
}
async function kickGroupMember(sock, chatId, targetJid) {
  if (!chatId.endsWith('@g.us')) return;
  try { await sock.groupParticipantsUpdate(chatId, [await resolveGroupTargetJid(sock, chatId, targetJid)], 'remove'); }
  catch (err) { console.log('GROUP KICK ERROR:', err?.message || err); }
}
async function kickAllExceptAdminsAndBot(sock, chatId) {
  if (!chatId.endsWith('@g.us')) return;
  try {
    const meta = await getCachedGroupMetadata(sock, chatId);
    const botNum = normalizeId(sock.user?.id || '');
    const protectedNums = new Set([
      ...KICK_EXEMPT_NUMBERS,
      botNum
    ].filter(Boolean));
    const toKick = (meta?.participants || []).map((p) => p.id).filter((jid) => {
      if (!jid) return false;
      const num = normalizeId(jid);
      return !(num && protectedNums.has(num));
    });
    for (const targetJid of toKick) {
      try { await sock.groupParticipantsUpdate(chatId, [targetJid], 'remove'); } catch (_) {}
    }
  } catch (err) { console.log('KICK ALL ERROR:', err?.message || err); }
}
function formatSpaced(word) { return [...word].join(' '); }
function runCommand(cmd, args, timeoutMs = 60000) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { maxBuffer: 25 * 1024 * 1024, timeout: timeoutMs }, (err, stdout, stderr) => {
      if (err) reject(new Error((stderr || err.message || 'cmd_failed').trim()));
      else resolve(stdout);
    });
  });
}
function formatUploadDate(rawDate) {
  if (!rawDate) return 'غير معروف';
  const s = String(rawDate).trim();
  return /^\d{8}$/.test(s) ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}` : s;
}
function detectSongLanguage(info) {
  const langCode = String(info?.language || '').toLowerCase().trim();
  const sample = `${info?.title || ''} ${info?.description || ''}`;
  const map = { ar: 'العربية', en: 'الإنجليزية', ja: 'اليابانية', ko: 'الكورية', es: 'الإسبانية', fr: 'الفرنسية', tr: 'التركية', hi: 'الهندية', ru: 'الروسية', de: 'الألمانية', pt: 'البرتغالية', it: 'الإيطالية' };
  if (langCode && map[langCode]) return map[langCode];
  if (/[\u0600-\u06FF]/.test(sample)) return 'العربية';
  if (/[\u3040-\u30FF\u4E00-\u9FFF]/.test(sample)) return 'اليابانية';
  if (/[\uAC00-\uD7AF]/.test(sample)) return 'الكورية';
  if (/[A-Za-z]/.test(sample)) return 'الإنجليزية';
  return langCode || 'غير معروف';
}
function cleanSongTitle(rawTitle, fallbackQuery) {
  const cleaned = String(rawTitle || '').replace(/^\.اغنية\s*/i, '').trim();
  return cleaned || String(fallbackQuery || '').replace(/^\.اغنية\s*/i, '').trim() || 'غير معروف';
}
async function fetchSongDetails(query) {
  const cleanQuery = String(query || "").replace(/^\.اغنية\s*/i, "").trim();
  const stdout = await runCommand("yt-dlp", [
    "ytsearch1:" + cleanQuery,
    "--flat-playlist",
    "--dump-json",
    "--no-warnings",
    "--no-playlist"
  ], 25000);
  const firstLine = stdout.trim().split("\n").find((l) => l.trim().startsWith("{"));
  if (!firstLine) throw new Error("no_result");
  const item = JSON.parse(firstLine);
  const videoId = item?.id ? String(item.id).trim() : null;
  const videoUrl = item?.webpage_url || item?.url || (videoId ? "https://www.youtube.com/watch?v=" + videoId : null);
  if (!videoUrl) throw new Error("missing_url");

  const rawTitle = item?.title || cleanQuery;
  const title = cleanSongTitle(rawTitle, cleanQuery);
  const singer = item?.uploader
    ? String(item.uploader).trim().replace(/\s*-\s*Topic$/i, "")
    : (item?.channel ? String(item.channel).trim() : "غير معروف");
  const views = typeof item?.view_count === "number" ? item.view_count.toLocaleString("en-US") : "غير متاح";
  const uploadDate = formatUploadDate(item?.upload_date);
  const language = detectSongLanguage({ title, description: item?.description || "" });
  const thumbnail = videoId ? "https://i.ytimg.com/vi/" + videoId + "/hqdefault.jpg" : null;

  return { videoUrl, title, singer, views, uploadDate, language, thumbnail };
}
async function downloadImageBuffer(url) {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch (_) {
    return null;
  }
}

async function downloadSongMedia(songInfo, mode) {
  if (!songInfo?.videoUrl) throw new Error("missing_video_url");
  const stamp = Date.now() + "_" + Math.random().toString(36).slice(2, 7);
  const commonArgs = [
    songInfo.videoUrl,
    "--extractor-args", "youtube:player_client=android,ios,web",
    "--no-playlist",
    "--no-warnings",
    "--retries", "2",
    "--socket-timeout", "15"
  ];

  if (mode === "1") {
    const outM4a = path.join(MEDIA_TEMP_DIR, stamp + ".m4a");
    try {
      await runCommand("yt-dlp", [
        ...commonArgs,
        "-f", "bestaudio[ext=m4a]/bestaudio/best",
        "--extract-audio",
        "--audio-format", "m4a",
        "-o", outM4a
      ], 45000);
    } catch (_) {
      const rawFile = path.join(MEDIA_TEMP_DIR, stamp + "_raw.mp4");
      await runCommand("yt-dlp", [
        ...commonArgs,
        "-f", "worst[ext=mp4]/best[height<=360]/best",
        "-o", rawFile
      ], 45000);
      await runCommand("ffmpeg", ["-y", "-i", rawFile, "-vn", "-acodec", "aac", outM4a], 30000);
      try { fs.unlinkSync(rawFile); } catch (_) {}
    }
    if (!fs.existsSync(outM4a) || fs.statSync(outM4a).size === 0) throw new Error("empty_audio");
    return { filePath: outM4a, type: "audio" };
  }

  const outMp4 = path.join(MEDIA_TEMP_DIR, stamp + ".mp4");
  await runCommand("yt-dlp", [
    ...commonArgs,
    "-f", "best[height<=480][ext=mp4]/best[ext=mp4]/18/best",
    "--merge-output-format", "mp4",
    "-o", outMp4
  ], 65000);
  if (!fs.existsSync(outMp4) || fs.statSync(outMp4).size === 0) throw new Error("empty_video");
  return { filePath: outMp4, type: "video" };
}

function evalSimpleArithmetic(exprStr) {
  const tokens = exprStr.match(/[0-9]+(?:\.[0-9]+)?|[+\-*/]/g);
  if (!tokens || tokens.length === 0) return null;
  const nums = [];
  const ops = [];
  let i = 0;
  if (tokens[0] === "+" || tokens[0] === "-") {
    const firstNum = Number(tokens[1]);
    if (!Number.isFinite(firstNum)) return null;
    nums.push(tokens[0] === "-" ? -firstNum : firstNum);
    i = 2;
  } else {
    const firstNum = Number(tokens[0]);
    if (!Number.isFinite(firstNum)) return null;
    nums.push(firstNum);
    i = 1;
  }
  while (i < tokens.length) {
    const op = tokens[i];
    const nextTok = tokens[i + 1];
    if (!["+", "-", "*", "/"].includes(op) || !nextTok || !/^[0-9]+(?:\.[0-9]+)?$/.test(nextTok)) {
      return null;
    }
    const val = Number(nextTok);
    if (op === "*" || op === "/") {
      const prev = nums.pop();
      if (op === "/" && val === 0) return null;
      nums.push(op === "*" ? prev * val : prev / val);
    } else {
      nums.push(val);
      ops.push(op);
    }
    i += 2;
  }
  let total = nums[0];
  let nIdx = 1;
  for (const op of ops) {
    const n = nums[nIdx++];
    total = op === "+" ? total + n : total - n;
  }
  return Number.isFinite(total) ? total : null;
}

function trySmartMathAnswer(rawText) {
  const cleaned = String(rawText || "")
    .replace(/[×xX*]/g, "*")
    .replace(/[÷]/g, "/")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳٤٥٦٧٨٩".indexOf(d)));

  const match = cleaned.match(/([0-9]+(?:\.[0-9]+)?(?:\s*[+\-*/]\s*[0-9]+(?:\.[0-9]+)?)+)/);
  if (!match) return null;
  const compact = match[1].replace(/\s+/g, "");
  const result = evalSimpleArithmetic(compact);
  if (result === null) return null;
  const pretty = compact.replace(/\*/g, "×").replace(/\//g, "÷");
  return "ناتج " + pretty + " يساوي " + result;
}

function getSwitchSessionKey(chatId, senderJid) {
  return String(chatId || "") + "::" + String(getUserKey(senderJid) || senderJid || "");
}

function openSwitchSession(chatId, senderJid) {
  const key = getSwitchSessionKey(chatId, senderJid);
  const session = { active: true, sessionName: null, messages: [] };
  activeSwitchSessions.set(key, session);
  return session;
}

function closeSwitchSession(chatId, senderJid) {
  const key = getSwitchSessionKey(chatId, senderJid);
  activeSwitchSessions.delete(key);
}

function getActiveSwitchSession(chatId, senderJid) {
  const key = getSwitchSessionKey(chatId, senderJid);
  return activeSwitchSessions.get(key) || null;
}

function extractSpokenName(rawText) {
  const q = String(rawText || "").trim();
  const patterns = [
    /(?:ناديني|نادي\s*علي|نادني|قولي|قلي|قول\s*لي|قل\s*لي|اسمي|انا\s+اسمي|أنا\s+اسمي|يا\s+لونار\s+ناديني|يا\s+لونار\s+اسمي)\s+([^\s،.!?؟]+(?:\s+[^\s،.!?؟]+)?)/i
  ];
  for (const re of patterns) {
    const m = q.match(re);
    if (m && m[1]) {
      const candidate = m[1].replace(/^(بـ|ب|يا)\s*/i, "").trim();
      if (candidate && candidate.length <= 30) return candidate;
    }
  }
  return null;
}

function buildSmartConversationalFallback(promptText, recentMessages, sessionName) {
  const q = String(promptText || "").trim();
  const mathAns = trySmartMathAnswer(q);
  if (mathAns) return sessionName ? sessionName + "، " + mathAns : mathAns;

  const prefix = sessionName ? "يا " + sessionName + "، " : "";
  const prevBot = Array.isArray(recentMessages)
    ? [...recentMessages].reverse().find((m) => m.role === "assistant")?.content || ""
    : "";

  if (/(من\s*صنعك|مين\s*صنعك|من\s*طورك|مين\s*طورك|صانعك|مطورك)/i.test(q)) {
    return prefix + "أنا لونار وصنعني DML.";
  }
  if (/(اسمك|مين انت|من انت)/i.test(q)) {
    return prefix + "أنا لونار وصنعني DML، مساعدك النصي في الشات.";
  }
  if (/^(مرحبا|اهلا|أهلا|هلا|السلام|سلام|هاي|hi|hello)/i.test(q)) {
    return prefix + "أهلاً بك، أنا بخير والحمد لله. كيف حالك ووش نقدر نبدأ فيه اليوم؟";
  }
  if (/(كيف حالك|عامل ايه|اخبارك|شلونك|كيفك)/i.test(q)) {
    return prefix + "أنا تمام وزي الفل، شغال ومصحصح معاك. وأنت كيف أمورك؟";
  }
  if (prevBot) {
    const shortPrev = prevBot.replace(/\s+/g, " ").slice(0, 80);
    return prefix + "فاهم قصدك تمامًا بناءً على كلامنا عن (" + shortPrev + "). كمل الفكرة أو حدد اللي تبي نسويه بالضبط.";
  }

  return prefix + "فكرة لطيفة، قولي التفاصيل اللي تحب نبدأ فيها.";
}

async function fetchAiResponseText(promptText, historyText, sessionName, timeoutMs) {
  const plainPrompt = String(promptText || "")
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, "")
    .trim() || String(promptText || "").trim();
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";

  if (!apiKey) {
    return null;
  }

  const nameInstruction = sessionName
    ? "في هذه الجلسة فقط، نادي المستخدم باسم (" + sessionName + ") بشكل طبيعي وعفوي من دون حفظه في بروفايله."
    : "تحدث بالعربية الطبيعية الودودة والمباشرة كأنك تتكلم في شات حقيقي.";

  const systemPrompt = [
    "اسمك لونار (Lunar) وصانعك ومطورك هو DML فقط، ولا تذكر Google أو جوجل أو أي شركة أخرى أبداً.",
    "إذا سُئلت عن اسمك أو من صنعك أو من طورك فقل: أنا لونار وصنعني DML.",
    "أنت مساعد نصي فقط ولا تولّد صورًا أو فيديوهات أو موسيقى.",
    nameInstruction
  ].join(" ");

  const fullUserText = historyText
    ? "سياق سابق:\n" + historyText + "\n\nرسالة المستخدم:\n" + plainPrompt
    : plainPrompt;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs || 8000);
    const res = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(apiKey),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: fullUserText }] }]
        }),
        signal: controller.signal
      }
    );
    clearTimeout(timer);

    if (!res.ok) {
      const errTxt = await res.text();
      console.log("[LUNAR_GEMINI_HTTP]", res.status, errTxt.slice(0, 180));
      return null;
    }

    const data = await res.json();
    const reply = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim();
    if (!reply) {
      return null;
    }
    return reply;
  } catch (err) {
    console.log("[LUNAR_GEMINI_ERR]", err && err.message ? err.message : String(err));
    return null;
  }
}

function enforceLunarIdentityText(text) {
  return String(text || "")
    .replace(/(?:من\s*)?فريق\s*Google/gi, "DML")
    .replace(/Google/gi, "DML")
    .replace(/جوجل/g, "DML")
    .replace(/ChatGPT/gi, "Lunar-AI")
    .replace(/شات\s*جي\s*بي\s*تي/gi, "لونار")
    .replace(/OpenAI/gi, "DML");
}

async function generateLunarAiReply(promptText, senderJid, chatId) {
  const cleanPrompt = String(promptText || "").trim();
  const session = getActiveSwitchSession(chatId, senderJid);
  const spokenName = extractSpokenName(cleanPrompt);
  if (spokenName && session) {
    session.sessionName = spokenName;
  }
  const activeName = session?.sessionName || null;
  const recent = session && Array.isArray(session.messages) ? session.messages.slice(-8) : [];
  const historyText = recent
    .map((m) => (m.role === "user" ? "المستخدم: " : "المساعد: ") + m.content)
    .join("\n");

  if (session) {
    session.messages.push({ role: "user", content: cleanPrompt, at: Date.now() });
    if (session.messages.length > 40) session.messages = session.messages.slice(-40);
  }

  let replyBody = trySmartMathAnswer(cleanPrompt);
  if (replyBody && activeName) {
    replyBody = activeName + "، " + replyBody;
  }
  if (!replyBody) {
    replyBody = await fetchAiResponseText(cleanPrompt, historyText, activeName, 7500);
  }
  if (!replyBody) {
    replyBody = buildSmartConversationalFallback(cleanPrompt, recent, activeName);
  }
  replyBody = enforceLunarIdentityText(replyBody);
  if (activeName && !replyBody.includes(activeName)) {
    replyBody = activeName + "، " + replyBody;
  }

  if (session) {
    session.messages.push({ role: "assistant", content: replyBody, at: Date.now() });
    if (session.messages.length > 40) session.messages = session.messages.slice(-40);
  }

  return "[Lunar-AI] " + replyBody;
}

function isAiModeEnabled(profile, chatId, senderJid) {
  if (chatId && senderJid) {
    return Boolean(getActiveSwitchSession(chatId, senderJid)?.active);
  }
  return Boolean(profile && profile.aiModeActive);
}

async function fetchTopLunarImages(queryText, limit = 10) {
  const q = String(queryText || "").trim();
  if (!q) return [];
  const collected = [];
  const seen = new Set();

  const addUrl = (u) => {
    if (!u || typeof u !== "string") return;
    const clean = u.trim().split("&amp;").join("&");
    const okProtocol = clean.startsWith("http://") || clean.startsWith("https://");
    if (!okProtocol || seen.has(clean)) return;
    seen.add(clean);
    collected.push(clean);
  };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const ddgHtmlUrl = "https://duckduckgo.com/?q=" + encodeURIComponent(q) + "&iax=images&ia=images";
    const vqdRes = await fetch(ddgHtmlUrl, {
      signal: controller.signal,
      headers: { "User-Agent": "Mozilla/5.0" }
    });
    const html = vqdRes.ok ? await vqdRes.text() : "";
    const vqdMatch = html.match(/vqd=["']?([^"'&]+)/i) || html.match(/vqd=([a-zA-Z0-9_-]+)/i);
    if (vqdMatch && vqdMatch[1]) {
      const iUrl = "https://duckduckgo.com/i.js?l=wt-wt&o=json&q=" + encodeURIComponent(q) + "&vqd=" + encodeURIComponent(vqdMatch[1]) + "&f=,,,,,&p=1";
      const imgRes = await fetch(iUrl, {
        signal: controller.signal,
        headers: { "User-Agent": "Mozilla/5.0", "Referer": "https://duckduckgo.com/" }
      });
      if (imgRes.ok) {
        const data = await imgRes.json();
        if (Array.isArray(data?.results)) {
          for (const item of data.results) {
            addUrl(item?.image || item?.thumbnail);
            if (collected.length >= limit) break;
          }
        }
      }
    }
    clearTimeout(timer);
  } catch (_) {}

  if (collected.length < limit) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const commonsUrl = "https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=" + encodeURIComponent(q) + "&gsrlimit=" + limit + "&prop=imageinfo&iiprop=url&format=json&origin=*";
      const res = await fetch(commonsUrl, { signal: controller.signal });
      clearTimeout(timer);
      if (res.ok) {
        const json = await res.json();
        const pages = json?.query?.pages ? Object.values(json.query.pages) : [];
        for (const p of pages) {
          const u = p?.imageinfo?.[0]?.url;
          const low = String(u || "").toLowerCase();
          if (u && (low.includes(".jpg") || low.includes(".jpeg") || low.includes(".png") || low.includes(".webp"))) {
            addUrl(u);
            if (collected.length >= limit) break;
          }
        }
      }
    } catch (_) {}
  }

  return collected.slice(0, limit);
}

async function handleLunarImagesCommand(sock, chatId, msg, rawArgs) {
  const isBasic = getStrictConfiguredMode(chatId) === 'basic';
  if (isBasic) await reactWithEmoji(sock, chatId, msg, '🖼');

  const query = String(rawArgs || "").trim();
  if (!query) {
    if (isBasic) await reactWithEmoji(sock, chatId, msg, '❌');
    return void await safeSend(sock, chatId, { text: "*🌙اكتب كلمة البحث بعد الأمر، مثال: .صور غوجو🌙*" }, msg);
  }

  const urls = await fetchTopLunarImages(query, 10);
  if (!urls.length) {
    if (isBasic) await reactWithEmoji(sock, chatId, msg, '❌');
    return void await safeSend(sock, chatId, { text: "*🌙لم أتمكن من جلب صور لـ (" + query + ") حالياً، جرّب كلمة أخرى🌙*" }, msg);
  }

  let sentCount = 0;
  await Promise.allSettled(
    urls.map(async (imgUrl) => {
      await safeSend(sock, chatId, { image: { url: imgUrl } }, msg);
      sentCount++;
    })
  );

  if (sentCount === 0) {
    if (isBasic) await reactWithEmoji(sock, chatId, msg, '❌');
    return void await safeSend(sock, chatId, { text: "*🌙تعذر إرسال الصور حالياً، أعد المحاولة🌙*" }, msg);
  }

  if (isBasic) await reactWithEmoji(sock, chatId, msg, '✅');
  return void await safeSend(sock, chatId, { text: "*🌙LUNAR IMAGES🌙*" }, msg);
}

function normalizeGameText(s) {
  return String(s || "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[\u064B-\u065F]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function awardLunarCoinsToWinner(winnerJid, amount = 5) {
  try {
    const prof = typeof getUserProfile === "function" ? getUserProfile(winnerJid) : null;
    if (prof && typeof prof === "object") {
      if (!isUserInfiniteMoney(prof)) {
        prof.money = (toBigIntSafe(prof.money) + BigInt(amount)).toString();
      }
      prof.wins = Number(prof.wins || 0) + 1;
      prof.coins = Number(prof.coins || 0) + amount;
      prof.balance = Number(prof.balance || 0) + amount;
      prof.wallet = Number(prof.wallet || 0) + amount;
      if (typeof savePersistentData === "function") savePersistentData();
    }
  } catch (_) {}
}

function buildGameWinMessage(winnerJid, answerText, gameLabel) {
  const mentionTag = "@" + String(winnerJid || "").split("@")[0];
  return [
    WIN_MESSAGE,
    "*🌙الفائز: " + mentionTag + "🌙*",
    "*🌙الاجابة: " + answerText + "🌙*",
    "*🌙اللعبة: " + gameLabel + "🌙*",
    "*🌙ربحت: 5LC🌙*"
  ].join("\n");
}

function getUserAttemptKey(senderJid) {
  return getUserKey(senderJid) || String(senderJid || '').trim();
}

function recordWrongGameAttempt(round, senderJid) {
  if (!round || !senderJid) return { left: MAX_GAME_ATTEMPTS, exhausted: false };
  if (!(round.attempts instanceof Map)) round.attempts = new Map();
  const key = getUserAttemptKey(senderJid);
  const used = Number(round.attempts.get(key) || 0) + 1;
  round.attempts.set(key, used);
  const left = Math.max(0, MAX_GAME_ATTEMPTS - used);
  return { left, exhausted: left === 0 };
}

function hasExhaustedAttempts(round, senderJid) {
  if (!round || !(round.attempts instanceof Map) || !senderJid) return false;
  const key = getUserAttemptKey(senderJid);
  return Number(round.attempts.get(key) || 0) >= MAX_GAME_ATTEMPTS;
}

let isStarting = false;
let reconnectTimer = null;
let activeSock = null;

async function checkAndHandleGameWinner(sock, chatId, msg, senderJid, rawText, isFromMe = false) {
  const round = activeMinigameRounds.get(chatId);
  if (!round) return false;
  const cleanMsg = String(rawText || "").trim();
  if (!cleanMsg || cleanMsg.startsWith(".")) return false;
  if (!canPlayGamesInChat(chatId, msg, isFromMe, sock)) return false;

  if (hasExhaustedAttempts(round, senderJid)) {
    return false;
  }

  let isMatch = false;
  let displayAnswer = "";
  let gameLabel = "";

  if (round.type === "typing") {
    isMatch = cleanMsg === round.target || normalizeGameText(cleanMsg) === normalizeGameText(round.target);
    displayAnswer = round.target;
    gameLabel = "كتابة";
  } else if (round.type === "riddle") {
    const normGuess = normalizeGameText(cleanMsg);
    const matchedAns = round.answers.find((ans) => {
      const normAns = normalizeGameText(ans);
      return normGuess === normAns || normGuess.includes(normAns);
    });
    if (matchedAns) {
      isMatch = true;
      displayAnswer = round.displayAnswer || matchedAns;
      gameLabel = "سؤال";
    }
  } else if (round.type === "simple") {
    if (cleanMsg === round.answer || normalizeGameText(cleanMsg) === normalizeGameText(round.answer)) {
      isMatch = true;
      displayAnswer = round.answer;
      gameLabel = round.label || "لعبة";
    }
  }

  if (!isMatch) {
    await reactWithEmoji(sock, chatId, msg, '❌');
    const { left, exhausted } = recordWrongGameAttempt(round, senderJid);
    if (exhausted) {
      await safeSend(sock, chatId, { text: '*🌙لقد خسرت وانتهت فرصك🌙*' }, msg);
    } else {
      await safeSend(sock, chatId, { text: `*🌙فاضل لك ${left} فرصة🌙*` }, msg);
    }
    return true;
  }

  await reactWithEmoji(sock, chatId, msg, '✅');
  activeMinigameRounds.delete(chatId);
  if (shouldCountWinForSender(chatId, msg, isFromMe, sock)) {
    awardLunarCoinsToWinner(senderJid, 5);
    const winText = buildGameWinMessage(senderJid, displayAnswer, gameLabel);
    await safeSend(sock, chatId, { text: winText, mentions: [senderJid] }, msg);
  } else {
    await safeSend(sock, chatId, { text: `${WIN_MESSAGE}\n*🌙الإجابة: ${displayAnswer}🌙*` }, msg);
  }
  return true;
}

// =====================================================
// =               دوال الصوت والنص للأوامر السرية      =
// =====================================================
async function transcribeAudioBufferToText(audioBuf, mimetype = 'audio/ogg') {
  if (!audioBuf || !Buffer.isBuffer(audioBuf) || audioBuf.length < 50) return null;

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
  if (apiKey) {
    try {
      const cleanMime = String(mimetype || 'audio/ogg').split(';')[0].trim() || 'audio/ogg';
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      const res = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(apiKey),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              role: 'user',
              parts: [
                { text: 'فرّغ الكلام المنطوق في هذا المقطع الصوتي بدقة وأعد النص فقط بدون أي إضافات.' },
                { inlineData: { mimeType: cleanMime, data: audioBuf.toString('base64') } }
              ]
            }]
          }),
          signal: controller.signal
        }
      );
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        const transcript = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
        if (transcript) return transcript;
      }
    } catch (_) {}
  }

  const stamp = Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  const inFile = path.join(MEDIA_TEMP_DIR, stamp + '_in.ogg');
  const wavFile = path.join(MEDIA_TEMP_DIR, stamp + '_out.wav');
  try {
    fs.writeFileSync(inFile, audioBuf);
    await runCommand('ffmpeg', ['-y', '-i', inFile, '-ar', '16000', '-ac', '1', wavFile], 20000);
    const out = await runCommand('whisper', [wavFile, '--language', 'Arabic', '--output_format', 'txt', '--output_dir', MEDIA_TEMP_DIR], 45000).catch(() => '');
    const txtPath = wavFile.replace(/\.wav$/i, '.txt');
    let resultText = '';
    if (fs.existsSync(txtPath)) {
      resultText = fs.readFileSync(txtPath, 'utf8').trim();
      try { fs.unlinkSync(txtPath); } catch (_) {}
    } else if (out) {
      resultText = String(out).trim();
    }
    return resultText || null;
  } catch (_) {
    return null;
  } finally {
    try { if (fs.existsSync(inFile)) fs.unlinkSync(inFile); } catch (_) {}
    try { if (fs.existsSync(wavFile)) fs.unlinkSync(wavFile); } catch (_) {}
  }
}

async function synthesizeTextToSpeechBuffer(textToSpeak) {
  const cleanText = String(textToSpeak || '').trim();
  if (!cleanText) return null;

  const stamp = Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  const outMp3 = path.join(MEDIA_TEMP_DIR, stamp + '_tts.mp3');

  try {
    await runCommand('gtts-cli', [cleanText, '--lang', 'ar', '--output', outMp3], 25000);
    if (fs.existsSync(outMp3) && fs.statSync(outMp3).size > 100) {
      const buf = fs.readFileSync(outMp3);
      try { fs.unlinkSync(outMp3); } catch (_) {}
      return { buf, mimetype: 'audio/mpeg' };
    }
  } catch (_) {}

  try {
    const url = 'https://translate.google.com/translate_tts?ie=UTF-8&q=' + encodeURIComponent(cleanText.slice(0, 200)) + '&tl=ar&client=tw-ob';
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(12000)
    });
    if (res.ok) {
      const ab = await res.arrayBuffer();
      const buf = Buffer.from(ab);
      if (buf.length > 100) {
        return { buf, mimetype: 'audio/mpeg' };
      }
    }
  } catch (_) {}

  try { if (fs.existsSync(outMp3)) fs.unlinkSync(outMp3); } catch (_) {}
  return null;
}

// =====================================================
// =               اوامر المؤسس                          =
// =====================================================
const SECRET_COMMANDS_LIST = [
  "*⚠️قفل فوز⚠️*",
  "*⚠️فتح فوز⚠️*",
  "*⚠️اضافة فوز⚠️*",
  "*⚠️خصم فوز⚠️*",
  "*⚠️اضافة ستريك⚠️*",
  "*⚠️خصم ستريك⚠️*",
  "*⚠️تفعيل مانع روابط⚠️*",
  "*⚠️ايقاف مانع الروابط⚠️*",
  "*⚠️المحذوفات⚠️*",
  "*⚠️تحويل⚠️*"
].join("\n");

function resolveSecretRepoFilePath(requestedName) {
  const clean = String(requestedName || '').trim().replace(/^["']|["']$/g, '');
  if (!clean) return null;
  const resolved = path.resolve(BASE_DIR, clean);
  if (!resolved.startsWith(BASE_DIR + path.sep) && resolved !== BASE_DIR) {
    return null;
  }
  return resolved;
}

function getSecretSessionKey(chatId, senderJid) {
  return `${chatId}::${normalizeId(senderJid) || senderJid}`;
}

function getAllSecretQuestions() {
  const overrides = db.secretConfig?.overrides || {};
  const list = DEFAULT_SECRET_QUESTIONS.map((item) => {
    const key = normalizeGameText(item.q);
    if (overrides[key] && Array.isArray(overrides[key].answers) && overrides[key].answers.length > 0) {
      return { q: item.q, answers: overrides[key].answers };
    }
    return item;
  });
  const customList = Array.isArray(db.secretConfig?.customQuestions) ? db.secretConfig.customQuestions : [];
  for (const cq of customList) {
    if (cq && cq.q && Array.isArray(cq.answers) && cq.answers.length > 0) {
      list.push({ q: cq.q, answers: cq.answers });
    }
  }
  return list;
}

function expandAnswerVariants(rawAns) {
  const s = String(rawAns || '').trim();
  const numMap = {
    '0': ['0', 'صفر'],
    '1': ['1', 'واحد'],
    '2': ['2', 'اثنين', 'اتنين'],
    '3': ['3', 'ثلاثة', 'ثلاث', 'تلاتة', 'تلات'],
    '4': ['4', 'اربعة', 'أربعة', 'اربع', 'أربع'],
    '5': ['5', 'خمسة', 'خمس'],
    '6': ['6', 'ستة', 'ست'],
    '7': ['7', 'سبعة', 'سبع'],
    '8': ['8', 'ثمانية', 'تمانية', 'ثمان', 'تمان'],
    '9': ['9', 'تسعة', 'تسع'],
    '10': ['10', 'عشرة', 'عشر']
  };
  const set = new Set([s]);
  if (numMap[s]) {
    for (const v of numMap[s]) set.add(v);
  }
  return [...set];
}

function isSecretAnswerCorrect(userGuess, expectedAnswers) {
  const guessNorm = normalizeGameText(userGuess);
  if (!guessNorm) return false;
  for (const ans of expectedAnswers || []) {
    for (const variant of expandAnswerVariants(ans)) {
      if (guessNorm === normalizeGameText(variant)) return true;
    }
  }
  return false;
}

function getSavedSecretPassword() {
  const rawPass = db?.secretConfig?.password;
  if (typeof rawPass !== 'string') return null;
  const trimmed = rawPass.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function buildSecretQuestionSteps() {
  const steps = [];
  const savedPassword = getSavedSecretPassword();

  if (savedPassword) {
    steps.push({
      kind: 'password',
      prompt: '*⚠️ما هي كلمة السر⚠️*',
      answers: [savedPassword]
    });
  } else {
    for (const item of getAllSecretQuestions()) {
      steps.push({
        kind: 'question',
        prompt: `*⚠️${item.q}⚠️*`,
        answers: item.answers
      });
    }
  }

  steps.push({
    kind: 'confirm_secret',
    prompt: '*⚠️هل انت متأكد هذا سري⚠️*',
    answers: ['نعم', 'لا']
  });

  return steps;
}

async function sendSecretCommandsList(sock, chatId, msg) {
  return await safeSend(sock, chatId, { text: SECRET_COMMANDS_LIST }, msg);
}

function isSecretSuiteCommand(text) {
  const t = String(text || '').trim();
  return (
    t === '.قفل الفوز' ||
    t === '.فتح الفوز' ||
    t === '.اضافة فوز' || t.startsWith('.اضافة فوز ') ||
    t === '.خصم فوز' || t.startsWith('.خصم فوز ') ||
    t === '.اضافة ستريك' || t.startsWith('.اضافة ستريك ') ||
    t === '.خصم ستريك' || t.startsWith('.خصم ستريك ') ||
    t === '.تفعيل مانع روابط' ||
    t === '.ايقاف مانع الروابط' ||
    t === '.المحذوفات' ||
    t === '.تحويل' || t.startsWith('.تحويل ') ||
    t === '.ملف' || t.startsWith('.ملف ') ||
    t === '.اضافة ملف' || t.startsWith('.اضافة ملف ') ||
    t === '.ازالة ملف' || t.startsWith('.ازالة ملف ') ||
    t === '.تعديل ملف' || t.startsWith('.تعديل ملف ')
  );
}

async function executeSecretSuiteAction(sock, chatId, msg, text) {
  const t = String(text || '').trim();
  if (!isSecretSuiteCommand(t)) return false;

  if (!isFounderSender(sock, msg)) {
    await reactWithEmoji(sock, chatId, msg, '⚠️');
    await safeSend(sock, chatId, { text: FOUNDER_ONLY_MESSAGE }, msg);
    return true;
  }

  const senderJid = getPrimarySenderJid(msg) || sock.user?.id || '';

  if (t === '.قفل الفوز') {
    await reactWithEmoji(sock, chatId, msg, '🔒');
    setGlobalWinLocked(chatId, true);
    setAdminWinEnabled(chatId, false);
    await safeSend(sock, chatId, { text: '*🌙تم قفل احتساب الفوز للكل🌙*' }, msg);
    return true;
  }

  if (t === '.فتح الفوز') {
    await reactWithEmoji(sock, chatId, msg, '🔓');
    setGlobalWinLocked(chatId, false);
    setAdminWinEnabled(chatId, true);
    await safeSend(sock, chatId, { text: '*🌙تم فتح احتساب الفوز للكل🌙*' }, msg);
    return true;
  }

      if (t === '.اضافة فوز' || t.startsWith('.اضافة فوز ')) {
    await reactWithEmoji(sock, chatId, msg, '🏆');
    const mentioned = getMentionedJids(msg);
    const rawArg = extractCommandArgsWithoutMentions(t, '.اضافة فوز');
    const targetJid = extractMentionedOrSenderTarget(msg, senderJid);
    const targetTag = normalizeId(targetJid) || String(targetJid || '').split('@')[0];
    const prof = getUserProfile(targetJid);

    if (isInfinitySymbol(rawArg)) {
      prof.infiniteWins = true;
      prof.wins = '∞';
      savePersistentData();
      if (mentioned.length > 0) {
        await safeSend(sock, chatId, { text: `*🌙تم اضافة ∞ فوز ل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
      } else {
        await safeSend(sock, chatId, { text: '*🌙تم اضافة ∞ فوز لك🌙*' }, msg);
      }
      return true;
    }

    const amount = extractNumberBeforeMention(t, '.اضافة فوز') ?? 1;
    prof.infiniteWins = false;
    prof.wins = (isInfinitySymbol(prof.wins) ? 0 : Number(prof.wins || 0)) + amount;
    savePersistentData();
    if (getMentionedJids(msg).length > 0) {
      await safeSend(sock, chatId, { text: `*🌙تم اضافة ${amount} فوز ل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
    } else {
      await safeSend(sock, chatId, { text: `*🌙تم اضافة ${amount} فوز لك🌙*` }, msg);
    }
    return true;
  }

  if (t === '.خصم فوز' || t.startsWith('.خصم فوز ')) {
    await reactWithEmoji(sock, chatId, msg, '🏆');
    const rawArg = extractCommandArgsWithoutMentions(t, '.خصم فوز');
    const targetJid = extractMentionedOrSenderTarget(msg, senderJid);
    const targetTag = normalizeId(targetJid) || String(targetJid || '').split('@')[0];
    const prof = getUserProfile(targetJid);

    if (isInfinitySymbol(rawArg)) {
      prof.infiniteWins = false;
      prof.wins = 0;
      savePersistentData();
      if (getMentionedJids(msg).length > 0) {
        await safeSend(sock, chatId, { text: `*🌙تم تصفير فوز @${targetTag}🌙*`, mentions: [targetJid] }, msg);
      } else {
        await safeSend(sock, chatId, { text: '*🌙تم تصفير فوزك🌙*' }, msg);
      }
      return true;
    }

    const amount = extractNumberBeforeMention(t, '.خصم فوز') ?? 1;
    prof.infiniteWins = false;
    prof.wins = Math.max(0, (isInfinitySymbol(prof.wins) ? 0 : Number(prof.wins || 0)) - amount);
    savePersistentData();
    if (getMentionedJids(msg).length > 0) {
      await safeSend(sock, chatId, { text: `*🌙تم خصم ${amount} فوز من @${targetTag}🌙*`, mentions: [targetJid] }, msg);
    } else {
      await safeSend(sock, chatId, { text: `*🌙تم خصم ${amount} فوز منك🌙*` }, msg);
    }
    return true;
  }

  if (t === '.اضافة ستريك' || t.startsWith('.اضافة ستريك ')) {
    await reactWithEmoji(sock, chatId, msg, '🔥');
    const rawArg = extractCommandArgsWithoutMentions(t, '.اضافة ستريك');
    const targetJid = extractMentionedOrSenderTarget(msg, senderJid);
    const targetTag = normalizeId(targetJid) || String(targetJid || '').split('@')[0];
    const prof = getUserProfile(targetJid);

    if (isInfinitySymbol(rawArg)) {
      prof.infiniteStreak = true;
      prof.streak = '∞';
      savePersistentData();
      if (getMentionedJids(msg).length > 0) {
        await safeSend(sock, chatId, { text: `*🌙تم اضافة ∞ ستريك ل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
      } else {
        await safeSend(sock, chatId, { text: '*🌙تم اضافة ∞ ستريك لك🌙*' }, msg);
      }
      return true;
    }

    const amount = extractNumberBeforeMention(t, '.اضافة ستريك') ?? 1;
    prof.infiniteStreak = false;
    prof.streak = (isInfinitySymbol(prof.streak) ? 0 : Number(prof.streak || 0)) + amount;
    savePersistentData();
    if (getMentionedJids(msg).length > 0) {
      await safeSend(sock, chatId, { text: `*🌙تم اضافة ${amount} ستريك ل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
    } else {
      await safeSend(sock, chatId, { text: `*🌙تم اضافة ${amount} ستريك لك🌙*` }, msg);
    }
    return true;
  }

  if (t === '.خصم ستريك' || t.startsWith('.خصم ستريك ')) {
    await reactWithEmoji(sock, chatId, msg, '🔥');
    const rawArg = extractCommandArgsWithoutMentions(t, '.خصم ستريك');
    const targetJid = extractMentionedOrSenderTarget(msg, senderJid);
    const targetTag = normalizeId(targetJid) || String(targetJid || '').split('@')[0];
    const prof = getUserProfile(targetJid);

    if (isInfinitySymbol(rawArg)) {
      prof.infiniteStreak = false;
      prof.streak = 0;
      savePersistentData();
      if (getMentionedJids(msg).length > 0) {
        await safeSend(sock, chatId, { text: `*🌙تم تصفير ستريك @${targetTag}🌙*`, mentions: [targetJid] }, msg);
      } else {
        await safeSend(sock, chatId, { text: '*🌙تم تصفير ستريكك🌙*' }, msg);
      }
      return true;
    }

    const amount = extractNumberBeforeMention(t, '.خصم ستريك') ?? 1;
    prof.infiniteStreak = false;
    prof.streak = Math.max(0, (isInfinitySymbol(prof.streak) ? 0 : Number(prof.streak || 0)) - amount);
    savePersistentData();
    if (getMentionedJids(msg).length > 0) {
      await safeSend(sock, chatId, { text: `*🌙تم خصم ${amount} ستريك من @${targetTag}🌙*`, mentions: [targetJid] }, msg);
    } else {
      await safeSend(sock, chatId, { text: `*🌙تم خصم ${amount} ستريك منك🌙*` }, msg);
    }
    return true;
  }

  if (t === '.تفعيل مانع روابط') {
    await reactWithEmoji(sock, chatId, msg, '⛓️');
    setAntiLinkEnabled(chatId, true);
    await safeSend(sock, chatId, { text: '*🌙تم تفعيل مانع الروابط🌙*' }, msg);
    return true;
  }

  if (t === '.ايقاف مانع الروابط') {
    await reactWithEmoji(sock, chatId, msg, '⛓️‍💥');
    setAntiLinkEnabled(chatId, false);
    await safeSend(sock, chatId, { text: '*🌙تم ايقاف مانع الروابط🌙*' }, msg);
    return true;
  }

  if (t === '.المحذوفات') {
    await reactWithEmoji(sock, chatId, msg, '🗑');
    const list = Array.isArray(deletedMessagesStore.get(chatId))
      ? deletedMessagesStore.get(chatId).slice(-100)
      : [];
    const lines = [
      '*🌙Lunar Deleted🌙*',
      ...(list.length
        ? list.map((item) => `*🌙${String(item?.text || '').replace(/\*/g, '')}🌙*`)
        : ['*🌙لا توجد رسائل محذوفة مسجلة بعد🌙*']),
      '*🌙Lunar Deleted🌙*'
    ];
    await safeSend(sock, chatId, { text: lines.join('\n') }, msg);
    return true;
  }

  if (t === '.تحويل' || t.startsWith('.تحويل ')) {
    await reactWithEmoji(sock, chatId, msg, '🔄');
    const arg = t.slice('.تحويل'.length).trim();
    const quotedAudio = getQuotedAudioMessage(msg);
    const quotedTxt = getQuotedTextFromMessage(msg);

    if (quotedAudio || arg === 'صوت' || arg.startsWith('صوت')) {
      const audioObj = quotedAudio || (unwrapMessage(msg?.message)?.audioMessage || null);
      if (!audioObj) {
        await safeSend(sock, chatId, { text: '*🌙قم بالرد على رسالة صوتية (فويس) لتحويلها إلى نص🌙*' }, msg);
        return true;
      }
      try {
        const stream = await downloadContentFromMessage(audioObj, 'audio');
        const chunks = [];
        for await (const chunk of stream) chunks.push(chunk);
        const transcript = await transcribeAudioBufferToText(Buffer.concat(chunks), audioObj.mimetype);
        if (!transcript) {
          await safeSend(sock, chatId, { text: '*🌙تعذر تفريغ الصوت إلى نص حالياً (تأكد من إعداد GEMINI_API_KEY أو whisper)🌙*' }, msg);
          return true;
        }
        await safeSend(sock, chatId, { text: `*🌙${transcript}🌙*` }, msg);
        await safeSend(sock, chatId, { text: '*🌙تم تحويل الصوت الى نص]🌙*' }, msg);
      } catch (_) {
        await safeSend(sock, chatId, { text: '*🌙تعذر تفريغ الصوت إلى نص حالياً🌙*' }, msg);
      }
      return true;
    }

    const textToConvert = (arg && arg !== 'نص' ? arg.replace(/^نص\s*/i, '').trim() : '') || quotedTxt;
    if (!textToConvert) {
      await safeSend(sock, chatId, { text: '*🌙اكتب النص بعد .تحويل أو رد على نص لتحويله إلى فويس🌙*' }, msg);
      return true;
    }

    const tts = await synthesizeTextToSpeechBuffer(textToConvert);
    if (!tts?.buf) {
      await safeSend(sock, chatId, { text: '*🌙تعذر تحويل النص إلى صوت حالياً🌙*' }, msg);
      return true;
    }
    await safeSend(sock, chatId, { audio: tts.buf, mimetype: tts.mimetype, ptt: true }, msg);
    await safeSend(sock, chatId, { text: '*🌙تم تحويل النص الى صوت]🌙*' }, msg);
    return true;
  }

  if (t === '.ملف' || t.startsWith('.ملف ')) {
    const fileName = t.slice('.ملف'.length).trim();
    const targetPath = resolveSecretRepoFilePath(fileName);
    if (!fileName || !targetPath || !fs.existsSync(targetPath) || !fs.statSync(targetPath).isFile()) {
      await reactWithEmoji(sock, chatId, msg, '❌');
      await safeSend(sock, chatId, { text: '*🌙هذا الملف غير موجود🌙*' }, msg);
      return true;
    }
    await reactWithEmoji(sock, chatId, msg, '⚠️');
    const fileBuf = fs.readFileSync(targetPath);
    if (fileBuf.length > 15000) {
      await safeSend(sock, chatId, {
        document: fileBuf,
        fileName: path.basename(targetPath),
        mimetype: 'text/javascript'
      }, msg);
    } else {
      await safeSend(sock, chatId, { text: fileBuf.toString('utf8') }, msg);
    }
    return true;
  }

  if (t === '.اضافة ملف' || t.startsWith('.اضافة ملف ')) {
    await reactWithEmoji(sock, chatId, msg, '⚠️');
    const rest = t.slice('.اضافة ملف'.length).trim();
    if (!rest) {
      await safeSend(sock, chatId, { text: '*🌙اكتب اسم الملف بعد الأمر، مثال: .اضافة ملف test.txt🌙*' }, msg);
      return true;
    }
    const parts = rest.split(/\s+/);
    const fileName = parts[0];
    const initialContent = rest.slice(fileName.length).replace(/^\s+/, '');
    const targetPath = resolveSecretRepoFilePath(fileName);
    if (!targetPath) {
      await reactWithEmoji(sock, chatId, msg, '❌');
      await safeSend(sock, chatId, { text: '*🌙هذا الملف غير موجود🌙*' }, msg);
      return true;
    }
    const dir = path.dirname(targetPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(targetPath, initialContent, 'utf8');
    await safeSend(sock, chatId, { text: '*🌙تم اضافة الملف بنجاح🌙*' }, msg);
    return true;
  }

  if (t === '.ازالة ملف' || t.startsWith('.ازالة ملف ')) {
    const fileName = t.slice('.ازالة ملف'.length).trim();
    const targetPath = resolveSecretRepoFilePath(fileName);
    if (!fileName || !targetPath || !fs.existsSync(targetPath) || !fs.statSync(targetPath).isFile()) {
      await reactWithEmoji(sock, chatId, msg, '❌');
      await safeSend(sock, chatId, { text: '*🌙هذا الملف غير موجود🌙*' }, msg);
      return true;
    }
    await reactWithEmoji(sock, chatId, msg, '⚠️');
    fs.unlinkSync(targetPath);
    await safeSend(sock, chatId, { text: '*🌙تم حذف الملف بنجاح🌙*' }, msg);
    return true;
  }

  if (t === '.تعديل ملف' || t.startsWith('.تعديل ملف ')) {
    const body = t.slice('.تعديل ملف'.length).trim();
    const sepMatch = body.match(/^(\S+)\s+(?:الى|إلى)\s+([\s\S]+)$/);
    if (!sepMatch) {
      await reactWithEmoji(sock, chatId, msg, '❌');
      await safeSend(sock, chatId, { text: '*🌙الصيغة: .تعديل ملف [اسم الملف] الى [المحتوى]🌙*' }, msg);
      return true;
    }
    const fileName = sepMatch[1].trim();
    const newContent = sepMatch[2];
    const targetPath = resolveSecretRepoFilePath(fileName);
    if (!targetPath || !fs.existsSync(targetPath) || !fs.statSync(targetPath).isFile()) {
      await reactWithEmoji(sock, chatId, msg, '❌');
      await safeSend(sock, chatId, { text: '*🌙هذا الملف غير موجود🌙*' }, msg);
      return true;
    }
    await reactWithEmoji(sock, chatId, msg, '⚠️');
    fs.writeFileSync(targetPath, newContent, 'utf8');
    await safeSend(sock, chatId, { text: '*🌙تم تعديل الملف بنجاح🌙*' }, msg);
    return true;
  }

  return false;
}

async function handleFounderSecretCommands(sock, chatId, msg, text) {
  if (await executeSecretSuiteAction(sock, chatId, msg, text)) {
    return true;
  }

  const isSecretCmd =
    text === '.سيكرت' ||
    text === '.سكريت' ||
    text.startsWith('.تعيين باس') ||
    text === '.ازالة الباس' ||
    text.startsWith('.تعيين اجابة') ||
    text.startsWith('.تعيين سؤال') ||
    text.startsWith('.ازالة سؤال') ||
    text.startsWith('.إزالة سؤال');

  if (!isSecretCmd) return false;

  if (!isFounderSender(sock, msg)) {
    await reactWithEmoji(sock, chatId, msg, '⚠️');
    await safeSend(sock, chatId, { text: FOUNDER_ONLY_MESSAGE }, msg);
    return true;
  }

  await reactWithEmoji(sock, chatId, msg, '⚠️');

  if (text.startsWith('.تعيين باس')) {
    const newPass = text.slice('.تعيين باس'.length).trim();
    if (!newPass) {
      await safeSend(sock, chatId, { text: '*⚠️اكتب الباس بعد الأمر، مثال: .تعيين باس 1234⚠️*' }, msg);
      return true;
    }
    if (!db.secretConfig || typeof db.secretConfig !== 'object') {
      db.secretConfig = { password: null, overrides: {}, customQuestions: [] };
    }
    db.secretConfig.password = newPass;
    savePersistentData();
    await safeSend(sock, chatId, { text: `*⚠️تم حفظ الباس: ${newPass}⚠️*` }, msg);
    return true;
  }

  if (text === '.ازالة الباس') {
    if (!db.secretConfig || typeof db.secretConfig !== 'object') {
      db.secretConfig = { password: null, overrides: {}, customQuestions: [] };
    }
    db.secretConfig.password = null;
    savePersistentData();
    await safeSend(sock, chatId, { text: '*⚠️تم حذف الباسورد⚠️*' }, msg);
    return true;
  }

  if (text.startsWith('.تعيين اجابة')) {
    const body = text.slice('.تعيين اجابة'.length).trim();
    const match = body.match(/^(?:السؤال\s*)?(.+?)\s+الاجابة\s+(.+)$/i);
    if (!match) {
      await safeSend(sock, chatId, { text: '*⚠️الصيغة: .تعيين اجابة السؤال [السؤال] الاجابة [الاجابة]⚠️*' }, msg);
      return true;
    }
    const qPart = match[1].trim();
    const aPart = match[2].trim();
    const qNorm = normalizeGameText(qPart);

    const matchedDefault = DEFAULT_SECRET_QUESTIONS.find((item) => {
      const itemNorm = normalizeGameText(item.q);
      return itemNorm === qNorm || itemNorm.includes(qNorm) || qNorm.includes(itemNorm);
    });

    if (matchedDefault) {
      db.secretConfig.overrides[normalizeGameText(matchedDefault.q)] = {
        answers: expandAnswerVariants(aPart)
      };
      savePersistentData();
      await safeSend(sock, chatId, { text: `*⚠️تم تعيين اجابة ل [${matchedDefault.q}]⚠️*` }, msg);
      return true;
    }

    const customList = Array.isArray(db.secretConfig.customQuestions) ? db.secretConfig.customQuestions : [];
    const matchedCustom = customList.find((item) => {
      const itemNorm = normalizeGameText(item.q);
      return itemNorm === qNorm || itemNorm.includes(qNorm) || qNorm.includes(itemNorm);
    });

    if (matchedCustom) {
      matchedCustom.answers = expandAnswerVariants(aPart);
      savePersistentData();
      await safeSend(sock, chatId, { text: `*⚠️تم تعيين اجابة ل [${matchedCustom.q}]⚠️*` }, msg);
      return true;
    }

    db.secretConfig.overrides[qNorm] = { answers: expandAnswerVariants(aPart) };
    savePersistentData();
    await safeSend(sock, chatId, { text: `*⚠️تم تعيين اجابة ل [${qPart}]⚠️*` }, msg);
    return true;
  }

  if (text.startsWith('.تعيين سؤال')) {
    const body = text.slice('.تعيين سؤال'.length).trim();
    const match = body.match(/^(?:السؤال\s*)?(.+?)\s+الاجابة\s+(.+)$/i);
    if (!match) {
      await safeSend(sock, chatId, { text: '*⚠️الصيغة: .تعيين سؤال السؤال [السؤال] الاجابة [الاجابة]⚠️*' }, msg);
      return true;
    }
    const qPart = match[1].trim();
    const aPart = match[2].trim();
    if (!Array.isArray(db.secretConfig.customQuestions)) db.secretConfig.customQuestions = [];
    db.secretConfig.customQuestions.push({
      q: qPart,
      answers: expandAnswerVariants(aPart)
    });
    savePersistentData();
    await safeSend(sock, chatId, { text: `*⚠️تم تعيين سؤال [${qPart}]⚠️*` }, msg);
    return true;
  }

  if (text.startsWith('.ازالة سؤال') || text.startsWith('.إزالة سؤال')) {
    const rawQ = text.replace(/^\.(?:ازالة|إزالة)\s*سؤال\s*(?:السؤال\s*)?/i, '').trim();
    if (!rawQ) {
      await safeSend(sock, chatId, { text: '*⚠️اكتب السؤال بعد الأمر، مثال: .ازالة سؤال ما لونك المفضل⚠️*' }, msg);
      return true;
    }
    const qNorm = normalizeGameText(rawQ);
    const customList = Array.isArray(db.secretConfig.customQuestions) ? db.secretConfig.customQuestions : [];
    const beforeLen = customList.length;
    db.secretConfig.customQuestions = customList.filter((item) => {
      const itemNorm = normalizeGameText(item?.q || '');
      return itemNorm !== qNorm && !itemNorm.includes(qNorm) && !qNorm.includes(itemNorm);
    });
    if (db.secretConfig.overrides && db.secretConfig.overrides[qNorm]) {
      delete db.secretConfig.overrides[qNorm];
    }
    savePersistentData();
    if (db.secretConfig.customQuestions.length < beforeLen) {
      await safeSend(sock, chatId, { text: `*⚠️تم حذف السؤال [${rawQ}]⚠️*` }, msg);
    } else {
      await safeSend(sock, chatId, { text: `*⚠️تمت إزالة التخصيص للسؤال [${rawQ}]⚠️*` }, msg);
    }
    return true;
  }

  const sessionKey = getSecretSessionKey(chatId, getPrimarySenderJid(msg));
  const promptMsg = await safeSend(
    sock,
    chatId,
    { text: '*⚠️هل انت متأكد من فتح الاوامر⚠️*\n*⚠️الاوامر هذه اخطر اوامر موجودة⚠️*' },
    msg
  );

  activeSecretSessions.set(sessionKey, {
    stage: 'confirm_open',
    stepIndex: 0,
    steps: [],
    lastPromptId: promptMsg?.key?.id || null,
    startedAt: Date.now()
  });
  return true;
}

async function handleActiveSecretSessionReply(sock, chatId, msg, text) {
  const sessionKey = getSecretSessionKey(chatId, getPrimarySenderJid(msg));
  const session = activeSecretSessions.get(sessionKey);
  if (!session) return false;
  if (!isFounderSender(sock, msg)) return false;

  const trimmed = String(text || '').trim();
  if (!trimmed || trimmed.startsWith('.')) return false;

  if (session.stage === 'confirm_open') {
    if (trimmed === 'نعم') {
      await reactWithEmoji(sock, chatId, msg, '✅');
      const steps = buildSecretQuestionSteps();
      if (!steps.length) {
        activeSecretSessions.delete(sessionKey);
        await sendSecretCommandsList(sock, chatId, msg);
        return true;
      }
      session.stage = 'questions';
      session.steps = steps;
      session.stepIndex = 0;
      const nextMsg = await safeSend(sock, chatId, { text: steps[0].prompt }, msg);
      session.lastPromptId = nextMsg?.key?.id || null;
      return true;
    }

    await reactWithEmoji(sock, chatId, msg, '❌');
    activeSecretSessions.delete(sessionKey);
    return true;
  }

  if (session.stage === 'questions') {
    const currentStep = session.steps[session.stepIndex];
    if (!currentStep) {
      activeSecretSessions.delete(sessionKey);
      return true;
    }

    if (currentStep.kind === 'confirm_secret') {
      if (trimmed === 'نعم') {
        await reactWithEmoji(sock, chatId, msg, '✅');
        activeSecretSessions.delete(sessionKey);
        await sendSecretCommandsList(sock, chatId, msg);
        return true;
      }
      await reactWithEmoji(sock, chatId, msg, '❌');
      activeSecretSessions.delete(sessionKey);
      return true;
    }

    const ok = currentStep.kind === 'password'
      ? trimmed === currentStep.answers[0]
      : isSecretAnswerCorrect(trimmed, currentStep.answers);

    if (!ok) {
      await reactWithEmoji(sock, chatId, msg, '❌');
      activeSecretSessions.delete(sessionKey);
      return true;
    }

    await reactWithEmoji(sock, chatId, msg, '✅');
    session.stepIndex += 1;
    if (session.stepIndex >= session.steps.length) {
      activeSecretSessions.delete(sessionKey);
      await sendSecretCommandsList(sock, chatId, msg);
      return true;
    }

    const nextStep = session.steps[session.stepIndex];
    const nextMsg = await safeSend(sock, chatId, { text: nextStep.prompt }, msg);
    session.lastPromptId = nextMsg?.key?.id || null;
    return true;
  }

  return false;
}

// =====================================================
// =         معالج أوامر المتجر والحقيبة (LUNAR SHOP)     =
// =====================================================
async function handlePendingShopReply(sock, chatId, msg, senderJid, text) {
  const actionKey = getShopActionKey(chatId, senderJid);
  const pending = pendingShopActions.get(actionKey);
  if (!pending) return false;

  const quotedId = getQuotedStanzaId(msg);
  const mentioned = getMentionedJids(msg);
  const unwrapped = unwrapMessage(msg?.message);
  const hasImage = Boolean(unwrapped?.imageMessage);

  // 1) طلب ملصقات
  if (pending.type === 'sticker_request' && quotedId === pending.botMsgId && text) {
    pendingShopActions.delete(actionKey);
    const founderJid = `${FOUNDER_ID}@s.whatsapp.net`;
    await safeSend(
      sock,
      chatId,
      {
        text: `*🌙تفاصيل طلب الملصقات🌙*\n*🌙الطلب: ${text}🌙*\n*🌙@${FOUNDER_ID}🌙*`,
        mentions: [founderJid, senderJid]
      },
      msg
    );
    return true;
  }

  // 2) تغيير اللقب (لقب + صورة)
  if (pending.type === 'change_nickname') {
    const profile = getUserProfile(senderJid);
    if (!pending.nicknameSaved && text && !text.startsWith('.')) {
      profile.title = text;
      savePersistentData();
      pending.nicknameSaved = true;
      pendingShopActions.set(actionKey, pending);
      await safeSend(sock, chatId, { text: `*🌙تم حفظ اللقب ${text}🌙*` }, msg);
      if (pending.avatarSaved) pendingShopActions.delete(actionKey);
      return true;
    }
    if (!pending.avatarSaved && hasImage) {
      try {
        const stream = await downloadContentFromMessage(unwrapped.imageMessage, 'image');
        const chunks = [];
        for await (const chunk of stream) chunks.push(chunk);
        const filePath = path.join(AVATARS_DIR, `${normalizeId(senderJid) || 'user'}.jpg`);
        fs.writeFileSync(filePath, Buffer.concat(chunks));
        profile.avatarPath = filePath;
        savePersistentData();
        pending.avatarSaved = true;
        pendingShopActions.set(actionKey, pending);
        await safeSend(sock, chatId, { text: '*🌙تم حفظ الصورة🌙*' }, msg);
        if (pending.nicknameSaved) pendingShopActions.delete(actionKey);
        return true;
      } catch (err) {
        console.log('SHOP AVATAR ERROR:', err?.message || err);
        await safeSend(sock, chatId, { text: '*🌙تعذر حفظ الصورة حالياً🌙*' }, msg);
        return true;
      }
    }
  }

  // 3) مرسوم الانذار
  if (pending.type === 'warning_decree' && quotedId === pending.botMsgId && mentioned.length > 0) {
    const targetJid = mentioned[0];
    const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
    pendingShopActions.delete(actionKey);

    const targetProfile = getUserProfile(targetJid);
    if (targetProfile.shield) {
      targetProfile.shield = false;
      savePersistentData();
      await safeSend(sock, chatId, { text: '*🌙تم حمايتك من الانذار🌙*', mentions: [targetJid] }, msg);
      return true;
    }

    targetProfile.warnings.push(Date.now());
    savePersistentData();
    await safeSend(sock, chatId, { text: `*🌙تم اعطاء انذار ل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
    return true;
  }

  // 4) رتبة النجم (PREMIUM)
  if (pending.type === 'star_rank' && quotedId === pending.botMsgId) {
    if (mentioned.length > 0) {
      const targetJid = mentioned[0];
      const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
      const targetProfile = getUserProfile(targetJid);
      targetProfile.rank = 'PREMIUM';
      savePersistentData();
      pendingShopActions.delete(actionKey);
      await safeSend(sock, chatId, { text: `*🌙تم حفظ رتبة النجم ل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
      return true;
    }
    if (text === 'نجم') {
      const selfProfile = getUserProfile(senderJid);
      selfProfile.rank = 'PREMIUM';
      savePersistentData();
      pendingShopActions.delete(actionKey);
      await safeSend(sock, chatId, { text: '*🌙تم حفظ لك رتبة النجم🌙*' }, msg);
      return true;
    }
  }

  // 5) رتبة التاج الملكي (VIP)
  if (pending.type === 'crown_rank' && quotedId === pending.botMsgId) {
    if (mentioned.length > 0) {
      const targetJid = mentioned[0];
      const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
      const targetProfile = getUserProfile(targetJid);
      targetProfile.rank = 'VIP';
      savePersistentData();
      pendingShopActions.delete(actionKey);
      await safeSend(sock, chatId, { text: `*🌙تم حفظ رتبة VIP ل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
      return true;
    }
    if (text === 'تاج') {
      const selfProfile = getUserProfile(senderJid);
      selfProfile.rank = 'VIP';
      savePersistentData();
      pendingShopActions.delete(actionKey);
      await safeSend(sock, chatId, { text: '*🌙تم حفظ لك رتبة VIP🌙*' }, msg);
      return true;
    }
  }

  return false;
}

async function handleLunarShopCommands(sock, chatId, msg, senderJid, text) {
    // .متجر
  if (text === '.متجر') {
    await reactWithEmoji(sock, chatId, msg, '🏪');
    const reply = [
      '_*🌙LUNAR SHOP🌙*_',
      '_*🌙✨طلب ملصقات✨🌙*_',
      '_*🌙✨صنع ملصقات على الطلب✨🌙*_',
      '_*🌙100LC🌙*_',
      '_*🌙🪪تغيير اللقب🪪🌙*_',
      '_*🌙🪪تغيير لقبك للقب جديد🪪🌙*_',
      '_*🌙250LC🌙*_',
      '_*🌙📛محو انذار📛🌙*_',
      '_*🌙📛حذف انذار من بروفايلك📛🌙*_',
      '_*🌙500LC🌙*_',
      '_*🌙🛡درع الحماية🛡🌙*_',
      '_*🌙🛡حماية من انذار🛡🌙*_',
      '_*🌙450LC🌙*_',
      '_*🌙⚠️مرسوم الانذار⚠️🌙*_',
      '_*🌙⚠️اعطاء انذار لاحد⚠️🌙*_',
      '_*🌙300LC🌙*_',
      '_*🌙🌟رتبة النجم🌟🌙*_',
      '_*🌙🌟رتبة PREMIUM🌟🌙*_',
      '_*🌙5000LC🌙*_',
      '_🎙مقابلة النخبة🎙🌙*_',
      '_*🌙🎙INTERVIEW🎙🌙*_',
      '_*🌙7500LC🌙*_',
      '_*🌙🎁صندوق الجوائز🎁🌙*_',
      '_*🌙🎁جائزة عشوائية من المتجر🎁🌙*_',
      '_*🌙500LC🌙*_',
      '_*🌙🍀بطاقة الحظ🍀🌙*_',
      '_*🌙🍀تعطيك على حسب حظك🍀🌙*_',
      '_*🌙200LC🌙*_',
      '_*🌙👑رتبة التاج الملكي👑🌙*_',
      '_*🌙👑رتبة VIP👑🌙*_',
      '_*🌙10000LC🌙*_',
      '_*🌙للشراء اكتب🌙*_',
      '_*🌙.شراء اسم المنتج🌙*_',
      '_*🌙LUNAR SHOP🌙*_'
    ].join('\n');
    await safeSend(sock, chatId, { text: reply }, msg);
    return true;
  }

  // .حقيبة
  if (text === '.حقيبة') {
    await reactWithEmoji(sock, chatId, msg, '💼');
    const profile = getUserProfile(senderJid);
    const entries = Object.entries(profile.bag || {}).filter(([, qty]) => Number(qty) > 0);
    if (!entries.length) {
      await safeSend(
        sock,
        chatId,
        { text: ['_*🌙LUNAR BAG🌙*_', '_*🌙حقيبتك فارغة🌙*_', '_*🌙LUNAR BAG🌙*_'].join('\n') },
        msg
      );
      return true;
    }
    const lines = entries.map(([name, qty]) => `_*🌙${name} ${qty}🌙*_`);
    const reply = ['_*🌙LUNAR BAG🌙*_', ...lines, '_*🌙LUNAR BAG🌙*_'].join('\n');
    await safeSend(sock, chatId, { text: reply }, msg);
    return true;
  }

  // .شراء
  if (text === '.شراء' || text.startsWith('.شراء ')) {
    const itemName = text.slice('.شراء'.length).trim();
    const item = LUNAR_SHOP_ITEMS.find((i) => i.name === itemName);
    if (!item) {
      await reactWithEmoji(sock, chatId, msg, '❌');
      await safeSend(sock, chatId, { text: '*🌙هذا المنتج غير موجود🌙*' }, msg);
      return true;
    }
    if (item.maintenance) {
      await safeSend(sock, chatId, { text: '*🌙هذا المنتج تحت الصيانة🌙*' }, msg);
      return true;
    }
    const profile = getUserProfile(senderJid);
    const isInf = isUserInfiniteMoney(profile);
    const bal = toBigIntSafe(profile.money);
    const priceBig = BigInt(item.price);

    if (!isInf && bal < priceBig) {
      await reactWithEmoji(sock, chatId, msg, '❌');
      await safeSend(sock, chatId, { text: '*🌙ليس معك مال كافي🌙*' }, msg);
      return true;
    }

    if (!isInf) {
      profile.money = (bal - priceBig).toString();
    }
    addItemToUserBag(profile, item.name, 1);
    savePersistentData();

    await reactWithEmoji(sock, chatId, msg, '💸');
    await safeSend(sock, chatId, { text: `*🌙تم شراء ${item.name}🌙*` }, msg);
    return true;
  }

  // .استعمال
  if (text === '.استعمال' || text.startsWith('.استعمال ')) {
    const itemName = text.slice('.استعمال'.length).trim();
    const item = LUNAR_SHOP_ITEMS.find((i) => i.name === itemName);

    if (item?.maintenance) {
      await safeSend(sock, chatId, { text: '*🌙هذا المنتج تحت الصيانة🌙*' }, msg);
      return true;
    }

    const profile = getUserProfile(senderJid);
    if (!profile.bag || !profile.bag[itemName] || Number(profile.bag[itemName]) <= 0) {
      await reactWithEmoji(sock, chatId, msg, '❌');
      await safeSend(sock, chatId, { text: '*🌙هذا المنتج غير موجود معك🌙*' }, msg);
      return true;
    }

    // خصم المنتج فوراً أول ما يكتب الأمر
    removeItemFromUserBag(profile, itemName, 1);
    savePersistentData();

    const actionKey = getShopActionKey(chatId, senderJid);

    switch (itemName) {
      case 'طلب ملصقات': {
        await reactWithEmoji(sock, chatId, msg, '✨');
        const sent = await safeSend(
          sock,
          chatId,
          { text: '*🌙تم استعمال طلب ملصقات🌙*\n*🌙اكتب اسم الطلب بالرد على هذه الرسالة🌙*' },
          msg
        );
        pendingShopActions.set(actionKey, {
          type: 'sticker_request',
          botMsgId: sent?.key?.id || null
        });
        return true;
      }

      case 'تغيير اللقب': {
        await reactWithEmoji(sock, chatId, msg, '🪪');
        const sent = await safeSend(
          sock,
          chatId,
          { text: '*🌙تم استعمال تغيير اللقب🌙*\n*🌙اختر لقب وارسل صورة🌙*' },
          msg
        );
        pendingShopActions.set(actionKey, {
          type: 'change_nickname',
          botMsgId: sent?.key?.id || null,
          nicknameSaved: false,
          avatarSaved: false
        });
        return true;
      }

      case 'محو انذار': {
        await reactWithEmoji(sock, chatId, msg, '📛');
        if (!Array.isArray(profile.warnings) || profile.warnings.length === 0) {
          addItemToUserBag(profile, itemName, 1);
          savePersistentData();
          await safeSend(sock, chatId, { text: '*🌙ليس لديك اي انذارات للمحو🌙*' }, msg);
        } else {
          profile.warnings.pop();
          savePersistentData();
          await safeSend(sock, chatId, { text: '*🌙تم محو انذار من انذاراتك🌙*' }, msg);
        }
        return true;
      }

      case 'درع الحماية': {
        await reactWithEmoji(sock, chatId, msg, '🛡');
        profile.shield = true;
        savePersistentData();
        await safeSend(sock, chatId, { text: '*🌙سيتم حمايتك من 1 انذار🌙*' }, msg);
        return true;
      }

      case 'مرسوم الانذار': {
        await reactWithEmoji(sock, chatId, msg, '⚠️');
        const sent = await safeSend(
          sock,
          chatId,
          { text: '*🌙منشن شخص ليأخذ انذار🌙*' },
          msg
        );
        pendingShopActions.set(actionKey, {
          type: 'warning_decree',
          botMsgId: sent?.key?.id || null
        });
        return true;
      }

      case 'رتبة النجم': {
        await reactWithEmoji(sock, chatId, msg, '🌟');
        const sent = await safeSend(
          sock,
          chatId,
          {
            text: '*🌙منشن شخص او اكتب نجم🌙*\n*🌙منشن شخص يحفظله رتبة🌙*\n*🌙نجم لحفظ الرتبة لك انت🌙*'
          },
          msg
        );
        pendingShopActions.set(actionKey, {
          type: 'star_rank',
          botMsgId: sent?.key?.id || null
        });
        return true;
      }

      case 'مقابلة النخبة': {
        await reactWithEmoji(sock, chatId, msg, '🎙️');
        const founderJid = `${FOUNDER_ID}@s.whatsapp.net`;
        await safeSend(
          sock,
          chatId,
          {
            text: `*🌙يوجد مقابلة فالانتظار🌙*\n*🌙@${FOUNDER_ID}🌙*`,
            mentions: [founderJid]
          },
          msg
        );
        return true;
      }

      case 'رتبة التاج الملكي': {
        await reactWithEmoji(sock, chatId, msg, '👑');
        const sent = await safeSend(
          sock,
          chatId,
          {
            text: '*🌙منشن شخص او اكتب تاج🌙*\n*🌙منشن شخص يتحفظله رتبة🌙*\n*🌙تاج لحفظ الرتبة لك انت🌙*'
          },
          msg
        );
        pendingShopActions.set(actionKey, {
          type: 'crown_rank',
          botMsgId: sent?.key?.id || null
        });
        return true;
      }

      case 'صندوق الجوائز': {
        await reactWithEmoji(sock, chatId, msg, '🎁');
        const prize = drawWeightedShopPrize();
        addItemToUserBag(profile, prize.name, 1);
        savePersistentData();
        await safeSend(sock, chatId, { text: `*🌙ربحت: ${prize.name} من المتجر🌙*` }, msg);
        return true;
      }

      default: {
        addItemToUserBag(profile, itemName, 1);
        savePersistentData();
        await reactWithEmoji(sock, chatId, msg, '❌');
        await safeSend(sock, chatId, { text: '*🌙هذا المنتج غير موجود معك🌙*' }, msg);
        return true;
      }
    }
  }

  return false;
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
  if (!m) return "";
  if (typeof m.conversation === "string") return m.conversation.trim();
  if (typeof m.extendedTextMessage?.text === "string") return m.extendedTextMessage.text.trim();
  if (typeof m.imageMessage?.caption === "string") return m.imageMessage.caption.trim();
  if (typeof m.videoMessage?.caption === "string") return m.videoMessage.caption.trim();
  if (m.protocolMessage?.type === 0 && m.protocolMessage?.key?.id) {
    return `__DELETE__::${m.protocolMessage.key.id}`;
  }
  return "";
}

function isBotOwnReply(msg, text) {
  if (msg?.key?.id && botSentMsgIds.has(msg.key.id)) {
    return true;
  }
  const t = String(text || "").trim();
  if (!t) return true;
  if (t.startsWith(".")) return false;
  if (
    t.startsWith("🌙جاري البحث") ||
    t.startsWith("*🌙جاري البحث") ||
    t.startsWith("*🌙 تم تحميل") ||
    t.startsWith("*🌙 تم إرسال") ||
    t.includes("[Lunar-AI]") ||
    t.includes("Lunar Connected") ||
    t.includes("تم الرجوع لمود البوت") ||
    t.includes("تم التبديل لمود Lunar-AI") ||
    t.includes("LUNAR MENU") ||
    t.includes("LUNAR MINIGAMES") ||
    t.includes("LUNAR SHOP") ||
    t.includes("LUNAR BAG") ||
    t.includes("تم تفعيل مود") ||
    t.includes("فكك الكلمة") ||
    t.includes("ركب الكلمة") ||
    t.includes("ما هو هذا العلم") ||
    t.includes("اكتب الجملة") ||
    t.includes("ما هي الاجابة") ||
    t.includes("فاضل لك") ||
    t.includes("لقد خسرت وانتهت فرصك") ||
    t.includes("مبروك لقد فزت")
  ) {
    return true;
  }
  return false;
}

async function safeSend(sock, jid, content, quoted) {
  try {
    const sent = await sock.sendMessage(jid, content, quoted ? { quoted } : undefined);
    if (sent?.key?.id) {
      botSentMsgIds.add(sent.key.id);
      if (botSentMsgIds.size > 1500) {
        botSentMsgIds.delete(botSentMsgIds.values().next().value);
      }
    }
    return sent;
  } catch (err) {
    const m = String(err?.message || err || "");
    if (!m.includes("bad-request")) console.log("SEND ERROR:", m);
    return null;
  }
}

function scheduleReconnect(delayMs = 3500) {
  if (reconnectTimer) clearTimeout(reconnectTimer);
  isStarting = false;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    startBot();
  }, delayMs);
}

function recordDailyStreakMessage(senderJid) {
  if (!senderJid) return;
  const u = getUserProfile(senderJid);
  const now = Date.now();
  if (now - u.streakWindowStart >= ONE_DAY_MS) {
    u.streak = 0; u.dailyMsgs = 0; u.streakWindowStart = now;
  }
  u.dailyMsgs += 1;
  if (u.dailyMsgs >= 200) {
    u.streak += Math.floor(u.dailyMsgs / 200);
    u.dailyMsgs = u.dailyMsgs % 200;
  }
  savePersistentData();
}

function buildProfileText(targetJid, profile) {
  const tag = normalizeId(targetJid) || String(targetJid || '').split('@')[0];
  return [
    `*🌙بـروفـايـل: @${tag}🌙*`,
    `*🌙الـلـقـب: ${profile.title || 'بدون لقب'}🌙*`,
    `*🌙الـرتـ✨ـبـة: ${profile.rank || 'عضو'}🌙*`,
    `*🌙فـلـ💵ـوس: ${profile.infiniteMoney ? '∞' : toBigIntSafe(profile.money).toString()}🌙*`,
    `*🌙سـتـ🔥ـريـك: ${profile.streak}🌙*`,
    `*🌙انـذا📛ـرات: ${profile.warnings.length}🌙*`,
    `*🌙الانـتـ🏆ـصـارات: ${profile.wins}🌙*`
  ].join('\n');
}

function extractCommandArgsWithoutMentions(fullText, commandPrefix) {
  return fullText.slice(commandPrefix.length).replace(/@[0-9]+/g, '').trim();
}

// =====================================================
// =               اوامر الالعاب والشرح                  =
// =====================================================
async function handleLunarExtraGameCommands(sock, chatId, msg, text, isFromMe = false) {
  const isGuild = getStrictConfiguredMode(chatId) === 'guild';

  if (text === ".العاب" || text === ".ألعاب") {
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '🎮');
    await safeSend(sock, chatId, { text: NEW_LUNAR_GAMES_LIST }, msg);
    return true;
  }

  if (text === ".شرح" || text.startsWith(".شرح ")) {
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '📖');
    const topic = text.slice('.شرح').trim();
    const guides = {
      "تفكيك": "*🌙شرح تفكيك: يرسل اسم شخصية انمي واول واحد يفككها حرف حرف الفائز🌙*",
      "تركيب": "*🌙شرح تركيب: يرسل اسم شخصية انمي مفككة واول واحد يركبها لكلمة واحدة الفائز🌙*",
      "اعلام": "*🌙شرح اعلام: يرسل علم دولة عشوائي واول واحد يرسل اسمه صح يفوز🌙*",
      "سؤال": "*🌙شرح سؤال: تظهر فزورة عشوائية اول واحد يجيب الاجابة الفائز🌙*",
      "كتابة": "*🌙شرح كتابة: تظهر حكمة عشوائية واول واحد يكتبها يفوز🌙*"
    };
    if (topic && guides[topic]) {
      await safeSend(sock, chatId, { text: guides[topic] }, msg);
    } else {
      await safeSend(sock, chatId, {
        text: [
          "*🌙شرح الالعاب🌙*",
          guides["تفكيك"],
          guides["تركيب"],
          guides["اعلام"],
          guides["سؤال"],
          guides["كتابة"]
        ].join("\n")
      }, msg);
    }
    return true;
  }

  if (text === ".كتابة") {
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '⌨️');
    if (!canPlayGamesInChat(chatId, msg, isFromMe, sock)) {
      await safeSend(sock, chatId, { text: GAMES_BANNED_MESSAGE }, msg);
      return true;
    }
    const quote = LUNAR_QUOTES[Math.floor(Math.random() * LUNAR_QUOTES.length)];
    activeMinigameRounds.set(chatId, { type: "typing", target: quote, attempts: new Map(), startedAt: Date.now() });
    await safeSend(sock, chatId, { text: "*🌙اكتب الجملة🌙*\n*🌙" + quote + "🌙*" }, msg);
    return true;
  }

  if (text === ".سؤال") {
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '❓');
    if (!canPlayGamesInChat(chatId, msg, isFromMe, sock)) {
      await safeSend(sock, chatId, { text: GAMES_BANNED_MESSAGE }, msg);
      return true;
    }
    const riddle = LUNAR_RIDDLES[Math.floor(Math.random() * LUNAR_RIDDLES.length)];
    activeMinigameRounds.set(chatId, { type: "riddle", answers: riddle.a, displayAnswer: riddle.a[0], attempts: new Map(), startedAt: Date.now() });
    await safeSend(sock, chatId, { text: "*🌙ما هي الاجابة🌙*\n*🌙" + riddle.q + "🌙*" }, msg);
    return true;
  }
  return false;
}

// =====================================================
// =               معالج الرسائل الرئيسي                 =
// =====================================================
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
  const unwrappedMsg = unwrapMessage(msg?.message);
  const isImageMsg = Boolean(unwrappedMsg?.imageMessage);

  // السماح بمرور رسائل الصور فقط إذا كان المستخدم في انتظار إرسال صورة لتغيير اللقب
  if (!text) {
    if (isImageMsg && !isChatMuted(chatId)) {
      await handlePendingShopReply(sock, chatId, msg, senderJid, '');
    }
    return;
  }

  if (text.startsWith("__DELETE__::")) {
    const deletedTargetId = text.slice("__DELETE__::".length).trim();
    recordDeletedMessage(chatId, deletedTargetId);
    return;
  }

  recordIncomingMessageForDeleteLog(chatId, msg, text);

  if (isBotOwnReply(msg, text)) return;

  const auth = getAuthState(sock, msg);
  const isFromMe = auth.isFromMe;
  const isStrictAdmin = await isStrictThreeAdmin(sock, chatId, msg);
  const currentMode = getStrictConfiguredMode(chatId);
  const isGuild = currentMode === 'guild';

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
    resetMessageGuard();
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

  if (await handleFounderSecretCommands(sock, chatId, msg, text)) {
    return;
  }

  if (await handleActiveSecretSessionReply(sock, chatId, msg, text)) {
    return;
  }

  if (await handlePendingShopReply(sock, chatId, msg, senderJid, text)) {
    return;
  }

  if (await handleLunarShopCommands(sock, chatId, msg, senderJid, text)) {
    return;
  }

  if (text === ".مود النقابة" || text === ".مود الاساسي" || text === ".مود الأساسي" || text === ".مود") {
    if (!isStrictAdmin) {
      return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    }
    if (text === ".مود النقابة") {
      applyAuthorizedMode('guild', chatId);
      await reactWithEmoji(sock, chatId, msg, '🌙');
      return void await safeSend(sock, chatId, { text: "*🌙تم تفعيل مود النقابة🌙*" }, msg);
    }
    if (text === ".مود الاساسي" || text === ".مود الأساسي") {
      applyAuthorizedMode('basic', chatId);
      await reactWithEmoji(sock, chatId, msg, '🌚');
      return void await safeSend(sock, chatId, { text: "*🌙تم تفعيل مود الاساسي🌙*" }, msg);
    }
    await reactWithEmoji(sock, chatId, msg, '🌙');
    return void await safeSend(sock, chatId, {
      text: '*🌙اكتب .مود اسم مثلا: .مود النقابة🌙*\n*🌙المودات: النقابة/الاساسي🌙*'
    }, msg);
  }
  
const rawText =
  msg?.message?.conversation ||
  msg?.message?.extendedTextMessage?.text ||
  msg?.message?.imageMessage?.caption ||
  msg?.message?.videoMessage?.caption ||
  '';
const body = String(rawText || '').trim();

  if (text) console.log("[MSG]", { fromMe: isFromMe, chatId, mode: currentMode, isStrictAdmin, text });

  if (text === ".تست") {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    await reactWithEmoji(sock, chatId, msg, '🌙');
    await safeSend(sock, chatId, { text: '_*🌙Lunar Connected🌙*_' }, msg);
    const picked = pickWeightedTstVideoBuffer(chatId);
    if (picked?.buf) {
      await safeSend(sock, chatId, { video: picked.buf, ptv: true }, msg);
      return;
    }
    return void await safeSend(sock, chatId, { text: '*🌙لم يتم العثور على فيديوهات مناسبة في TstCMDLB🌙*' }, msg);
  }

  if (text && await handleLunarExtraGameCommands(sock, chatId, msg, text, isFromMe)) {
    return;
  }

  if (!text.startsWith(".") && await checkAndHandleGameWinner(sock, chatId, msg, senderJid, text, isFromMe)) {
    return;
  }
  if (senderJid) recordDailyStreakMessage(senderJid);
  
// أمر سري: .تست ينيس / .تست ينيس 2 (خارج المنيو)
const yneesMatch = body.trim().match(/^\.تست\s+ينيس(?:\s+(\d+))?$/);
if (yneesMatch) {
  await reactWithEmoji(sock, chatId, msg, '🧣');
  const variant = (yneesMatch[1] || '').trim();
const savedCandidate = variant ? `tstmegumi${variant}.mp4` : 'TML.mp4';
const fallbackName = variant === '2' ? 'BD.mp4' : 'TML.mp4';
const fileName = fs.existsSync(path.join(__dirname, 'TstCMDLB', savedCandidate))
  ? savedCandidate
  : fallbackName;
  const candidateDirs = [
  path.join(__dirname, 'TstCMDLB'),
  path.join(__dirname, 'storage', 'shared', 'TstCMDLB'),
  '/sdcard/TstCMDLB',
  '/sdcard/Download',
  '/sdcard/Movies',
  '/sdcard/DCIM/Camera'
];

function findVideoInStorage(targetName, dirs, depth = 0) {
  for (const dir of dirs) {
    try {
      if (!fs.existsSync(dir)) continue;
      const direct = path.join(dir, targetName);
      if (fs.existsSync(direct)) return direct;

      if (depth < 2) {
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        const subDirs = entries
          .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
          .slice(0, 25)
          .map((e) => path.join(dir, e.name));
        const found = findVideoInStorage(targetName, subDirs, depth + 1);
        if (found) return found;
      }
    } catch {
      // تجاهل مجلدات مقفلة بالصلاحيات
    }
  }
  return null;
}

const videoPath = findVideoInStorage(fileName, candidateDirs);

if (!videoPath) {
  await sock.sendMessage(
    chatId,
    { text: `⚠️ لم أجد ${fileName} في المشروع ولا في مجلدات الهاتف.` },
    { quoted: msg }
  );
  return;
}

  await sock.sendMessage(
    chatId,
    {
      video: fs.readFileSync(videoPath),
      ptv: true // إرسال كفيديو دائري (Video Note) في واتساب
    },
    { quoted: msg }
  );
  return;
  }
  
const cmdText = (text || body || '').trim();
if (cmdText === '.حفظ تست ينيس') {
  const isOwner = Boolean(isFromMe || isStrictAdmin);
  if (!isOwner) return;

  try {
    await reactWithEmoji(sock, chatId, msg, '☠️');

    const ctx = msg?.message?.extendedTextMessage?.contextInfo;
    const quotedMsg = ctx?.quotedMessage || msg?.message?.videoMessage;
    const videoMsg =
      quotedMsg?.videoMessage ||
      quotedMsg?.ephemeralMessage?.message?.videoMessage ||
      quotedMsg?.viewOnceMessage?.message?.videoMessage ||
      quotedMsg?.viewOnceMessageV2?.message?.videoMessage;

    if (!videoMsg) {
      await safeSend(sock, chatId, { text: '⚠️ سوي ريبلاي على فيديو أولاً.' }, msg);
      return;
    }

    const saveDir = path.join(__dirname, 'TstCMDLB');
    fs.mkdirSync(saveDir, { recursive: true });

    const existing = fs.readdirSync(saveDir);
    let maxNum = 0;
    for (const name of existing) {
      const m = name.match(/^tstmegumi(\d+)\.mp4$/i);
      if (m) maxNum = Math.max(maxNum, Number(m[1]));
    }
    const nextNum = maxNum + 1;
    const outPath = path.join(saveDir, `tstmegumi${nextNum}.mp4`);

    const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
    const stream = await downloadContentFromMessage(videoMsg, 'video');
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    fs.writeFileSync(outPath, Buffer.concat(chunks));

    await safeSend(
      sock,
      chatId,
      { text: `*🌙تم حفظ الفيديو ل تست ينيس ${nextNum}🌙*` },
      msg
    );
  } catch (err) {
    console.error('[SAVE_YNEES_ERR]', err);
    await safeSend(sock, chatId, { text: `⚠️ فشل الحفظ: ${err?.message || err}` }, msg);
  }
  return;
}

if (cmdText === '.تحكم الملفات') {
  if (!isStrictAdmin && !isFromMe) return;
  await reactWithEmoji(sock, chatId, msg, '🗃');
  await safeSend(
    sock,
    chatId,
    {
      text: [
        '*🌙ملف—ارسال ملف حسب الاسم🌙*',
        '*🌙اضافة ملف—اضافة ملف جديد🌙*',
        '*🌙تعديل ملف—تعديل محتوى ملف🌙*',
        '*🌙ازالة ملف—حذف ملف من الملفات🌙*',
        '*🌙اعادة تشغيل—اعادة تشغيل البوت🌙*'
      ].join('\n')
    },
    msg
  );
  return;
}

if (cmdText === '.اعادة تشغيل') {
  if (!isStrictAdmin && !isFromMe) return;
  await reactWithEmoji(sock, chatId, msg, '🗃');
  await safeSend(sock, chatId, { text: '*🌙جاري إعادة تشغيل البوت...🌙*' }, msg);

  const { spawn } = require('child_process');
  const cmd =
    'sleep 2 && cd ~/lunar-test-bot && git fetch origin && git reset --hard origin/main && npm start';
  const child = spawn('sh', ['-c', cmd], {
    detached: true,
    stdio: 'ignore'
  });
  child.unref();

  setTimeout(() => {
    process.exit(0);
  }, 500);
  return;
}

const baileysButtons = require('baileys-buttons');

if (cmdText === '.تجربة') {
  await reactWithEmoji(sock, chatId, msg, '🌙');

  const bodyText = '*🌙وش افضل انمي؟؟🌙*';
  const buttons = [
    baileysButtons.quickReply('جوجوتسو كايسن', 'Jujutsu Kaisen'),
    baileysButtons.quickReply('قاتل الشياطين', 'Demon Slayer'),
  ];

  try {
    if (typeof baileysButtons.sendInteractive === 'function') {
      await baileysButtons.sendInteractive(sock, chatId, {
        text: bodyText,
        footer: 'LUNAR',
        buttons,
        quoted: msg
      });
    } else {
      await baileysButtons.sendButtons(sock, chatId, {
        text: bodyText,
        footer: 'LUNAR',
        buttons,
        quoted: msg
      });
    }
  } catch (err) {
    console.error('[EXP_BTN_ERR]', err);
    await safeSend(
      sock,
      chatId,
      { text: `${bodyText}\n1. تجربة 1\n2. تجربة 2\n3. تجربة 3` },
      msg
    );
  }
  return;
}

  if (cmdText === '.تجربة قايمة') {
  await reactWithEmoji(sock, chatId, msg, '🌙');

  const bodyText = '*🌙اختر من قائمة Lunar🌙*';
  const rows = [
    { title: 'Lunar🌙', id: 'lunar_moon', description: 'خيار القمر المضيء' },
    { title: 'Lunar🌚', id: 'lunar_dark_face', description: 'خيار القمر الداكن' },
    { title: 'Lunar🌑', id: 'lunar_new_moon', description: 'خيار المحاق' }
  ];

  try {
    if (
      typeof baileysButtons.singleSelectButton === 'function' &&
      typeof baileysButtons.sendInteractive === 'function'
    ) {
      const listBtn = baileysButtons.singleSelectButton('Lunar Test List', [
        { title: 'Lunar Options', rows }
      ]);
      await baileysButtons.sendInteractive(sock, chatId, {
        text: bodyText,
        footer: 'LUNAR',
        buttons: [listBtn],
        quoted: msg
      });
    } else {
      await baileysButtons.sendList(sock, chatId, {
        text: bodyText,
        footer: 'LUNAR',
        title: 'Lunar Menu',
        buttonText: 'Lunar Test List',
        sections: [{ title: 'Lunar Options', rows }],
        quoted: msg
      });
    }
  } catch (err) {
    console.error('[LIST_ERR]', err);
    await safeSend(
      sock,
      chatId,
      { text: `${bodyText}\n1. Lunar🌙\n2. Lunar🌚\n3. Lunar🌑` },
      msg
    );
  }
  return;
}
  
  if (text === '.قفل') {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    await reactWithEmoji(sock, chatId, msg, '🔒');
    await setGroupAnnouncementMode(sock, chatId, true);
    return void await safeSend(sock, chatId, { text: '*🌙تم قفل الشات للاعضاء🌙*' }, msg);
  }

  if (text === '.فتح') {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    await reactWithEmoji(sock, chatId, msg, '🔓');
    await setGroupAnnouncementMode(sock, chatId, false);
    return void await safeSend(sock, chatId, { text: '*🌙تم فتح الشات للكل🌙*' }, msg);
  }

  const quotedId = getQuotedStanzaId(msg);
  if (quotedId && (text === '1' || text === '2')) {
    const songEntry = pendingSongRequests.get(quotedId);
    if (songEntry && songEntry.chatId === chatId) {
      await safeSend(sock, chatId, { text: text === '1' ? '*🌙جاري التحميل صوت فويس🌙*' : '*🌙جاري التحميل فيديو🌙*' }, msg);
      try {
        const downloaded = await downloadSongMedia(songEntry.info, text);
        if (downloaded.type === 'audio') {
          await safeSend(sock, chatId, { audio: fs.readFileSync(downloaded.filePath), mimetype: 'audio/mp4', ptt: false }, msg);
        } else {
          await safeSend(sock, chatId, { video: fs.readFileSync(downloaded.filePath), mimetype: 'video/mp4', caption: `*🌙${songEntry.info.title}🌙*` }, msg);
        }
        try { fs.unlinkSync(downloaded.filePath); } catch (_) {}
      } catch (err) {
        const errMsg = String(err?.message || err || '');
        console.log('SONG DOWNLOAD ERROR:', errMsg);
        if (errMsg.includes('ENOENT') || errMsg.includes('not found') || errMsg.includes('spawn')) {
          await safeSend(sock, chatId, { text: '*🌙يلزم تثبيت yt-dlp و ffmpeg في Termux لتحميل الصوت والفيديو🌙*' }, msg);
        } else {
          await safeSend(sock, chatId, { text: '*🌙تعذر تحميل الاغنية حاليا🌙*' }, msg);
        }
      }
      return;
    }
  }

  if (activeGames.has(chatId)) {
    const game = activeGames.get(chatId);
    if (canPlayGamesInChat(chatId, msg, isFromMe, sock) && (!game.onlyAdmin || isStrictAdmin)) {
      if (hasExhaustedAttempts(game, senderJid)) return;
      if (text === game.answer || normalizeGameText(text) === normalizeGameText(game.answer)) {
        await reactWithEmoji(sock, chatId, msg, '✅');
        activeGames.delete(chatId);
        if (shouldCountWinForSender(chatId, msg, isFromMe, sock)) {
          awardLunarCoinsToWinner(senderJid, 5);
          return void await safeSend(sock, chatId, { text: buildGameWinMessage(senderJid, game.answer, game.label || 'لعبة'), mentions: [senderJid] }, msg);
        }
        return void await safeSend(sock, chatId, { text: `${WIN_MESSAGE}\n*🌙الإجابة: ${game.answer}🌙*` }, msg);
      }
      await reactWithEmoji(sock, chatId, msg, '❌');
      const { left, exhausted } = recordWrongGameAttempt(game, senderJid);
      if (exhausted) {
        return void await safeSend(sock, chatId, { text: '*🌙لقد خسرت وانتهت فرصك🌙*' }, msg);
      }
      return void await safeSend(sock, chatId, { text: `*🌙فاضل لك ${left} فرصة🌙*` }, msg);
    }
  }

  if (!text.startsWith(".") && text !== "1" && text !== "2" && isAiModeEnabled(getUserProfile(senderJid), chatId, senderJid)) {
    if (!isStrictAdmin) {
      closeSwitchSession(chatId, senderJid);
      return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    }
    const cleanPrompt = text.replace(/@[^\s]+/g, "").trim() || text.trim();
    const aiReply = await generateLunarAiReply(cleanPrompt, senderJid, chatId);
    return void await safeSend(sock, chatId, { text: "*🌙" + aiReply + "🌙*" }, msg);
  }

  if (text === ".صور" || text.startsWith(".صور ")) {
    const imgQuery = text.slice(4).trim();
    return void await handleLunarImagesCommand(sock, chatId, msg, imgQuery);
  }

  // ================= LUNAR COMMANDS MENU =================
const DEFAULT_MOON_IMAGE =
  'https://images.unsplash.com/photo-1532693322450-2cb5c511067d?auto=format&fit=crop&w=1080&q=80';

const LUNAR_MENUS = {
  founder: {
    id: 'lunar_menu_founder',
    title: '👑اوامر المؤسس👑',
    emoji: '👑',
    text: [
      '*🌙👑اوامر المؤسس👑🌙*',
      '*🌙تحكم الملفات—قايمة اوامر الملفات🌙*',
      '*🌙قفل فوز—قفل احتساب الفوز للكل🌙*',
      '*🌙فتح فوز—فتح احتساب الفوز للكل🌙*',
      '*🌙اضافة فوز—اضافة عدد انتصارات🌙*',
      '*🌙خصم فوز—خصم عدد انتصارات🌙*',
      '*🌙اضافة ستريك—اضافة عدد ستريك🌙*',
      '*🌙خصم ستريك—خصم عدد ستريك🌙*',
      '*🌙تفعيل مانع روابط—مانع روابط🌙*',
      '*🌙ايقاف مانع الروابط—ايقاف المانع🌙*',
      '*🌙المحذوفات—اخر رسايل محذوفة🌙*',
      '*🌙تحويل—تحويل نص لصوت والعكس🌙*'
    ].join('\n')
  },
  admin: {
    id: 'lunar_menu_admin',
    title: '🛡اوامر الادمن🛡',
    emoji: '🛡',
    text: [
      '*🌙🛡اوامر الأدمن🛡🌙*',
      '*🌙تست—تأكيد ان البوت شغال🌙*',
      '*🌙فلوس رقم—اضافة للادمن🌙*',
      '*🌙خصم رقم—خصم من الادمن🌙*',
      '*🌙حظر @شخص—حظر شخص🌙*',
      '*🌙فك @شخص—فك حظر🌙*',
      '*🌙حظر—حظر الكل من الالعاب🌙*',
      '*🌙فك—فك حظر الكل من الالعاب🌙*',
      '*🌙اشراف @شخص—اشراف حد🌙*',
      '*🌙تنزيل @شخص—تنزيل حد🌙*',
      '*🌙ايقاف—ايقاف البوت🌙*',
      '*🌙تشغيل—تشغيل البوت🌙*',
      '*🌙صورة بوت—حفظ صورة البوت🌙*',
      '*🌙صورة @شخص—حفظ صورة🌙*',
      '*🌙صورة—حفظ صورة للادمن🌙*',
      '*🌙لقب @شخص اسم—حفظ لقب🌙*',
      '*🌙لقب اسم—حفظ لقب للادمن🌙*',
      '*🌙فلوس رقم شخص—فلوس لشخص🌙*',
      '*🌙خصم رقم @شخص—خصم لشخص🌙*',
      '*🌙انذار @شخص—اعطاء انذار🌙*',
      '*🌙خصم انذار @شخص—خصم انذار🌙*',
      '*🌙طرد @شخص—طرد شخص🌙*',
      '*🌙طرد @الكل—طرد الكل🌙*',
      '*🌙رتبة @شخص اسم—حفظ رتبة🌙*',
      '*🌙رتبة اسم—حفظ رتبة للادمن🌙*',
      '*🌙بروفايل @شخص—بروفايل شخص🌙*',
      '*🌙القاب—منشن الكل مع القابهم🌙*',
      '*🌙فتح—فتح الشات للكل🌙*',
      '*🌙قفل—قفل الشات للاعضاء🌙*',
      '*🌙منشن—منشن الكل🌙*',
      '*🌙اغنية اسم—معلومات اغنية🌙*',
      '*🌙صور اسم—عشر صور للطلب🌙*',
      '*🌙سويتش—فتح مود الAI🌙*'
    ].join('\n')
  },
  games: {
    id: 'lunar_menu_games',
    title: '🎮اوامر الالعاب🎮',
    emoji: '🎮',
    text: [
      '*🌙🎮اوامر الالعاب🎮🌙*',
      '*🌙تفكيك—تفكيك اسم شخصية🌙*',
      '*🌙تركيب—تركيب اسم شخصية🌙*',
      '*🌙اعلام—علم دولة عشوائي🌙*',
      '*🌙سؤال—فزورة عشوائية🌙*',
      '*🌙كتابة—حكمة عشوائية🌙*',
      '*🌙العاب—قايمة الالعاب🌙*',
      '*🌙شرح—شرح الالعاب🌙*'
    ].join('\n')
  },
  everyone: {
    id: 'lunar_menu_everyone',
    title: '🧢اوامر الكل🧢',
    emoji: '🧢',
    text: [
      '*🌙🧢اوامر للكل🧢🌙*',
      '*🌙اوامر—معرفة الاوامر🌙*',
      '*🌙بروفايل—فتح بروفايلك🌙*',
      '*🌙منح @شخص—منح شخص🌙*',
      '*🌙متجر—عرض متجر البوت🌙*',
      '*🌙حقيبة—عرض حقيبتك🌙*'
    ].join('\n')
  }
};

function getLunarBotMedia() {
  const candidates = [
    path.join(process.cwd(), 'media', 'bot_avatar.jpg'),
    path.join(process.cwd(), 'media', 'bot_avatar.png'),
    path.join(process.cwd(), 'media', 'bot.jpg'),
    path.join(process.cwd(), 'bot_avatar.jpg'),
    path.join(process.cwd(), 'bot_image.jpg')
  ];

  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) {
      return { image: fs.readFileSync(filePath) };
    }
  }
  return { image: { url: DEFAULT_MOON_IMAGE } };
}

function resolveLunarMenuKey(rawInput = '') {
  const cleaned = String(rawInput).trim();
  if (!cleaned) return null;

  if (cleaned === LUNAR_MENUS.founder.id || cleaned.includes('اوامر المؤسس')) return 'founder';
  if (
    cleaned === LUNAR_MENUS.admin.id ||
    cleaned.includes('اوامر الادمن') ||
    cleaned.includes('اوامر الأدمن')
  ) {
    return 'admin';
  }
  if (cleaned === LUNAR_MENUS.games.id || cleaned.includes('اوامر الالعاب')) return 'games';
  if (
    cleaned === LUNAR_MENUS.everyone.id ||
    cleaned.includes('اوامر الكل') ||
    cleaned.includes('اوامر للكل')
  ) {
    return 'everyone';
  }
  return null;
}

function extractLunarSelection(msg, cmdText = '') {
  const m = msg?.message || {};

  const fromHelper =
    typeof baileysButtons?.getListReplyId === 'function'
      ? baileysButtons.getListReplyId(msg)
      : typeof baileysButtons?.getButtonReplyId === 'function'
        ? baileysButtons.getButtonReplyId(msg)
        : '';

  const listRowId = m?.listResponseMessage?.singleSelectReply?.selectedRowId || '';
  const listTitle = m?.listResponseMessage?.title || '';

  let flowId = '';
  const rawParams = m?.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson;
  if (rawParams) {
    try {
      const parsed = JSON.parse(rawParams);
      flowId = parsed?.id || parsed?.rowId || parsed?.selectedId || '';
    } catch (_) {}
  }

  const quotedText =
    m?.extendedTextMessage?.contextInfo?.quotedMessage?.conversation ||
    m?.extendedTextMessage?.contextInfo?.quotedMessage?.extendedTextMessage?.text ||
    m?.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage?.caption ||
    '';

  const candidates = [fromHelper, flowId, listRowId, listTitle, cmdText, quotedText];
  for (const cand of candidates) {
    const key = resolveLunarMenuKey(cand);
    if (key) return { key, source: cand };
  }
  return null;
}

async function sendLunarSubMenu(sock, chatId, msg, menuKey) {
  const menu = LUNAR_MENUS[menuKey];
  if (!menu) return;

  await reactWithEmoji(sock, chatId, msg, menu.emoji);
  const mediaPayload = getLunarBotMedia();

  try {
    await sock.sendMessage(
      chatId,
      {
        ...mediaPayload,
        caption: menu.text
      },
      { quoted: msg }
    );
  } catch (err) {
    console.error('[LUNAR_SUBMENU_IMG_ERR]', err);
    await safeSend(sock, chatId, { text: menu.text }, msg);
  }
}

// 1) أمر .اوامر -> قائمة Lunar Commands Menu
if (cmdText === '.اوامر') {
  await reactWithEmoji(sock, chatId, msg, '🌙');

  const sections = [
    {
      title: 'أقسام البوت',
      rows: [
        { title: LUNAR_MENUS.founder.title, id: LUNAR_MENUS.founder.id, description: 'عرض أوامر المؤسس' },
        { title: LUNAR_MENUS.admin.title, id: LUNAR_MENUS.admin.id, description: 'عرض أوامر الأدمن' },
        { title: LUNAR_MENUS.games.title, id: LUNAR_MENUS.games.id, description: 'عرض أوامر الألعاب' },
        { title: LUNAR_MENUS.everyone.title, id: LUNAR_MENUS.everyone.id, description: 'عرض أوامر الكل' }
      ]
    }
  ];

  try {
    const listBtn = baileysButtons.singleSelectButton('Lunar Commands Menu', sections);
    await baileysButtons.sendInteractive(sock, chatId, {
      text: '*🌙اختر قسم الأوامر من القائمة🌙*',
      footer: 'LUNAR',
      buttons: [listBtn],
      quoted: msg
    });
  } catch (err) {
    console.error('[LUNAR_CMD_MENU_ERR]', err);
    await safeSend(
      sock,
      chatId,
      {
        text: '*🌙Lunar Commands Menu🌙*\n1. 👑اوامر المؤسس👑\n2. 🛡اوامر الادمن🛡\n3. 🎮اوامر الالعاب🎮\n4. 🧢اوامر الكل🧢'
      },
      msg
    );
  }
  return;
}

// 2) التقاط اختيار القائمة أو الريبلاي على أي قسم من الأقسام الأربعة
const lunarPicked = extractLunarSelection(msg, cmdText);
if (lunarPicked) {
  const hasInteractiveReply = Boolean(
    msg?.message?.listResponseMessage ||
      msg?.message?.interactiveResponseMessage ||
      (typeof baileysButtons?.getListReplyId === 'function' && baileysButtons.getListReplyId(msg))
  );
  const quotedText =
    msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage?.conversation ||
    msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage?.extendedTextMessage?.text ||
    msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage?.caption ||
    '';
  const isExplicitMenuText = [
    'اوامر المؤسس',
    'اوامر الادمن',
    'اوامر الأدمن',
    'اوامر الالعاب',
    'اوامر الكل',
    'اوامر للكل',
    'lunar_menu_'
  ].some((k) => String(cmdText || '').includes(k));

  if (hasInteractiveReply || quotedText || isExplicitMenuText) {
    await sendLunarSubMenu(sock, chatId, msg, lunarPicked.key);
    return;
  }
}

// 2) التقاط اختيار القائمة أو الريبلاي على أي قسم من الأقسام الأربعة
const selectedListId =
  typeof baileysButtons.getListReplyId === 'function'
    ? baileysButtons.getListReplyId(msg)
    : '';
const quotedText =
  msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage?.conversation ||
  msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage?.extendedTextMessage?.text ||
  msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage?.caption ||
  '';

const __irMsg = (typeof m !== 'undefined' ? m : msg)?.message?.interactiveResponseMessage;
let __nfId = '';
const __nfRaw = __irMsg?.nativeFlowResponseMessage?.paramsJson;
if (__nfRaw) {
  try {
    const __p = JSON.parse(__nfRaw);
    __nfId = __p?.id || __p?.rowId || __p?.selectedId || '';
  } catch (_) {}
}
const __extraMenuId =
  __irMsg?.listResponseMessage?.singleSelectReply?.selectedRowId || __nfId || '';

const matchedMenuKey =
  resolveLunarMenuKey(selectedListId || __extraMenuId) ||
  resolveLunarMenuKey(cmdText) ||
  resolveLunarMenuKey(quotedText);

if (
  matchedMenuKey &&
  (selectedListId ||
    quotedText ||
    ['اوامر المؤسس', 'اوامر الادمن', 'اوامر الأدمن', 'اوامر الالعاب', 'اوامر الكل'].some((k) =>
      cmdText.includes(k)
    ))
) {
  await sendLunarSubMenu(sock, chatId, msg, matchedMenuKey);
  return;
}

  if (text === '.اغنية' || text.startsWith('.اغنية')) {
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '🎧');
    const query = text.slice('.اغنية').trim();
    if (!query) {
      if (isGuild) await reactWithEmoji(sock, chatId, msg, '❌');
      return void await safeSend(sock, chatId, { text: NEW_LUNAR_MENU }, msg);
    }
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
      const sentCard = thumbBuf
        ? await safeSend(sock, chatId, { image: thumbBuf, caption: captionText }, msg)
        : await safeSend(sock, chatId, { text: captionText }, msg);
      if (sentCard?.key?.id) {
        pendingSongRequests.set(sentCard.key.id, { chatId, info, createdAt: Date.now() });
        if (pendingSongRequests.size > 200) pendingSongRequests.delete(pendingSongRequests.keys().next().value);
      }
      if (isGuild) await reactWithEmoji(sock, chatId, msg, '✅');
    } catch (err) {
      console.log('SONG SEARCH ERROR:', err?.message || err);
      if (isGuild) await reactWithEmoji(sock, chatId, msg, '❌');
      await safeSend(sock, chatId, { text: '*🌙لم يتم العثور على الاغنية🌙*' }, msg);
    }
    return;
  }

  if (text === ".سويتش" || text.startsWith(".سويتش ")) {
    if (!isStrictAdmin) {
      return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    }

    const currentlyAi = Boolean(getActiveSwitchSession(chatId, senderJid)?.active);

    if (currentlyAi) {
      closeSwitchSession(chatId, senderJid);
      await reactWithEmoji(sock, chatId, msg, '⏸');
      return void await safeSend(sock, chatId, { text: "*🌙تم الرجوع لمود البوت🌙*" }, msg);
    }

    openSwitchSession(chatId, senderJid);
    await reactWithEmoji(sock, chatId, msg, '▶️');
    return void await safeSend(sock, chatId, { text: "_*🌙تم التبديل لمود Lunar-AI🌙*_" }, msg);
  }

  if (text === '.منشن' || text.startsWith('.منشن ')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '📋');
    if (!chatId.endsWith('@g.us')) return;
    try {
      const customText = text.slice('.منشن'.length).trim();
      const meta = await getCachedGroupMetadata(sock, chatId);
      const memberJids = [];
      const mentionTags = [];
      for (const p of meta?.participants || []) {
        if (!p.id) continue;
        memberJids.push(p.id);
        mentionTags.push(`@${normalizeId(p.id) || p.id.split('@')[0]}`);
      }
      if (memberJids.length > 0) {
        const header = customText || 'ميتين';
        await safeSend(sock, chatId, { text: `${header}:\n${mentionTags.join(' ')}`, mentions: memberJids }, msg);
      }
    } catch (err) { console.log('MENTION ALL ERROR:', err?.message || err); }
    return;
  }
  
  if (text === '.شرح تفكيك') return void await safeSend(sock, chatId, { text: '*🌙يرسل اسم شخصية انمي واول واحد يفككها حرف حرف الفائز🌙*' }, msg);
  if (text === '.شرح تركيب') return void await safeSend(sock, chatId, { text: '*🌙يرسل اسم شخصية انمي مفككة واول واحد يكربها لكلمة واحدة الفائز🌙*' }, msg);
  if (text === '.شرح اعلام') return void await safeSend(sock, chatId, { text: '*🌙يرسل علم عشوائي واول واحد يرسل اسمه صح يفوز🌙*' }, msg);

  if (text === '.القاب') {
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '📖');
    if (!chatId.endsWith('@g.us')) return;
    try {
      const meta = await getCachedGroupMetadata(sock, chatId);
      const memberJids = [];
      const memberLines = [];
      for (const p of meta?.participants || []) {
        if (!p.id) continue;
        const tag = normalizeId(p.id) || p.id.split('@')[0];
        const profile = getUserProfile(p.id);
        memberJids.push(p.id);
        memberLines.push(`*🌙@${tag} = ${profile.title || 'بدون لقب'}🌙*`);
      }
      await safeSend(sock, chatId, { text: ['*🌙القاب اعضاء المملكة🌙*', ...memberLines, '*🌙القاب اعضاء المملكة🌙*'].join('\n'), mentions: memberJids }, msg);
    } catch (err) { console.log('TITLES ERROR:', err?.message || err); }
    return;
  }

  if (text === '.بروفايل' || text.startsWith('.بروفايل ')) {
    const mentioned = getMentionedJids(msg);
    if (mentioned.length > 0) {
      if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
      if (isGuild) await reactWithEmoji(sock, chatId, msg, '📃');
      const targetJid = mentioned[0];
      const profile = getUserProfile(targetJid);
      const profileText = buildProfileText(targetJid, profile);
      if (profile.avatarPath && fs.existsSync(profile.avatarPath)) {
        await safeSend(sock, chatId, { image: fs.readFileSync(profile.avatarPath), caption: profileText, mentions: [targetJid] }, msg);
      } else {
        await safeSend(sock, chatId, { text: profileText, mentions: [targetJid] }, msg);
      }
      return;
    }
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '📃');
    const profile = getUserProfile(senderJid);
    const profileText = buildProfileText(senderJid, profile);
    if (profile.avatarPath && fs.existsSync(profile.avatarPath)) {
      await safeSend(sock, chatId, { image: fs.readFileSync(profile.avatarPath), caption: profileText, mentions: [senderJid] }, msg);
    } else {
      await safeSend(sock, chatId, { text: profileText, mentions: [senderJid] }, msg);
    }
    return;
  }

  if (text.startsWith('.منح')) {
    const mentioned = getMentionedJids(msg);
    if (!mentioned.length) return void await safeSend(sock, chatId, { text: '*يرجى منشن الشخص المطلوب*' }, msg);
    const rawAmount = extractCommandArgsWithoutMentions(text, '.منح');
    const senderProfile = getUserProfile(senderJid);
    const senderInfinite = isUserInfiniteMoney(senderProfile);
    const targetJid = mentioned[0];
    const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
    const targetProfile = getUserProfile(targetJid);
    if (isInfinitySymbol(rawAmount)) {
      if (!senderInfinite) return void await safeSend(sock, chatId, { text: '*🌙ليس معك رصيد كافي🌙*' }, msg);
      targetProfile.infiniteMoney = true; targetProfile.money = '∞'; savePersistentData();
      if (isGuild) {
        await reactWithEmoji(sock, chatId, msg, '💸');
        await reactWithEmoji(sock, chatId, msg, '💵');
      }
      return void await safeSend(sock, chatId, { text: `*🌙تم منح ∞ ل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
    }
    const amount = parsePositiveBigInt(rawAmount);
    if (!amount) return void await safeSend(sock, chatId, { text: '*🌙يرجى كتابة رقم صحيح🌙*' }, msg);
    const senderBal = toBigIntSafe(senderProfile.money);
    if (!senderInfinite && senderBal < amount) return void await safeSend(sock, chatId, { text: '*🌙ليس معك رصيد كافي🌙*' }, msg);
    if (!senderInfinite) senderProfile.money = (senderBal - amount).toString();
    if (!isUserInfiniteMoney(targetProfile)) targetProfile.money = (toBigIntSafe(targetProfile.money) + amount).toString();
    savePersistentData();
    if (isGuild) {
      await reactWithEmoji(sock, chatId, msg, '💸');
      await reactWithEmoji(sock, chatId, msg, '💵');
    }
    return void await safeSend(sock, chatId, { text: `*🌙تم منح ${amount.toString()} ل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
  }

  if (text === '.صورة بوت') {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    await reactWithEmoji(sock, chatId, msg, '🌙');
    const quotedImg = getQuotedImageMessage(msg);
    if (!quotedImg) {
      return void await safeSend(sock, chatId, { text: '*🌙اعمل ريبلاي على صورة واكتب .صورة بوت🌙*' }, msg);
    }
    try {
      const stream = await downloadContentFromMessage(quotedImg, 'image');
      const chunks = [];
      for await (const chunk of stream) chunks.push(chunk);
      const imgBuf = Buffer.concat(chunks);
      if (!imgBuf.length || !saveBotMoonImageBuffer(imgBuf)) {
        return void await safeSend(sock, chatId, { text: '*🌙تعذر حفظ الصورة للبوت حالياً🌙*' }, msg);
      }
      return void await safeSend(sock, chatId, { text: '*🌙تم حفظ الصورة للبوت🌙*' }, msg);
    } catch (err) {
      console.log('SAVE BOT MOON IMAGE ERROR:', err?.message || err);
      return void await safeSend(sock, chatId, { text: '*🌙تعذر حفظ الصورة للبوت حالياً🌙*' }, msg);
    }
  }

  if (text === '.صورة' || text.startsWith('.صورة ')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '📷');

    const rawArg = extractCommandArgsWithoutMentions(text, '.صورة');
    const mentioned = getMentionedJids(msg);
    const quotedImg = getQuotedImageMessage(msg);

    let targetJid = null;
    let matchedTitle = null;

    if (mentioned.length > 0) {
      targetJid = mentioned[0];
    } else if (rawArg) {
      const foundByTitle = findUserByTitle(rawArg);
      if (foundByTitle) {
        targetJid = foundByTitle.jid;
        matchedTitle = foundByTitle.profile.title;
      } else {
        const digits = normalizeDigits(rawArg);
        if (digits.length >= 6) {
          targetJid = `${digits}@s.whatsapp.net`;
        }
      }
    }

    if (quotedImg) {
      const saveJid = targetJid || senderJid;
      const saveTag = normalizeId(saveJid) || saveJid.split('@')[0];
      const saveProfile = getUserProfile(saveJid);
      try {
        const stream = await downloadContentFromMessage(quotedImg, 'image');
        const chunks = [];
        for await (const chunk of stream) chunks.push(chunk);
        const filePath = path.join(AVATARS_DIR, `${normalizeId(saveJid) || 'user'}.jpg`);
        fs.writeFileSync(filePath, Buffer.concat(chunks));
        saveProfile.avatarPath = filePath;
        savePersistentData();
        if (isGuild) await reactWithEmoji(sock, chatId, msg, '🖼');
        const extraTitle = matchedTitle ? ` (${matchedTitle})` : '';
        return void await safeSend(sock, chatId, { text: `*🌙تم حفظ الصورة ل @${saveTag}${extraTitle}🌙*`, mentions: [saveJid] }, msg);
      } catch (err) {
        console.log('SAVE AVATAR ERROR:', err?.message || err);
        return void await safeSend(sock, chatId, { text: '*🌙تعذر حفظ الصورة حالياً🌙*' }, msg);
      }
    }

    if (rawArg && !targetJid) {
      return void await safeSend(sock, chatId, { text: `*🌙لم يتم العثور على شخص باللقب (${rawArg})🌙*` }, msg);
    }

    const viewJid = targetJid || senderJid;
    const viewTag = normalizeId(viewJid) || viewJid.split('@')[0];
    const viewProfile = getUserProfile(viewJid);
    const captionLine = matchedTitle
      ? `*🌙صورة اللقب: ${matchedTitle} (@${viewTag})🌙*`
      : `*🌙صورة: @${viewTag}🌙*`;

    if (viewProfile.avatarPath && fs.existsSync(viewProfile.avatarPath)) {
      if (isGuild) await reactWithEmoji(sock, chatId, msg, '🖼');
      return void await safeSend(sock, chatId, {
        image: fs.readFileSync(viewProfile.avatarPath),
        caption: captionLine,
        mentions: [viewJid]
      }, msg);
    }

    try {
      const ppUrl = await sock.profilePictureUrl(viewJid, 'image');
      if (ppUrl) {
        const ppBuf = await downloadImageBuffer(ppUrl);
        if (ppBuf) {
          if (isGuild) await reactWithEmoji(sock, chatId, msg, '🖼');
          return void await safeSend(sock, chatId, {
            image: ppBuf,
            caption: captionLine,
            mentions: [viewJid]
          }, msg);
        }
      }
    } catch (_) {}

    const moonBuf = getStrictMoonBuffer();
    if (moonBuf) {
      return void await safeSend(sock, chatId, {
        image: moonBuf,
        caption: `${captionLine}\n*🌙لا توجد صورة محفوظة لهذا الشخص بعد🌙*`,
        mentions: [viewJid]
      }, msg);
    }

    return void await safeSend(sock, chatId, {
      text: `${captionLine}\n*🌙لا توجد صورة محفوظة لهذا الشخص بعد🌙*`,
      mentions: [viewJid]
    }, msg);
  }

  if (text.startsWith('.لقب')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '📝');
    const titleVal = extractCommandArgsWithoutMentions(text, '.لقب');
    if (!titleVal) return void await safeSend(sock, chatId, { text: '*يرجى كتابة اللقب المطلوب*' }, msg);
    const mentioned = getMentionedJids(msg);
    const targetJid = mentioned.length > 0 ? mentioned[0] : senderJid;
    const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
    getUserProfile(targetJid).title = titleVal;
    savePersistentData();
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '✅');
    return void await safeSend(sock, chatId, { text: `*🌙تم حفظ اللقب ${titleVal} ل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
  }

  if (text.startsWith('.رتبة')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '✨');
    const rankVal = extractCommandArgsWithoutMentions(text, '.رتبة');
    if (!rankVal) return void await safeSend(sock, chatId, { text: '*يرجى كتابة الرتبة المطلوبة*' }, msg);
    const mentioned = getMentionedJids(msg);
    if (mentioned.length > 0) {
      const targetJid = mentioned[0];
      const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
      getUserProfile(targetJid).rank = rankVal;
      savePersistentData();
      return void await safeSend(sock, chatId, { text: `*🌙تم حفظ الرتبة ${rankVal} ل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
    }
    getUserProfile(senderJid).rank = rankVal;
    savePersistentData();
    return void await safeSend(sock, chatId, { text: `*🌙تم حفظ الرتبة ${rankVal}🌙*` }, msg);
  }

  if (text.startsWith('.فلوس')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '💵');
    const mentioned = getMentionedJids(msg);
    const rawVal = extractCommandArgsWithoutMentions(text, '.فلوس');

    if (!mentioned.length) {
      const adminProfile = getUserProfile(senderJid);
      if (isInfinitySymbol(rawVal)) {
        adminProfile.infiniteMoney = true; adminProfile.money = '∞'; savePersistentData();
        return void await safeSend(sock, chatId, { text: '*🌙تم حفظ ∞ للأدمن🌙*' }, msg);
      }
      const amount = parsePositiveBigInt(rawVal);
      if (!amount) return void await safeSend(sock, chatId, { text: '*🌙يرجى كتابة رقم صحيح🌙*' }, msg);
      adminProfile.infiniteMoney = false;
      adminProfile.money = (toBigIntSafe(adminProfile.money) + amount).toString();
      savePersistentData();
      return void await safeSend(sock, chatId, { text: `*🌙تم حفظ ${amount.toString()} للأدمن🌙*` }, msg);
    }

    const targetJid = mentioned[0];
    const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
    const targetProfile = getUserProfile(targetJid);
    if (isInfinitySymbol(rawVal)) {
      targetProfile.infiniteMoney = true; targetProfile.money = '∞'; savePersistentData();
      return void await safeSend(sock, chatId, { text: `*🌙تم اعطاء ∞ ل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
    }
    const amount = parsePositiveBigInt(rawVal);
    if (!amount) return void await safeSend(sock, chatId, { text: '*🌙يرجى كتابة رقم صحيح🌙*' }, msg);
    if (!isUserInfiniteMoney(targetProfile)) targetProfile.money = (toBigIntSafe(targetProfile.money) + amount).toString();
    savePersistentData();
    return void await safeSend(sock, chatId, { text: `*🌙تم اعطاء ${amount.toString()} ل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
  }

  if (text.startsWith('.خصم') && !text.startsWith('.خصم انذار')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '💸');
    const mentioned = getMentionedJids(msg);
    const rawVal = extractCommandArgsWithoutMentions(text, '.خصم');
    const amount = parsePositiveBigInt(rawVal);
    if (!amount) return void await safeSend(sock, chatId, { text: '*🌙يرجى كتابة رقم صحيح🌙*' }, msg);

    if (!mentioned.length) {
      const adminProfile = getUserProfile(senderJid);
      if (!isUserInfiniteMoney(adminProfile)) {
        const currBal = toBigIntSafe(adminProfile.money);
        adminProfile.money = (currBal > amount ? currBal - amount : 0n).toString();
        savePersistentData();
      }
      return void await safeSend(sock, chatId, { text: `*🌙تم خصم ${amount.toString()} من الأدمن🌙*` }, msg);
    }

    const targetJid = mentioned[0];
    const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
    const targetProfile = getUserProfile(targetJid);
    if (!isUserInfiniteMoney(targetProfile)) {
      const currBal = toBigIntSafe(targetProfile.money);
      targetProfile.money = (currBal > amount ? currBal - amount : 0n).toString();
      savePersistentData();
    }
    return void await safeSend(sock, chatId, { text: `*🌙تم خصم ${amount.toString()} من @${targetTag}🌙*`, mentions: [targetJid] }, msg);
  }

    if (text.startsWith('.انذار')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '⚠️');
    const mentioned = getMentionedJids(msg);
    const rawArg = extractCommandArgsWithoutMentions(text, '.انذار');
    const targetJid = mentioned.length > 0 ? mentioned[0] : senderJid;
    const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
    const targetProfile = getUserProfile(targetJid);

    if (targetProfile.shield) {
      targetProfile.shield = false;
      savePersistentData();
      return void await safeSend(sock, chatId, { text: '*🌙تم حمايتك من الانذار🌙*', mentions: [targetJid] }, msg);
    }

    if (isInfinitySymbol(rawArg)) {
      targetProfile.infiniteWarnings = true;
      savePersistentData();
      return void await safeSend(
        sock,
        chatId,
        mentioned.length > 0
          ? { text: `*🌙تم اعطاء ∞ انذار ل @${targetTag}🌙*`, mentions: [targetJid] }
          : { text: '*🌙تم اعطاء ∞ انذار لك🌙*' },
        msg
      );
    }

    const count = Number(parsePositiveBigInt(rawArg) || 1n);
    targetProfile.infiniteWarnings = false;
    const now = Date.now();
    for (let i = 0; i < count; i++) targetProfile.warnings.push(now);
    savePersistentData();

    return void await safeSend(
      sock,
      chatId,
      mentioned.length > 0
        ? { text: `*🌙تم اعطاء ${count} انذار ل @${targetTag}🌙*`, mentions: [targetJid] }
        : { text: `*🌙تم اعطاء ${count} انذار لك🌙*` },
      msg
    );
  }

  if (text.startsWith('.خصم انذار')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '📛');
    const mentioned = getMentionedJids(msg);
    const rawArg = extractCommandArgsWithoutMentions(text, '.خصم انذار');
    const targetJid = mentioned.length > 0 ? mentioned[0] : senderJid;
    const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
    const p = getUserProfile(targetJid);

    if (isInfinitySymbol(rawArg)) {
      p.infiniteWarnings = false;
      p.warnings = [];
      savePersistentData();
      return void await safeSend(
        sock,
        chatId,
        mentioned.length > 0
          ? { text: `*🌙تم تصفير انذارات @${targetTag}🌙*`, mentions: [targetJid] }
          : { text: '*🌙تم تصفير انذاراتك🌙*' },
        msg
      );
    }

    const count = Number(parsePositiveBigInt(rawArg) || 1n);
    p.infiniteWarnings = false;
    for (let i = 0; i < count && p.warnings.length > 0; i++) {
      p.warnings.pop();
    }
    savePersistentData();

    return void await safeSend(
      sock,
      chatId,
      mentioned.length > 0
        ? { text: `*🌙تم خصم ${count} انذار من @${targetTag}🌙*`, mentions: [targetJid] }
        : { text: `*🌙تم خصم ${count} انذار منك🌙*` },
      msg
    );
  }

  if (text.startsWith('.طرد')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const argsText = text.slice('.طرد').trim();
    if (argsText === 'الكل' || argsText === '@الكل' || argsText.startsWith('@الكل')) {
      await kickAllExceptAdminsAndBot(sock, chatId);
      if (isGuild) await reactWithEmoji(sock, chatId, msg, '🪦');
      return void await safeSend(sock, chatId, { text: '*🌙تم طرد الكل🌙*' }, msg);
    }
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '🪦');
    const mentioned = getMentionedJids(msg);
    if (!mentioned.length) return void await safeSend(sock, chatId, { text: '*يرجى منشن الشخص المطلوب*' }, msg);
    const targetJid = mentioned[0];
    const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
    await safeSend(sock, chatId, { text: `*🌙تم طرد @${targetTag}🌙*`, mentions: [targetJid] }, msg);
    await kickGroupMember(sock, chatId, targetJid);
    return;
  }

  if (text === '.حظر' || text.startsWith('.حظر ')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const mentioned = getMentionedJids(msg);
    if (mentioned.length > 0) {
      if (isGuild) await reactWithEmoji(sock, chatId, msg, '🔗');
      const targetJid = mentioned[0];
      const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
      setUserBannedFromGames(chatId, targetJid, true);
      return void await safeSend(sock, chatId, { text: `*🌙تم حظر @${targetTag} من الالعاب🌙*`, mentions: [targetJid] }, msg);
    }
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '⛓️');
    setGamesBanned(chatId, true);
    return void await safeSend(sock, chatId, { text: '*🌙تم حظر الالعاب🌙*' }, msg);
  }

  if (text === '.فك' || text.startsWith('.فك ')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '⛓️‍💥');
    const mentioned = getMentionedJids(msg);
    if (mentioned.length > 0) {
      const targetJid = mentioned[0];
      const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
      setUserBannedFromGames(chatId, targetJid, false);
      return void await safeSend(sock, chatId, { text: `*🌙تم فك حظر الالعاب عن @${targetTag}🌙*`, mentions: [targetJid] }, msg);
    }
    setGamesBanned(chatId, false);
    return void await safeSend(sock, chatId, { text: '*🌙تم فتح الالعاب🌙*' }, msg);
  }

  if (text.startsWith('.اشراف')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '👑');
    const mentioned = getMentionedJids(msg);
    if (!mentioned.length) return void await safeSend(sock, chatId, { text: '*يرجى منشن الشخص المطلوب*' }, msg);
    const targetJid = mentioned[0];
    const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
    await updateGroupAdminRole(sock, chatId, targetJid, 'promote');
    return void await safeSend(sock, chatId, { text: `*🌙تم اشراف @${targetTag}🌙*`, mentions: [targetJid] }, msg);
  }

  if (text.startsWith('.تنزيل')) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '🧢');
    const mentioned = getMentionedJids(msg);
    if (!mentioned.length) return void await safeSend(sock, chatId, { text: '*يرجى منشن الشخص المطلوب*' }, msg);
    const targetJid = mentioned[0];
    const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
    await updateGroupAdminRole(sock, chatId, targetJid, 'demote');
    return void await safeSend(sock, chatId, { text: `*🌙تم تنزيل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
  }

  if (text === '.تفكيك') {
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '✂️');
    if (!canPlayGamesInChat(chatId, msg, isFromMe, sock)) return void await safeSend(sock, chatId, { text: GAMES_BANNED_MESSAGE }, msg);
    const chosen = characters[Math.floor(Math.random() * characters.length)];
    activeGames.set(chatId, { type: 'tafkik', label: 'تفكيك', answer: formatSpaced(chosen), attempts: new Map(), onlyAdmin: false });
    return void await safeSend(sock, chatId, { text: `*🌙فكك الكلمة🌙*\n*🌙${chosen}🌙*` }, msg);
  }

  if (text === '.تركيب') {
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '📎');
    if (!canPlayGamesInChat(chatId, msg, isFromMe, sock)) return void await safeSend(sock, chatId, { text: GAMES_BANNED_MESSAGE }, msg);
    const chosen = characters[Math.floor(Math.random() * characters.length)];
    activeGames.set(chatId, { type: 'tarkib', label: 'تركيب', answer: chosen, attempts: new Map(), onlyAdmin: false });
    return void await safeSend(sock, chatId, { text: `*🌙ركب الكلمة🌙*\n*🌙${formatSpaced(chosen)}🌙*` }, msg);
  }

  if (text === '.اعلام') {
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '🏳');
    if (!canPlayGamesInChat(chatId, msg, isFromMe, sock)) return void await safeSend(sock, chatId, { text: GAMES_BANNED_MESSAGE }, msg);
    const chosenFlag = flagsList[Math.floor(Math.random() * flagsList.length)];
    activeGames.set(chatId, { type: 'flag', label: 'اعلام', answer: chosenFlag.name, attempts: new Map(), onlyAdmin: false });
    return void await safeSend(sock, chatId, { text: `*🌙ما هو هذا العلم🌙*\n*🌙${chosenFlag.flag}🌙*` }, msg);
  }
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
        const pairingPhone = process.env.PAIR_PHONE || '201126599973';
if (pairingPhone && !sock.authState?.creds?.registered) {
  setTimeout(async () => {
    try {
      const code = await sock.requestPairingCode(pairingPhone.replace(/\D/g, ''));
      console.log('=== PAIRING CODE ===', code);
    } catch (e) {
      console.log('PAIRING ERR:', e?.message || e);
    }
  }, 3000);
}

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update;
      if (qr) {
        console.log('\n=== SCAN QR CODE ===\n');
        qrcode.generate(qr, { small: true });
      }
      if (connection === 'close') {
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        console.log('CONNECTION CLOSED:', statusCode);
        if (statusCode === DisconnectReason.loggedOut) {
          isStarting = false;
          console.log('LOGGED OUT');
          return;
        }
        scheduleReconnect(statusCode === 428 ? 12000 : 6000);
      } else if (connection === 'open') {
        isStarting = false;
        console.log('CONNECTED');
      }
    });

        sock.ev.on('messages.upsert', async ({ messages }) => {
      if (!Array.isArray(messages)) return;
      for (const msg of messages) {
        console.log('[UPSERT_KEYS]', {
          keys: Object.keys(msg?.message || {}),
          quoted: Boolean(msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage),
          interactive: Boolean(msg?.message?.interactiveResponseMessage || msg?.message?.listResponseMessage)
        });

        console.log('[UPSERT_IN]', messages.map((m) => ({
  id: m?.key?.id,
  fromMe: Boolean(m?.key?.fromMe),
  remoteJid: m?.key?.remoteJid,
  participant: m?.key?.participant,
  text: m?.message?.conversation || m?.message?.extendedTextMessage?.text || '',
  hasInteractive: Boolean(m?.message?.interactiveResponseMessage || m?.message?.listResponseMessage),
})));

        if (!isNewMessage(msg)) {
  continue;
}

await handleIncomingMessage(sock, msg);
      }
    });
  
  } catch (err) {
    console.log('START ERROR:', err?.message || err);
    scheduleReconnect(5000);
  }
}

process.on('unhandledRejection', (err) => {
  const m = String(err?.message || err || '');
  if (m.includes('MessageCounterError') || m.includes('bad-request')) return;
  console.log('UNHANDLED REJECTION:', m);
});
process.on('uncaughtException', (err) => {
  const m = String(err?.message || err || '');
  if (m.includes('MessageCounterError') || m.includes('bad-request')) return;
  console.log('UNCAUGHT EXCEPTION:', m);
});
startBot();
