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
const maridModule = require('./marid');
const { handleSystemInfo } = require('./systemInfo');

// =====================================================
// =               اعدادات الصلاحيات والملفات          =
// =====================================================
const FOUNDER_ID = '201002707721';

const STRICT_ADMIN_NUMBERS = new Set([
  '201002707721',
  '201126599973',
  '201063533764',
  '261761747910732',
  '73169834647680'
]);

const OWNER_IDS = new Set([
  '201002707721',
  '261761747910732'
]);

const ADMIN_NUMBERS = new Set([
  '201002707721',
  '201126599973',
  '201063533764',
  '261761747910732',
  '73169834647680'
]);

const KICK_EXEMPT_NUMBERS = new Set([
  '201002707721',
  '201126599973',
  '201063599973',
  '261761747910732',
  '73169834647680',
  '201063533764'
]);

const ALLOWED_FOUNDER_SET = new Set([
  "201002707721", "261761747910732", "261761747910732@lid",
  "261761747910732@s.whatsapp.net", "201002707721@s.whatsapp.net"
]);

const ALLOWED_ADMIN_SET = new Set([
  "201002707721", "261761747910732", "73169834647680", "201063533764", "201126599973",
  "261761747910732@lid", "73169834647680@lid",
  "261761747910732@s.whatsapp.net", "73169834647680@s.whatsapp.net",
  "201063533764@s.whatsapp.net", "201126599973@s.whatsapp.net"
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
  if (rawNum === FOUNDER_ID) return PRIMARY_OWNER_KEY;
  if (rawNum === '201063533764') return '201063533764';
  if (rawNum === '201126599973') return '201126599973';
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
        warnings: [], wins: 0, avatarPath: null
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
if (!Array.isArray(db.extraFounders)) db.extraFounders = [];
if (!Array.isArray(db.extraAdmins)) db.extraAdmins = [];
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

db.linkedFounderLids = Array.isArray(db.linkedFounderLids)
  ? db.linkedFounderLids.filter((x) => ALLOWED_FOUNDER_SET.has(String(x || '').trim()))
  : [];
for (const fid of ["201002707721", "261761747910732", "261761747910732@lid", "261761747910732@s.whatsapp.net"]) {
  if (!db.linkedFounderLids.includes(fid)) db.linkedFounderLids.push(fid);
}
db.linkedAdminLids = Array.isArray(db.linkedAdminLids)
  ? db.linkedAdminLids.filter((x) => ALLOWED_ADMIN_SET.has(String(x || '').trim()))
  : [];
for (const aid of ["201002707721", "261761747910732", "73169834647680", "201063533764", "201126599973", "261761747910732@lid", "73169834647680@lid"]) {
  if (!db.linkedAdminLids.includes(aid)) db.linkedAdminLids.push(aid);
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
      warnings: [], wins: 0, avatarPath: null
    };
    savePersistentData();
  }
  const u = db.users[key];
  if (!Array.isArray(u.warnings)) u.warnings = [];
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
  "*🌙مارد—لعبة المارد (أكيناتور)🌙*",
  "*🌙شرح—شرح اي لعبة🌙*",
  "*🌙🧢اوامر للكل🧢🌙*",
  "*🌙اوامر—معرفة الاوامر🌙*",
  "*🌙بروفايل—فتح بروفايلك🌙*",
  "*🌙منح @شخص—منح شخص🌙*"
].join("\n");

const NEW_LUNAR_GAMES_LIST = [
  "_*🌙LUNAR MINIGAMES🌙*_",
  "_*🌙اعلام🌙*_",
  "_*🌙كتابة🌙*_",
  "_*🌙تفكيك🌙*_",
  "_*🌙تركيب🌙*_",
  "_*🌙سؤال🌙*_",
  "_*🌙مارد🌙*_",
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
  "الوصول يحتاج الي ثبات اكثر مما يحتاج السرعة",
  "من جد وجد، ومن زرع حصد",
  "العلم في الصغر كالنقش على الحجر",
  "خير الكلام ما قل ودل",
  "الصبر مفتاح الفرج",
  "من حفر حفرة لأخيه وقع فيها",
  "الوقت كالسيف إن لم تقطعه قطعك",
  "لا تؤجل عمل اليوم إلى الغد",
  "القناعة كنز لا يفنى",
  "من طلب العلا سهر الليالي",
  "الصديق وقت الضيق",
  "العقل السليم في الجسم السليم",
  "من شب على شيء شاب عليه",
  "خير جليس في الزمان كتاب",
  "اتق شر من أحسنت إليه",
  "الحرية أغلى ما في الوجود",
  "من راقب الناس مات هم",
  "العلم نور والجهل ظلام",
  "السكوت من ذهب",
  "من كثر كلامه كثر خطؤه",
  "خير الأمور أوسطها",
  "لا يلدغ المؤمن من جحر مرتين",
  "الجار قبل الدار",
  "من سار على الدرب وصل",
  "العجلة من الشيطان والتأني من الرحمن",
  "من عرف نفسه عرف رب",
  "الكلمة الطيبة صدقة",
  "من تواضع لله رفعه",
  "الحسد يأكل الحسنات كما تأكل النار الحطب",
  "من صبر ظفر",
  "الدنيا ساعة فاجعلها طاعة",
  "من طلب أخا بلا عيب بقي بلا أخ",
  "العلم بلا عمل كالشجر بلا ثمر",
  "من أطاع هواه ضل",
  "خير الناس أنفعهم للناس",
  "لا تحقرن من المعروف شيئا",
  "من زرع المعروف حصد الشكر",
  "الرفق ما كان في شيء إلا زانه",
  "من كتم سره ملك أمره",
  "العاقل من اتعظ بغيره",
  "من لم يشكر الناس لم يشكر الله",
  "الصدق منجاة والكذب مهلكة",
  "من حاسب نفسه ربح",
  "لا تؤذ جارك فيرث دارك",
  "من جالس العلماء وقر",
  "الغنى غنى النفس",
  "من أصلح سريرته أصلح الله علانيته",
  "خير الزاد التقوى",
  "من ترك شيئا لله عوضه الله خيرا منه",
  "العلم في الكبر كالكتابة على الماء",
  "من عاشر قوما صار منهم"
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
  const isGroup = Boolean(msg?.key?.remoteJid && String(msg.key.remoteJid).endsWith("@g.us"));
  if (isGroup) {
    return [...new Set([
      msg?.key?.participant,
      msg?.key?.participantPn,
      msg?.key?.participantLid,
      msg?.key?.senderPn
    ].filter(Boolean))];
  }
  if (msg?.key?.fromMe) {
    return [...new Set([
      sock?.user?.id,
      sock?.user?.lid,
      msg?.key?.participant,
      msg?.key?.participantPn
    ].filter(Boolean))];
  }
  return [...new Set([
    msg?.key?.participant,
    msg?.key?.participantPn,
    msg?.key?.participantLid,
    msg?.key?.remoteJid,
    msg?.key?.remoteJidAlt,
    msg?.key?.senderPn
  ].filter(Boolean))];
}

function getPrimarySenderJid(msg) {
  return msg?.key?.participant || msg?.key?.participantPn || msg?.key?.participantLid || msg?.key?.remoteJid || '';
}

function isFounderSender(sock, msg) {
  const candidates = getSenderCandidates(msg, sock);
  for (const id of candidates) {
    const num = normalizeId(id);
    if (num === FOUNDER_ID || id === FOUNDER_ID) return true;
  }
  return false;
}

async function isStrictFounder(sock, chatId, msg) {
  const role = await verifyRoleFromMentionOrReply(sock, chatId, msg);
  if (role === 'founder') return true;
  if (senderMatchesFounderWithLid(sock, msg)) return true;
  const nums = await collectSenderNumbers(sock, chatId, msg);
  return nums.has(FOUNDER_ONLY_NUMBER);
}

function getAuthState(sock, msg) {
  const candidates = getSenderCandidates(msg, sock);
  let isFromOwner = false;
  let isFromAdmin = false;

  for (const id of candidates) {
    const num = normalizeId(id);
    if (!num) continue;
    if (num === FOUNDER_ID || OWNER_IDS.has(num)) isFromOwner = true;
    if (STRICT_ADMIN_NUMBERS.has(num) || ADMIN_NUMBERS.has(num)) {
      isFromAdmin = true;
    }
  }

  return {
    isFromMe: Boolean(msg?.key?.fromMe),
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
  if (isPrimaryAdmin(msg, sock)) return true;
  return isSenderInIdSet(msg, getChatModSet(chatId), sock);
}

async function isStrictThreeAdmin(sock, chatId, msg) {
  if (await isStrictFounder(sock, chatId, msg)) {
    registerAdminIfMatched(msg, sock);
    return true;
  }
  const st = getAuthState(sock, msg);
  if (st.ok) {
    registerAdminIfMatched(msg, sock);
    return true;
  }
  const ids = getSenderCandidates(msg, sock);
  if (chatId && chatId.endsWith('@g.us') && sock?.groupMetadata) {
    const meta = await getCachedGroupMetadata(sock, chatId);
    if (meta) {
      const msgNums = new Set(ids.map(normalizeId).filter(Boolean));
      for (const p of meta?.participants || []) {
        const pIds = [p?.id, p?.jid, p?.lid, p?.phoneNumber].filter(Boolean);
        const pNums = pIds.map(normalizeId).filter(Boolean);
        if ((pIds.some((pid) => ids.includes(pid)) || pNums.some((pn) => msgNums.has(pn))) && pNums.some((pn) => STRICT_ADMIN_NUMBERS.has(pn))) {
          registerAdminIfMatched(msg, sock);
          return true;
        }
      }
    }
  }
  return false;
}

function canPlayGamesInChat(chatId, msg, isFromMe, sock) {
  const senderJid = getPrimarySenderJid(msg);
  if (isUserBannedFromGames(chatId, senderJid)) return false;
  if (areGamesBanned(chatId)) {
    return false;
  }
  return true;
}
function shouldCountWinForSender(chatId, msg, isFromMe, sock) {
  if (isGlobalWinLocked(chatId)) return false;
  if (isFromMe || isAuthorizedMod(chatId, msg, sock)) {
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
      ...(Array.isArray(db.extraAdmins) ? db.extraAdmins : []),
      ...(Array.isArray(db.extraFounders) ? db.extraFounders : []),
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

function getSwitchSessionKey(chatId, _senderJid) {
  return String(chatId || "");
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
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + encodeURIComponent(apiKey),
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

function isAiModeEnabled(_profile, chatId, _senderJid) {
  if (!chatId) return false;
  return Boolean(getActiveSwitchSession(chatId, null)?.active);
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
  if (!canPlayGamesInChat(chatId, msg, isFromMe, sock)) return true;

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

const LUNAR_FALLBACK_GEMINI_KEY = "AQ.Ab8RN6LLlFK0RiptbOpycf7svhaMaNG4i38S6_9LIXFU8bNPDQ";

async function lunarDeepTranscribe(audioBuf, lang = "ar-EG") {
  if (!Buffer.isBuffer(audioBuf) || !audioBuf.length) return null;
  const wavBuf = typeof lunarConvertAudio === "function"
    ? lunarConvertAudio(audioBuf, "ogg", "wav", ["-ar", "16000", "-ac", "1", "-f", "wav"])
    : null;

  const keys = [
    process.env.GEMINI_API_KEY,
    process.env.GOOGLE_API_KEY,
    process.env.GROQ_API_KEY,
    LUNAR_FALLBACK_GEMINI_KEY
  ].filter(Boolean);

  const models = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"];

  for (const k of keys) {
    if (String(k).startsWith("gsk_")) {
      try {
        const fd = new FormData();
        const blob = new Blob([wavBuf || audioBuf], { type: wavBuf ? "audio/wav" : "audio/ogg" });
        fd.append("file", blob, wavBuf ? "voice.wav" : "voice.ogg");
        fd.append("model", "whisper-large-v3-turbo");
        fd.append("language", "ar");
        const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
          method: "POST",
          headers: { Authorization: "Bearer " + k },
          body: fd
        });
        if (res.ok) {
          const j = await res.json();
          if (j?.text && String(j.text).trim()) return String(j.text).trim();
        }
      } catch (e) {
        console.log("GROQ STT ERR:", e?.message || e);
      }
    } else {
      const b64 = (wavBuf || audioBuf).toString("base64");
      const mime = wavBuf ? "audio/wav" : "audio/ogg";
      for (const mName of models) {
        try {
          const rTry = await fetch(
            "https://generativelanguage.googleapis.com/v1beta/models/" + mName + ":generateContent?key=" + encodeURIComponent(k),
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                contents: [{
                  parts: [
                    { text: "فرّغ هذا المقطع الصوتي إلى نص عربي واضح فقط بدون أي مقدمات." },
                    { inlineData: { mimeType: mime, data: b64 } }
                  ]
                }]
              })
            }
          );
          if (rTry.ok) {
            const j = await rTry.json();
            const t = j?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
            if (t) return t;
          } else {
            const errTxt = await rTry.text().catch(() => "");
            console.log("GEMINI STT [" + mName + "] STATUS:", rTry.status, errTxt.slice(0, 140));
          }
        } catch (e) {
          console.log("GEMINI STT ERR [" + mName + "]:", e?.message || e);
        }
      }
    }
  }

  if (wavBuf && wavBuf.length > 44) {
    const pcm = wavBuf.subarray(44);
    for (const loc of [lang, "ar-EG", "ar-SA", "ar"]) {
      try {
        const url = "https://www.google.com/speech-api/v2/recognize?client=chromium&lang=" + encodeURIComponent(loc) + "&maxResults=1";
        const res = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "audio/l16; rate=16000; channels=1",
            "User-Agent": "Mozilla/5.0"
          },
          body: pcm
        });
        const txt = await res.text();
        if (!res.ok) {
          console.log("GOOGLE STT STATUS (" + loc + "):", res.status, txt.slice(0, 120));
          continue;
        }
        for (const line of txt.split("\n")) {
          const tr = line.trim();
          if (!tr) continue;
          try {
            const obj = JSON.parse(tr);
            const hyp = obj?.result?.[0]?.alternative?.[0]?.transcript;
            if (hyp && hyp.trim()) return hyp.trim();
          } catch (_) {}
        }
      } catch (e) {
        console.log("GOOGLE STT ERR (" + loc + "):", e?.message || e);
      }
    }
  }

  return null;
}

async function synthesizeTextToSpeechBuffer(textToSpeak) {
  const cleanText = String(textToSpeak || '').trim();
  if (!cleanText) return null;

  const stamp = Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  const outMp3 = path.join(MEDIA_TEMP_DIR, stamp + '_tts.mp3');

  try {
    const escapedText = cleanText.replace(/'/g, "'\\''");
    await runCommand('sh', ['-c', `gtts-cli '${escapedText}' --lang ar --output '${outMp3}'`], 25000);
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
  "*⚠️تحويل⚠️*",
  "*⚠️ملف⚠️*",
  "*⚠️اضافة ملف⚠️*",
  "*⚠️ازالة ملف⚠️*",
  "*⚠️تعديل ملف⚠️*"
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

const LUNAR_STT_KEY = "AQ.Ab8RN6LLlFK0RiptbOpycf7svhaMaNG4i38S6_9LIXFU8bNPDQ";

async function lunarForceVoiceToText(sock, chatId, msg) {
  const ctx = typeof getContextInfo === "function" ? getContextInfo(msg) : null;
  const qm = ctx?.quotedMessage;
  if (!qm) return false;

  const audioObj = qm.audioMessage || qm.pttMessage || null;
  if (!audioObj) return false;

  try {
    const stream = await downloadContentFromMessage(audioObj, "audio");
    const chunks = [];
    for await (const c of stream) {
      chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c));
    }
    const audioBuf = Buffer.concat(chunks);
    if (!audioBuf.length) {
      await safeSend(sock, chatId, { text: "*🌙الملف الصوتي فارغ🌙*" }, msg);
      return true;
    }

    const wavBuf = typeof lunarConvertAudio === "function"
      ? lunarConvertAudio(audioBuf, "ogg", "wav", ["-ar", "16000", "-ac", "1", "-f", "wav"])
      : null;

    const payloadBuf = wavBuf || audioBuf;
    const payloadMime = wavBuf ? "audio/wav" : (String(audioObj.mimetype || "audio/ogg").split(";")[0].trim() || "audio/ogg");
    const b64 = payloadBuf.toString("base64");

    const keys = [
      process.env.GEMINI_API_KEY,
      process.env.GOOGLE_API_KEY,
      LUNAR_STT_KEY
    ].filter(Boolean);

    const models = ["gemini-2.5-flash", "gemini-2.0-flash"];
    let lastErr = "no_response";

    for (const k of keys) {
      for (const m of models) {
        try {
          const r = await fetch(
            "https://generativelanguage.googleapis.com/v1beta/models/" + m + ":generateContent?key=" + encodeURIComponent(k),
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                contents: [{
                  role: "user",
                  parts: [
                    { text: "فرّغ الكلام المنطوق في هذا الصوت فقط بدون أي إضافات." },
                    { inlineData: { mimeType: payloadMime, data: b64 } }
                  ]
                }]
              })
            }
          );
          const rawTxt = await r.text().catch(() => "");
          if (!r.ok) {
            lastErr = m + " [" + r.status + "]: " + rawTxt.slice(0, 120);
            console.log("[FORCE_STT_ERR]", lastErr);
            continue;
          }
          const parsed = JSON.parse(rawTxt);
          const outText = parsed?.candidates?.[0]?.content?.parts?.map((p) => p?.text || "").join("").trim();
          if (outText) {
            await safeSend(sock, chatId, { text: "*🌙" + outText + "🌙*" }, msg);
            await safeSend(sock, chatId, { text: "*🌙تم تحويل ال[صوت] الى [نص]🌙*" }, msg);
            return true;
          }
          lastErr = m + ": empty_transcript";
        } catch (err) {
          lastErr = m + " exc: " + (err?.message || err);
          console.log("[FORCE_STT_EXC]", lastErr);
        }
      }
    }

    await safeSend(sock, chatId, { text: "*🌙تعذر التفريغ: " + String(lastErr || "").replace(/\*/g, "") + "🌙*" }, msg);
    return true;
  } catch (e) {
    console.log("[FORCE_STT_DL_ERR]", e?.message || e);
    await safeSend(sock, chatId, { text: "*🌙تعذر تحميل المقطع الصوتي🌙*" }, msg);
    return true;
  }
}

async function executeSecretSuiteAction(sock, chatId, msg, text) {
  const t = String(text || '').trim();
  const isSecretSuiteCmd =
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
    t === '.تعديل ملف' || t.startsWith('.تعديل ملف ');

  if (!isSecretSuiteCmd) return false;

  const allowedFounder = await isStrictFounder(sock, chatId, msg);
  if (!allowedFounder) {
    await reactWithEmoji(sock, chatId, msg, '⚠️');
    await safeSend(sock, chatId, { text: FOUNDER_ONLY_MESSAGE }, msg);
    return true;
  }
  const senderJid = msg?.key?.fromMe ? (sock.user?.id || getPrimarySenderJid(msg)) : getPrimarySenderJid(msg);

  // 1. قفل الفوز
  if (t === '.قفل الفوز') {
    await reactWithEmoji(sock, chatId, msg, '🔒');
    setGlobalWinLocked(chatId, true);
    setAdminWinEnabled(chatId, false);
    await safeSend(sock, chatId, { text: '*🌙تم قفل احتساب الفوز للكل🌙*' }, msg);
    return true;
  }

  // 2. فتح الفوز
  if (t === '.فتح الفوز') {
    await reactWithEmoji(sock, chatId, msg, '🔓');
    setGlobalWinLocked(chatId, false);
    setAdminWinEnabled(chatId, true);
    await safeSend(sock, chatId, { text: '*🌙تم فتح احتساب الفوز للكل🌙*' }, msg);
    return true;
  }

  // 3. اضافة فوز
  if (t === '.اضافة فوز' || t.startsWith('.اضافة فوز ')) {
    await reactWithEmoji(sock, chatId, msg, '🏆');
    const amount = extractNumberBeforeMention(t, '.اضافة فوز') ?? 1;
    const targetJid = extractMentionedOrSenderTarget(msg, senderJid);
    const targetTag = normalizeId(targetJid) || String(targetJid || '').split('@')[0];
    const prof = getUserProfile(targetJid);
    prof.wins = Number(prof.wins || 0) + amount;
    savePersistentData();
    await safeSend(sock, chatId, { text: `*🌙تم اضافة فوز ل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
    return true;
  }

  // 4. خصم فوز
  if (t === '.خصم فوز' || t.startsWith('.خصم فوز ')) {
    await reactWithEmoji(sock, chatId, msg, '🏆');
    const amount = extractNumberBeforeMention(t, '.خصم فوز') ?? 1;
    const targetJid = extractMentionedOrSenderTarget(msg, senderJid);
    const targetTag = normalizeId(targetJid) || String(targetJid || '').split('@')[0];
    const prof = getUserProfile(targetJid);
    prof.wins = Math.max(0, Number(prof.wins || 0) - amount);
    savePersistentData();
    await safeSend(sock, chatId, { text: `*🌙تم خصم فوز من @${targetTag}🌙*`, mentions: [targetJid] }, msg);
    return true;
  }

  // 5. اضافة ستريك
  if (t === '.اضافة ستريك' || t.startsWith('.اضافة ستريك ')) {
    await reactWithEmoji(sock, chatId, msg, '🔥');
    const amount = extractNumberBeforeMention(t, '.اضافة ستريك') ?? 1;
    const targetJid = extractMentionedOrSenderTarget(msg, senderJid);
    const targetTag = normalizeId(targetJid) || String(targetJid || '').split('@')[0];
    const prof = getUserProfile(targetJid);
    prof.streak = Number(prof.streak || 0) + amount;
    savePersistentData();
    await safeSend(sock, chatId, { text: `*🌙تم اضافة ستريك ل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
    return true;
  }

  // 6. خصم ستريك
  if (t === '.خصم ستريك' || t.startsWith('.خصم ستريك ')) {
    await reactWithEmoji(sock, chatId, msg, '🔥');
    const amount = extractNumberBeforeMention(t, '.خصم ستريك') ?? 1;
    const targetJid = extractMentionedOrSenderTarget(msg, senderJid);
    const targetTag = normalizeId(targetJid) || String(targetJid || '').split('@')[0];
    const prof = getUserProfile(targetJid);
    prof.streak = Math.max(0, Number(prof.streak || 0) - amount);
    savePersistentData();
    await safeSend(sock, chatId, { text: `*🌙تم خصم ستريك من @${targetTag}🌙*`, mentions: [targetJid] }, msg);
    return true;
  }

  // 7. تفعيل مانع روابط
  if (t === '.تفعيل مانع روابط') {
    await reactWithEmoji(sock, chatId, msg, '⛓️');
    setAntiLinkEnabled(chatId, true);
    await safeSend(sock, chatId, { text: '*🌙تم تفعيل مانع الروابط🌙*' }, msg);
    return true;
  }

  // 8. ايقاف مانع الروابط
  if (t === '.ايقاف مانع الروابط') {
    await reactWithEmoji(sock, chatId, msg, '⛓️‍💥');
    setAntiLinkEnabled(chatId, false);
    await safeSend(sock, chatId, { text: '*🌙تم ايقاف مانع الروابط🌙*' }, msg);
    return true;
  }

  // 9. المحذوفات
  if (t === '.المحذوفات') {
    await reactWithEmoji(sock, chatId, msg, '🗑');
    const list = Array.isArray(deletedMessagesStore.get(chatId))
      ? deletedMessagesStore.get(chatId).slice(-100)
      : [];
    const lines = [
      '*🌙Lunar Deleted🌙*',
      ...(list.length
        ? list.map((item) => '*🌙' + String(item?.text || '').replace(/\*/g, '') + '🌙*')
        : ['*🌙لا توجد رسائل محذوفة مسجلة بعد🌙*']),
      '*🌙Lunar Deleted🌙*'
    ];
    await safeSend(sock, chatId, { text: lines.join('\n') }, msg);
    return true;
  }

  // 10. تحويل
  if (t === '.تحويل' || t.startsWith('.تحويل ')) {
    if (await lunarForceVoiceToText(sock, chatId, msg)) return true;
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
        const transcript = await lunarAudioToText(Buffer.concat(chunks), audioObj.mimetype);
        if (!transcript) {
          await safeSend(sock, chatId, { text: '*🌙تعذر تفريغ الصوت حالياً؛ تأكد من وضوح المقطع الصوتي أو أضف GEMINI_API_KEY في بيئة التشغيل لتفريغ أدق🌙*' }, msg);
          return true;
        }
        await safeSend(sock, chatId, { text: `*🌙${transcript}🌙*` }, msg);
        await safeSend(sock, chatId, { text: '*🌙تم تحويل ال[صوت] الى [نص]🌙*' }, msg);
      } catch (_) {
        await safeSend(sock, chatId, { text: '*🌙تعذر تفريغ الصوت إلى نص حالياً🌙*' }, msg);
      }
      return true;
    }

    const qTxt = (typeof quotedTxt === "string") ? quotedTxt : "";
    const rawA = (typeof arg === "string") ? arg.trim() : "";
    const textToConvert = (rawA && rawA !== "نص") ? rawA.split("نص").join("").trim() : qTxt;
    if (!textToConvert) {
      await safeSend(sock, chatId, { text: '*🌙اكتب النص بعد .تحويل أو رد على نص لتحويله إلى فويس🌙*' }, msg);
      return true;
    }

    const voiceBuf = await lunarTextToVoice(textToConvert, "ar");
    if (!voiceBuf) {
      await safeSend(sock, chatId, { text: '*🌙تعذر تحويل النص إلى صوت حالياً🌙*' }, msg);
      return true;
    }
    const isOgg = voiceBuf.subarray(0, 4).toString("utf8") === "OggS";
    await safeSend(sock, chatId, {
      audio: voiceBuf,
      mimetype: isOgg ? "audio/ogg; codecs=opus" : "audio/mpeg",
      ptt: true
    }, msg);
    await safeSend(sock, chatId, { text: '*🌙تم تحويل ال[نص] الى [صوت]🌙*' }, msg);
    return true;
  }

  // 11. ملف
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

  // 12. اضافة ملف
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

  // 13. ازالة ملف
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

  // 14. تعديل ملف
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

  if (!(await isStrictFounder(sock, chatId, msg))) {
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
  if (!(await isStrictFounder(sock, chatId, msg))) return false;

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

const { spawnSync } = require("child_process");

function hasFfmpegBin() {
  try {
    const r = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" });
    return r.status === 0;
  } catch (_) {
    return false;
  }
}

function bufferToOpusOgg(inputBuf, inputExt = "mp3") {
  if (!Buffer.isBuffer(inputBuf) || !inputBuf.length) return null;
  if (!hasFfmpegBin()) return null;
  const fsTmp = require("fs");
  const osTmp = require("os");
  const pathTmp = require("path");
  const id = Date.now() + "_" + Math.random().toString(36).slice(2, 7);
  const inPath = pathTmp.join(osTmp.tmpdir(), "lunar_in_" + id + "." + inputExt);
  const outPath = pathTmp.join(osTmp.tmpdir(), "lunar_out_" + id + ".ogg");
  try {
    fsTmp.writeFileSync(inPath, inputBuf);
    const res = spawnSync(
      "ffmpeg",
      ["-y", "-i", inPath, "-c:a", "libopus", "-b:a", "48k", "-vbr", "on", "-application", "voip", outPath],
      { stdio: "ignore", timeout: 25000 }
    );
    if (res.status === 0 && fsTmp.existsSync(outPath)) {
      const outBuf = fsTmp.readFileSync(outPath);
      if (outBuf.length > 100) return outBuf;
    }
  } catch (_) {
  } finally {
    try { if (fsTmp.existsSync(inPath)) fsTmp.unlinkSync(inPath); } catch (_) {}
    try { if (fsTmp.existsSync(outPath)) fsTmp.unlinkSync(outPath); } catch (_) {}
  }
  return null;
}

async function fetchGoogleTtsBuffer(text, lang = "ar") {
  const cleanText = String(text || "").trim().slice(0, 200);
  if (!cleanText) return null;
  const urls = [
    "https://translate.google.com/translate_tts?ie=UTF-8&q=" + encodeURIComponent(cleanText) + "&tl=" + encodeURIComponent(lang) + "&client=tw-ob",
    "https://translate.google.com/translate_tts?ie=UTF-8&q=" + encodeURIComponent(cleanText) + "&tl=ar&client=gtx"
  ];
  for (const u of urls) {
    try {
      const res = await fetch(u, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        }
      });
      if (res.ok) {
        const ab = await res.arrayBuffer();
        const buf = Buffer.from(ab);
        if (buf.length > 200) return buf;
      }
    } catch (_) {}
  }
  return null;
}

const lunarOs = require("os");
const lunarPath = require("path");
const { spawnSync: lunarSpawnSync } = require("child_process");

function lunarConvertAudio(inputBuf, inExt, outExt, extraArgs) {
  if (!Buffer.isBuffer(inputBuf) || !inputBuf.length) return null;
  const stamp = Date.now() + "_" + Math.random().toString(36).slice(2, 8);
  const inFile = lunarPath.join(lunarOs.tmpdir(), "lunar_in_" + stamp + "." + inExt);
  const outFile = lunarPath.join(lunarOs.tmpdir(), "lunar_out_" + stamp + "." + outExt);
  try {
    fs.writeFileSync(inFile, inputBuf);
    const res = lunarSpawnSync("ffmpeg", ["-y", "-i", inFile, ...extraArgs, outFile], {
      stdio: "ignore",
      timeout: 25000
    });
    if (res.status === 0 && fs.existsSync(outFile)) {
      const out = fs.readFileSync(outFile);
      if (out.length > 80) return out;
    }
  } catch (_) {
  } finally {
    try { if (fs.existsSync(inFile)) fs.unlinkSync(inFile); } catch (_) {}
    try { if (fs.existsSync(outFile)) fs.unlinkSync(outFile); } catch (_) {}
  }
  return null;
}

async function lunarTextToVoice(text, lang = "ar") {
  const clean = String(text || "").trim();
  if (!clean) return null;
  const parts = clean.match(/.{1,170}(\s+|$)/g) || [clean.slice(0, 170)];
  const mp3List = [];

  for (const part of parts.slice(0, 4)) {
    const q = String(part || "").trim();
    if (!q) continue;
    const urls = [
      "https://translate.google.com/translate_tts?ie=UTF-8&q=" + encodeURIComponent(q) + "&tl=" + encodeURIComponent(lang) + "&client=tw-ob",
      "https://translate.google.com/translate_tts?ie=UTF-8&q=" + encodeURIComponent(q) + "&tl=ar&client=gtx"
    ];
    for (const u of urls) {
      try {
        const r = await fetch(u, {
          headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36" }
        });
        if (r.ok) {
          const buf = Buffer.from(await r.arrayBuffer());
          if (buf.length > 150) {
            mp3List.push(buf);
            break;
          }
        }
      } catch (_) {}
    }
  }

  if (!mp3List.length) return null;
  const mergedMp3 = Buffer.concat(mp3List);
  const oggBuf = lunarConvertAudio(mergedMp3, "mp3", "ogg", [
    "-c:a", "libopus",
    "-b:a", "48k",
    "-ar", "48000",
    "-ac", "1"
  ]);
  return oggBuf || mergedMp3;
}

async function lunarGetQuotedAudio(msg) {
  const ctx = typeof getContextInfo === "function" ? getContextInfo(msg) : null;
  const qm = ctx?.quotedMessage;
  if (!qm) return null;
  const am = qm.audioMessage || qm.pttMessage || null;
  if (!am) return null;
  try {
    const stream = await downloadContentFromMessage(am, "audio");
    const chunks = [];
    for await (const c of stream) {
      chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c));
    }
    const buf = Buffer.concat(chunks);
    return buf.length ? buf : null;
  } catch (_) {
    return null;
  }
}

async function lunarAudioToText(audioBuf, lang = "ar-EG") {
  if (!Buffer.isBuffer(audioBuf) || !audioBuf.length) return null;
  const wavBuf = lunarConvertAudio(audioBuf, "ogg", "wav", [
    "-ar", "16000",
    "-ac", "1",
    "-f", "wav"
  ]);

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
  if (apiKey) {
    try {
      const b64 = (wavBuf || audioBuf).toString("base64");
      const mime = wavBuf ? "audio/wav" : "audio/ogg";
      const res = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(apiKey),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{
              parts: [
                { text: "فرّغ هذا الصوت إلى نص عربي واضح فقط بدون أي تعليق." },
                { inlineData: { mimeType: mime, data: b64 } }
              ]
            }]
          })
        }
      );
      if (res.ok) {
        const j = await res.json();
        const t = j?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (t) return t;
      }
    } catch (_) {}
  }

  if (wavBuf && wavBuf.length > 44) {
    try {
      const res = await fetch(
        "https://www.google.com/speech-api/v2/recognize?client=chromium&lang=" + encodeURIComponent(lang) + "&maxResults=1",
        {
          method: "POST",
          headers: {
            "Content-Type": "audio/l16; rate=16000; channels=1",
            "User-Agent": "Mozilla/5.0"
          },
          body: wavBuf.subarray(44)
        }
      );
      if (res.ok) {
        const txt = await res.text();
        for (const line of txt.split("\n")) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          try {
            const obj = JSON.parse(trimmed);
            const hyp = obj?.result?.[0]?.alternative?.[0]?.transcript;
            if (hyp && hyp.trim()) return hyp.trim();
          } catch (_) {}
        }
      }
    } catch (_) {}
  }

  return null;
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
      "كتابة": "*🌙شرح كتابة: تظهر حكمة عشوائية واول واحد يكتبها يفوز🌙*",
      "مارد": "*🌙شرح مارد: فكر في شخصية وأجب على أسئلة المارد بالأزرار أو بالأرقام (1-5) حتى يخمنها🌙*"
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
          guides["كتابة"],
          guides["مارد"]
        ].join("\n")
      }, msg);
    }
    return true;
  }

  if (text === ".شرح كتابة") {
    await safeSend(sock, chatId, { text: "*🌙شرح كتابة: تظهر حكمة عشوائية واول واحد يكتبها يفوز🌙*" }, msg);
    return true;
  }
  if (text === ".شرح سؤال") {
    await safeSend(sock, chatId, { text: "*🌙شرح سؤال: تظهر فزورة عشوائية اول واحد يجيب الاجابة الفائز🌙*" }, msg);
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

const FOUNDER_ONLY_NUMBER = '201002707721';
const STRICT_THREE_ADMINS = new Set([
  '201002707721',
  '201063533764',
  '201126599973',
  '261761747910732',
  '73169834647680'
]);

const FOUNDER_AND_SECRET_PREFIXES = [
  '.سيكرت', '.سكريت',
  '.تعيين باس', '.ازالة الباس',
  '.تعيين اجابة', '.تعيين سؤال',
  '.ازالة سؤال', '.إزالة سؤال',
  '.قفل الفوز', '.فتح الفوز',
  '.اضافة فوز', '.خصم فوز',
  '.اضافة ستريك', '.خصم ستريك',
  '.تفعيل مانع روابط', '.ايقاف مانع الروابط',
  '.المحذوفات', '.تحويل',
  '.ملف', '.اضافة ملف',
  '.ازالة ملف', '.تعديل ملف'
];

const ADMIN_SUITE_PREFIXES = [
  '.تست', '.فلوس', '.خصم',
  '.حظر', '.فك', '.اشراف',
  '.تنزيل', '.ايقاف', '.تشغيل',
  '.صورة بوت', '.صورة', '.لقب',
  '.انذار', '.خصم انذار', '.طرد',
  '.رتبة', '.بروفايل', '.القاب',
  '.فتح', '.قفل', '.منشن',
  '.اغنية', '.صور', '.سويتش',
  '.مود'
];

function matchesCommandPrefix(cmdText, prefixes) {
  const t = String(cmdText || '').trim();
  if (!t) return false;
  return prefixes.some((p) => t === p || t.startsWith(p + ' ') || t.startsWith(p + '\n'));
}

function getLinkedFounderLids() {
  if (!Array.isArray(db.linkedFounderLids)) db.linkedFounderLids = [];
  return new Set(db.linkedFounderLids.map((x) => String(x || '').trim()).filter(Boolean));
}

function linkCurrentSenderToFounder(sock, msg) {
  if (!Array.isArray(db.linkedFounderLids)) db.linkedFounderLids = [];
  const rawCands = [
    msg?.key?.participant,
    msg?.key?.participantPn,
    msg?.key?.participantLid,
    msg?.key?.senderPn,
    msg?.key?.remoteJid,
    msg?.key?.remoteJidAlt,
    sock?.user?.id,
    sock?.user?.lid
  ].filter(Boolean);
  let added = false;
  for (const c of rawCands) {
    const str = String(c).trim();
    const digits = normalizeId(str);
    if (digits && digits !== FOUNDER_ID && digits.length >= 10) {
      if (!db.linkedFounderLids.includes(str)) {
        db.linkedFounderLids.push(str);
        added = true;
      }
      if (!db.linkedFounderLids.includes(digits)) {
        db.linkedFounderLids.push(digits);
        added = true;
      }
    }
  }
  if (added) savePersistentData();
}

function senderMatchesFounderWithLid(sock, msg) {
  const linked = getLinkedFounderLids();
  const cands = [
    msg?.key?.participant,
    msg?.key?.participantPn,
    msg?.key?.participantLid,
    msg?.key?.senderPn,
    msg?.key?.remoteJid,
    msg?.key?.remoteJidAlt,
    sock?.user?.id,
    sock?.user?.lid
  ].filter(Boolean);

  for (const c of cands) {
    const str = String(c).trim();
    const num = normalizeId(str);
    if (num === FOUNDER_ID || str === FOUNDER_ID) return true;
    if (linked.has(str) || (num && linked.has(num))) return true;
  }
  return false;
}

function getLinkedAdminLids() {
  if (!Array.isArray(db.linkedAdminLids)) db.linkedAdminLids = [];
  return new Set(db.linkedAdminLids.map((x) => String(x || '').trim()).filter(Boolean));
}

function linkIdentityToRole(rawIds, role) {
  if (!Array.isArray(db.linkedFounderLids)) db.linkedFounderLids = [];
  if (!Array.isArray(db.linkedAdminLids)) db.linkedAdminLids = [];
  let changed = false;

  const list = Array.isArray(rawIds) ? rawIds : [rawIds];
  for (const item of list) {
    const str = String(item || '').trim();
    if (!str) continue;
    const digits = normalizeId(str);
    const candidates = [str, digits].filter((v) => v && v.length >= 6);

    if (role === 'founder') {
      for (const c of candidates) {
        if (!db.linkedFounderLids.includes(c)) {
          db.linkedFounderLids.push(c);
          changed = true;
        }
        if (!db.linkedAdminLids.includes(c)) {
          db.linkedAdminLids.push(c);
          changed = true;
        }
      }
    } else if (role === 'admin') {
      for (const c of candidates) {
        if (!db.linkedAdminLids.includes(c)) {
          db.linkedAdminLids.push(c);
          changed = true;
        }
      }
    }
  }

  if (changed) savePersistentData();
}

async function verifyRoleFromMentionOrReply(sock, chatId, msg) {
  if (senderMatchesFounderWithLid(sock, msg)) return 'founder';
  const nums = await collectSenderNumbers(sock, chatId, msg);
  if (nums.has(FOUNDER_ONLY_NUMBER)) return 'founder';
  if ([...STRICT_THREE_ADMINS].some((adm) => nums.has(adm))) return 'admin';
  return null;
}

function isSenderVerifiedAdminOrFounder(sock, msg) {
  const founderSet = getLinkedFounderLids();
  const adminSet = getLinkedAdminLids();
  const cands = [
    ...getSenderCandidates(msg, sock),
    sock?.user?.id,
    sock?.user?.lid
  ].filter(Boolean);

  for (const c of cands) {
    const str = String(c).trim();
    const num = normalizeId(str);
    if (
      num === FOUNDER_ONLY_NUMBER ||
      str === FOUNDER_ONLY_NUMBER ||
      STRICT_THREE_ADMINS.has(num) ||
      founderSet.has(str) ||
      (num && founderSet.has(num)) ||
      adminSet.has(str) ||
      (num && adminSet.has(num))
    ) {
      return true;
    }
  }
  return false;
}

async function collectSenderNumbers(sock, chatId, msg) {
  const nums = new Set();
  await verifyRoleFromMentionOrReply(sock, chatId, msg);

  if (senderMatchesFounderWithLid(sock, msg)) {
    nums.add(FOUNDER_ONLY_NUMBER);
    if (msg?.key?.fromMe) linkCurrentSenderToFounder(sock, msg);
  }

  const adminLids = getLinkedAdminLids();
  const candidates = getSenderCandidates(msg, sock);

  for (const c of candidates) {
    const str = String(c || '').trim();
    const n = normalizeId(str);
    if (n) nums.add(n);
    if (adminLids.has(str) || (n && adminLids.has(n))) {
      nums.add('201063533764');
    }
  }

  if (msg?.key?.fromMe && sock?.user) {
    for (const uId of [sock.user.id, sock.user.lid]) {
      const n = normalizeId(uId);
      if (n) nums.add(n);
    }
  }

  if (chatId && String(chatId).endsWith('@g.us') && sock?.groupMetadata) {
    const meta = await getCachedGroupMetadata(sock, chatId);
    if (meta && Array.isArray(meta.participants)) {
      const candSet = new Set(candidates.map((x) => String(x || '').trim()).filter(Boolean));
      for (const p of meta.participants) {
        const pIds = [p?.id, p?.jid, p?.lid, p?.phoneNumber].map((x) => String(x || '').trim()).filter(Boolean);
        const pNums = pIds.map(normalizeId).filter(Boolean);
        const matched = pIds.some((pid) => candSet.has(pid)) || pNums.some((pn) => nums.has(pn));
        if (matched) {
          for (const pn of pNums) nums.add(pn);
        }
      }
    }
  }

  return nums;
}

async function enforceStrictCommandGate(sock, chatId, msg, rawText) {
  const t = String(rawText || '').trim();
  if (!t.startsWith('.')) return false;

  const isFounderOrSecret = matchesCommandPrefix(t, FOUNDER_AND_SECRET_PREFIXES);
  const isAdminCmd = matchesCommandPrefix(t, ADMIN_SUITE_PREFIXES);
  if (!isFounderOrSecret && !isAdminCmd) return false;

  const senderNums = await collectSenderNumbers(sock, chatId, msg);

  if (isFounderOrSecret) {
    if (senderNums.has(FOUNDER_ONLY_NUMBER) || senderMatchesFounderWithLid(sock, msg)) {
      return false;
    }
    await safeSend(sock, chatId, { text: FOUNDER_ONLY_MESSAGE }, msg);
    return true;
  }

  if (isAdminCmd) {
    const hasAdminAccess = [...STRICT_THREE_ADMINS].some((adm) => senderNums.has(adm)) || senderMatchesFounderWithLid(sock, msg);
    if (hasAdminAccess) {
      return false;
    }
    await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    return true;
  }

  return false;
}

async function handleIncomingMessage(sock, msg) {
  if (!msg || !msg.message || !msg.key?.id) return;

  const msgId = msg.key.id;
  if (processedIds.has(msgId)) return;
  processedIds.add(msgId);
  if (processedIds.size > 1500) processedIds.delete(processedIds.values().next().value);

  const chatId = msg.key.remoteJid;
  if (!chatId || chatId.endsWith('@newsletter')) return;

  const rawMsgObj = unwrapMessage(msg?.message) || {};
  const interactiveId =
    rawMsgObj?.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson
      ? (() => { try { return JSON.parse(rawMsgObj.interactiveResponseMessage.nativeFlowResponseMessage.paramsJson)?.id || ''; } catch (_) { return ''; } })()
      : (rawMsgObj?.buttonsResponseMessage?.selectedButtonId || rawMsgObj?.templateButtonReplyMessage?.selectedId || '');
  const text = getMessageText(msg) || interactiveId;
  if (!text) return;

  if (text.startsWith("__DELETE__::")) {
    const deletedTargetId = text.slice("__DELETE__::".length).trim();
    recordDeletedMessage(chatId, deletedTargetId);
    return;
  }

  recordIncomingMessageForDeleteLog(chatId, msg, text);

  if (isBotOwnReply(msg, text)) return;

  const auth = getAuthState(sock, msg);
  const isFromMe = auth.isFromMe;
  const senderJid = isFromMe ? (sock.user?.id || getPrimarySenderJid(msg)) : getPrimarySenderJid(msg);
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
    if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    setChatMuted(chatId, false);
    await reactWithEmoji(sock, chatId, msg, '▶️');
    return void await safeSend(sock, chatId, { text: '*🌙تم تشغيل البوت🌙*' }, msg);
  }

  if (text === '.ايقاف') {
    if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    setChatMuted(chatId, true);
    await reactWithEmoji(sock, chatId, msg, '⏸');
    return void await safeSend(sock, chatId, { text: '*🌙تم ايقاف البوت🌙*' }, msg);
  }

  if (isChatMuted(chatId)) return;

  if (await enforceStrictCommandGate(sock, chatId, msg, text)) {
    return;
  }

  if (await handleFounderSecretCommands(sock, chatId, msg, text)) {
    return;
  }

  if (await handleActiveSecretSessionReply(sock, chatId, msg, text)) {
    return;
  }

  if (text === ".مود النقابة" || text === ".مود الاساسي" || text === ".مود الأساسي" || text === ".مود") {
    if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) {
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

  if (text) console.log("[MSG]", { fromMe: isFromMe, chatId, mode: currentMode, text });

  if (text === ".تست") {
    if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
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

  // في أعلى index.js مرة واحدة فقط (احذف أي تكرار آخر لـ const baileysButtons):
let baileysButtons = null;
try {
  baileysButtons = require('baileys-buttons');
} catch (err) {
  console.error('[BUTTONS_LOAD_ERR]', err?.message || err);
}

// داخل دالة messages.upsert الـ async بعد تعريف chatId و cmdText:
if (cmdText === '.بنج' || cmdText === '.مساحة' || cmdText === '.تفاصيل') {
  const mode = cmdText === '.بنج' ? 'ping' : cmdText === '.مساحة' ? 'storage' : 'details';

  if (!systemInfoModule) {
    await safeSend(sock, chatId, { text: '⚠️ ملف systemInfo.js غير محمّل.' }, msg);
    return;
  }

  try {
    const ctx = { text: cmdText, mode, jid: chatId, chatId, sender: msg.key?.participant || chatId };
    if (typeof systemInfoModule.handleSystemInfo === 'function') {
      const handled = await systemInfoModule.handleSystemInfo(sock, msg, ctx);
      if (handled !== false) return;
    }

    const fnMap = {
      ping: ['handlePing', 'pingCmd', 'sendPing', 'ping'],
      storage: ['handleStorage', 'storageCmd', 'sendStorage', 'diskInfo', 'storage'],
      details: ['handleDetails', 'detailsCmd', 'sendDetails', 'systemDetails', 'details']
    };

    for (const fnName of fnMap[mode]) {
      if (typeof systemInfoModule[fnName] === 'function') {
        await systemInfoModule[fnName](sock, msg, ctx);
        return;
      }
    }

    if (typeof systemInfoModule.default === 'function') {
      await systemInfoModule.default(sock, msg, ctx);
      return;
    }

    await safeSend(sock, chatId, { text: `⚠️ لم أجد دالة مناسبة للأمر ${cmdText} في systemInfo.js` }, msg);
  } catch (err) {
    console.error('[SYSTEM_INFO_CMD_ERR]', err);
    await safeSend(sock, chatId, { text: `❌ خطأ في ${cmdText}: ${err?.message || err}` }, msg);
  }
  return;
}

if (cmdText === '.جاوب') {
  await reactWithEmoji(sock, chatId, msg, '🌙');

  const bodyText = '*🌙من اقوى شخصية منهم🌙*';
  if (!baileysButtons) {
    await safeSend(sock, chatId, { text: `${bodyText}\n1. Mahoraga\n2. Sukuna\n3. Gojo` }, msg);
    return;
  }

  const buttons = [
    baileysButtons.quickReply('Mahoraga', 'Mahoraga'),
    baileysButtons.quickReply('Sukuna', 'Sukuna'),
    baileysButtons.quickReply('Gojo', 'Gojo')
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
        footer: 'LUNAR BOT',
        buttons,
        quoted: msg
      });
    }
  } catch (err) {
    console.error('[EXP_BTN_ERR]', err);
    await safeSend(sock, chatId, { text: `${bodyText}\n1. Mahoraga\n2. Sukuna\n3. Gojo` }, msg);
  }
  return;
}

  // ===== نظام المارد (أكيناتور) =====
  if (interactiveId && (interactiveId.startsWith('lunar_aki_') || interactiveId.startsWith('conan_aki_'))) {
    await maridModule.handleAkinatorInteraction(
      interactiveId,
      { chat: chatId, sender: senderJid, raw: msg, key: msg?.key },
      sock,
      'lunar',
      async (winnerJid) => { awardLunarCoinsToWinner(winnerJid, 0); }
    );
    return;
  }

  if (text === '.مارد' || text.startsWith('.مارد ')) {
    if (!canPlayGamesInChat(chatId, msg, isFromMe, sock)) {
      return void await safeSend(sock, chatId, { text: GAMES_BANNED_MESSAGE }, msg);
    }
    await maridModule.handleMarid({
      sock,
      msg,
      jid: chatId,
      sender: senderJid,
      text,
      sessionId: 'lunar',
      onGameWin: async (winnerJid) => { awardLunarCoinsToWinner(winnerJid, 0); }
    });
    return;
  }

  if (!text.startsWith('.')) {
    const handledMarid = await maridModule.handleMarid({
      sock,
      msg,
      jid: chatId,
      sender: senderJid,
      text,
      sessionId: 'lunar',
      onGameWin: async (winnerJid) => { awardLunarCoinsToWinner(winnerJid, 0); }
    });
    if (handledMarid) return;
  }

  if (!text.startsWith(".") && await checkAndHandleGameWinner(sock, chatId, msg, senderJid, text, isFromMe)) {
    return;
  }
  if (senderJid) recordDailyStreakMessage(senderJid);

  if (text === '.فتح الفوز') {
    if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    setAdminWinEnabled(chatId, true);
    return void await safeSend(sock, chatId, { text: '*🌙تم فتح احتساب الفوز للأدمن🌙*' }, msg);
  }
  if (text === '.قفل الفوز') {
    if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    setAdminWinEnabled(chatId, false);
    return void await safeSend(sock, chatId, { text: '*🌙تم قفل احتساب الفوز للأدمن🌙*' }, msg);
  }

  if (text === '.قفل') {
    if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    await reactWithEmoji(sock, chatId, msg, '🔒');
    await setGroupAnnouncementMode(sock, chatId, true);
    return void await safeSend(sock, chatId, { text: '*🌙تم قفل الشات للاعضاء🌙*' }, msg);
  }

  if (text === '.فتح') {
    if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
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
          await safeSend(sock, chatId, {
            audio: fs.readFileSync(downloaded.filePath),
            mimetype: 'audio/mp4',
            ptt: true
          }, msg);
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
    if (!canPlayGamesInChat(chatId, msg, isFromMe, sock)) {
      return;
    }
    if (!game.onlyAdmin || isStrictAdmin) {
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

  if (!text.startsWith(".") && text !== "1" && text !== "2" && isAiModeEnabled(null, chatId, null)) {
    const cleanPrompt = text.replace(/@[^s]+/g, "").trim() || text.trim();
    const aiReply = await generateLunarAiReply(cleanPrompt, senderJid, chatId);
    return void await safeSend(sock, chatId, { text: "*🌙" + aiReply + "🌙*" }, msg);
  }

  if (text === ".صور" || text.startsWith(".صور ")) {
    const imgQuery = text.slice(4).trim();
    return void await handleLunarImagesCommand(sock, chatId, msg, imgQuery);
  }

  if (text === ".اوامر" || text === ".أوامر") {
    await reactWithEmoji(sock, chatId, msg, '📜');
    const imgBuf = getStrictMoonBuffer();
    if (imgBuf) {
      return void await safeSend(sock, chatId, { image: imgBuf, caption: NEW_LUNAR_MENU }, msg);
    }
    return void await safeSend(sock, chatId, { text: NEW_LUNAR_MENU }, msg);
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
    if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const currentlyAi = Boolean(getActiveSwitchSession(chatId, null)?.active);

    if (currentlyAi) {
      closeSwitchSession(chatId, null);
      await reactWithEmoji(sock, chatId, msg, '⏸');
      return void await safeSend(sock, chatId, { text: "*🌙تم الرجوع لمود البوت🌙*" }, msg);
    }

    openSwitchSession(chatId, null);
    await reactWithEmoji(sock, chatId, msg, '▶️');
    return void await safeSend(sock, chatId, { text: "_*🌙تم التبديل لمود Lunar-AI🌙*_" }, msg);
  }

  if (text === '.منشن') {
    if (!isStrictAdmin && !isAuthorizedMod(chatId, msg, sock)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '📋');
    if (!chatId.endsWith('@g.us')) return;
    try {
      const meta = await getCachedGroupMetadata(sock, chatId);
      const memberJids = [];
      const mentionTags = [];
      for (const p of meta?.participants || []) {
        if (!p.id) continue;
        memberJids.push(p.id);
        mentionTags.push(`@${normalizeId(p.id) || p.id.split('@')[0]}`);
      }
      if (memberJids.length > 0) {
        await safeSend(sock, chatId, { text: `ميتين:\n${mentionTags.join(' ')}`, mentions: memberJids }, msg);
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
      if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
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
    if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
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
    if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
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
    if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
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
    if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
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
    if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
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
    if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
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
    if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '⚠️');
    const mentioned = getMentionedJids(msg);
    if (!mentioned.length) return void await safeSend(sock, chatId, { text: '*يرجى منشن الشخص المطلوب*' }, msg);
    const targetJid = mentioned[0];
    const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
    getUserProfile(targetJid).warnings.push(Date.now());
    savePersistentData();
    return void await safeSend(sock, chatId, { text: `*🌙تم اعطاء انذار ل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
  }

  if (text.startsWith('.خصم انذار')) {
    if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '📛');
    const mentioned = getMentionedJids(msg);
    if (!mentioned.length) return void await safeSend(sock, chatId, { text: '*يرجى منشن الشخص المطلوب*' }, msg);
    const targetJid = mentioned[0];
    const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
    const p = getUserProfile(targetJid);
    if (p.warnings.length > 0) { p.warnings.pop(); savePersistentData(); }
    return void await safeSend(sock, chatId, { text: `*🌙تم خصم انذار من @${targetTag}🌙*`, mentions: [targetJid] }, msg);
  }

  if (text.startsWith('.طرد')) {
    if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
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
    if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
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
    if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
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
    if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '👑');
    const mentioned = getMentionedJids(msg);
    if (!mentioned.length) return void await safeSend(sock, chatId, { text: '*يرجى منشن الشخص المطلوب*' }, msg);
    const targetJid = mentioned[0];
    const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
    await updateGroupAdminRole(sock, chatId, targetJid, 'promote');
    return void await safeSend(sock, chatId, { text: `*🌙تم اشراف @${targetTag}🌙*`, mentions: [targetJid] }, msg);
  }

  if (text.startsWith('.تنزيل')) {
    if (!isStrictAdmin && !senderMatchesFounderWithLid(sock, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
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
      browser: Browsers.macOS('Desktop'),
      keepAliveIntervalMs: 25000,
      connectTimeoutMs: 60000
    });

    activeSock = sock;
    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update;
      if (qr) {
        console.log('\n=== SCAN QR CODE ===\n');
        qrcode.generate(qr, { small: true });
      }
      if (connection === 'close') {
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        console.log(' LUNAR CONNECTION CLOSED:', statusCode);
        if (statusCode === DisconnectReason.loggedOut) {
          isStarting = false;
          console.log('LUNAR LOGGED OUT');
          return;
        }
        scheduleReconnect(statusCode === 428 ? 12000 : 6000);
      } else if (connection === 'open') {
        isStarting = false;
        console.log('LUNAR CONNECTED');
      }
    });

    sock.ev.on('messages.upsert', async ({ messages }) => {
      if (!Array.isArray(messages)) return;
      for (const msg of messages) await handleIncomingMessage(sock, msg);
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
