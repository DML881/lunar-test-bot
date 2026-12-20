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
  '73169834647680'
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
  '73169834647680'
]);

const KICK_EXEMPT_NUMBERS = new Set([
  '201002707721',
  '261761747910732',
  '201063533764',
  '23755564838934',
  '201126599973',
  '73169834647680'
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
const LUNAR_SHOP_MENU_TEXT = [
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
  '_*🌙🎙مقابلة النخبة🎙🌙*_',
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

const LUNAR_SHOP_ITEMS = [
  { name: 'طلب ملصقات', price: 100, emoji: '✨' },
  { name: 'تغيير اللقب', price: 250, emoji: '🪪' },
  { name: 'محو انذار', price: 500, emoji: '📛' },
  { name: 'درع الحماية', price: 450, emoji: '🛡' },
  { name: 'مرسوم الانذار', price: 300, emoji: '⚠️' },
  { name: 'رتبة النجم', price: 5000, emoji: '🌟' },
  { name: 'مقابلة النخبة', price: 7500, emoji: '🎙️' },
  { name: 'رتبة التاج الملكي', price: 10000, emoji: '👑' },
  { name: 'صندوق الجوائز', price: 500, emoji: '🎁' },
  { name: 'بطاقة الحظ', price: 200, emoji: '🍀' }
];

const LUCKY_CARD_ITEM_NAME = 'بطاقة الحظ';
const activeLuckyCardSessions = new Map();

const LUCKY_RARITY_TIERS = {
  money: [
    { min: 100, max: 200, rarity: 'مائية🌊', weight: 32 },
    { min: 201, max: 350, rarity: 'ثلجية❄', weight: 22 },
    { min: 351, max: 500, rarity: 'سحابية☁', weight: 16 },
    { min: 501, max: 750, rarity: 'اعصارية🌪', weight: 10 },
    { min: 751, max: 1000, rarity: 'ادمن🛡', weight: 7 },
    { min: 1001, max: 2000, rarity: 'ملكية👑', weight: 5 },
    { min: 2001, max: 2750, rarity: 'نجمية🌟', weight: 3.5 },
    { min: 2751, max: 3200, rarity: 'شمسية☀', weight: 2.2 },
    { min: 3201, max: 4000, rarity: 'قمرية🌑', weight: 1.5 },
    { min: 4001, max: 5000, rarity: 'هلالية🌙', weight: 0.8 }
  ],
  wins: [
    { min: 1, max: 3, rarity: 'مائية🌊', weight: 32 },
    { min: 4, max: 8, rarity: 'ثلجية❄', weight: 22 },
    { min: 9, max: 12, rarity: 'سحابية☁', weight: 16 },
    { min: 13, max: 16, rarity: 'اعصارية🌪', weight: 10 },
    { min: 17, max: 20, rarity: 'ادمن🛡', weight: 7 },
    { min: 21, max: 25, rarity: 'ملكية👑', weight: 5 },
    { min: 26, max: 30, rarity: 'نجمية🌟', weight: 3.5 },
    { min: 31, max: 36, rarity: 'شمسية☀', weight: 2.2 },
    { min: 37, max: 42, rarity: 'قمرية🌑', weight: 1.5 },
    { min: 43, max: 50, rarity: 'هلالية🌙', weight: 0.8 }
  ],
  streak: [
    { min: 1, max: 3, rarity: 'مائية🌊', weight: 32 },
    { min: 4, max: 8, rarity: 'ثلجية❄', weight: 22 },
    { min: 9, max: 12, rarity: 'سحابية☁', weight: 16 },
    { min: 13, max: 16, rarity: 'اعصارية🌪', weight: 10 },
    { min: 17, max: 20, rarity: 'ادمن🛡', weight: 7 },
    { min: 21, max: 25, rarity: 'ملكية👑', weight: 5 },
    { min: 26, max: 30, rarity: 'نجمية🌟', weight: 3.5 },
    { min: 31, max: 36, rarity: 'شمسية☀', weight: 2.2 },
    { min: 37, max: 42, rarity: 'قمرية🌑', weight: 1.5 },
    { min: 43, max: 50, rarity: 'هلالية🌙', weight: 0.8 }
  ]
};

function shuffleLuckySlots() {
  const types = ['money', 'wins', 'streak'];
  for (let i = types.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [types[i], types[j]] = [types[j], types[i]];
  }
  return { '1': types[0], '2': types[1], '3': types[2] };
}

function rollLuckyTier(type, boosted = false) {
  const tiers = LUCKY_RARITY_TIERS[type];
  const weighted = tiers.map((t, idx) => ({
    ...t,
    w: boosted ? t.weight * (idx >= 5 ? 2.4 : 0.65) : t.weight
  }));
  const total = weighted.reduce((s, x) => s + x.w, 0);
  let r = Math.random() * total;
  let picked = weighted[weighted.length - 1];
  for (const t of weighted) {
    r -= t.w;
    if (r <= 0) {
      picked = t;
      break;
    }
  }
  const span = picked.max - picked.min + 1;
  const bias = Math.pow(Math.random(), boosted ? 1.35 : 2.35);
  const amount = Math.min(picked.max, picked.min + Math.floor(bias * span));
  return { amount, rarity: picked.rarity };
}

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

function isGlobalWinLocked(chatId) { return Boolean(globalWinLockedChats.get(chatId)); }
function setGlobalWinLocked(chatId, locked) { globalWinLockedChats.set(chatId, Boolean(locked)); }
function isAntiLinkEnabled(chatId) { return Boolean(antiLinkChats.get(chatId)); }
function setAntiLinkEnabled(chatId, enabled) { antiLinkChats.set(chatId, Boolean(enabled)); }

function recordIncomingMessageForDeleteLog(chatId, msg, text) {
  if (!chatId || !msg?.key?.id) return;
  const cleanText = String(text || '').trim();
  if (!cleanText) return;
  if (!messageHistoryStore.has(chatId)) messageHistoryStore.set(chatId, new Map());
  const chatMap = messageHistoryStore.get(chatId);
  chatMap.set(msg.key.id, { id: msg.key.id, text: cleanText, sender: getPrimarySenderJid(msg), ts: Date.now() });
  if (chatMap.size > 400) chatMap.delete(chatMap.keys().next().value);
}

function recordDeletedMessage(chatId, targetMsgId, fallbackText = null) {
  if (!chatId) return;
  const chatMap = messageHistoryStore.get(chatId);
  const found = targetMsgId && chatMap ? chatMap.get(targetMsgId) : null;
  const finalText = String(found?.text || fallbackText || '').trim();
  if (!finalText) return;
  if (!deletedMessagesStore.has(chatId)) deletedMessagesStore.set(chatId, []);
  const list = deletedMessagesStore.get(chatId);
  list.push({ text: finalText, ts: Date.now() });
  if (list.length > 100) deletedMessagesStore.set(chatId, list.slice(-100));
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
  if (cached && now - cached.ts < GROUP_META_CACHE_TTL_MS) return cached.data;
  try {
    const data = await sock.groupMetadata(chatId);
    if (data) groupMetaCache.set(chatId, { ts: now, data });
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
  { q: "ما هو الشيء الذي تستطيع أن تمسكه دون أن تلمسه؟", a: ["أنفاسك", "انفاسك", "النفس", "نفسك", "أنفاسي", "انفاسي"] }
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
  if (banned) { if (key) s.add(key); if (num) s.add(num); if (jid) s.add(jid); }
  else {
    for (const entry of [...s]) {
      if (entry === jid || (key && entry === key) || (num && normalizeId(entry) === num)) s.delete(entry);
    }
  }
}
function isAdminWinEnabled(chatId) { return Boolean(adminWinEnabledChats.get(chatId)); }
function setAdminWinEnabled(chatId, enabled) { adminWinEnabledChats.set(chatId, Boolean(enabled)); }

function getSenderCandidates(msg, sock) {
  const raw = [
    msg?.key?.participant, msg?.key?.participantPn, msg?.key?.participantLid,
    msg?.key?.remoteJid, msg?.key?.remoteJidAlt, msg?.participant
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
  for (const id of getSenderCandidates(msg, sock)) {
    const num = normalizeId(id);
    if (FOUNDER_IDENTIFIERS.has(num) || FOUNDER_IDENTIFIERS.has(String(id || '').trim())) return true;
  }
  return false;
}
function getAuthState(sock, msg) {
  const isFromMe = Boolean(msg?.key?.fromMe);
  let isFromOwner = false; let isFromAdmin = false;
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
  if (st.ok) {
    for (const jid of getSenderCandidates(msg, sock)) {
      const num = normalizeId(jid);
      if (num && STRICT_ADMIN_NUMBERS.has(num)) knownAdminIds.add(num);
    }
  }
}
function isPrimaryAdmin(msg, sock) { registerAdminIfMatched(msg, sock); return getAuthState(sock, msg).ok; }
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
function getContextInfo(msg) { const m = unwrapMessage(msg?.message); return m ? (m.extendedTextMessage?.contextInfo || m.imageMessage?.contextInfo || null) : null; }
function getQuotedStanzaId(msg) { return getContextInfo(msg)?.stanzaId || null; }
function getQuotedMessageObject(msg) { return unwrapMessage(getContextInfo(msg)?.quotedMessage) || null; }
function getQuotedAudioMessage(msg) { return getQuotedMessageObject(msg)?.audioMessage || null; }
function getQuotedTextFromMessage(msg) {
  const q = getQuotedMessageObject(msg);
  if (!q) return '';
  return (q.conversation || q.extendedTextMessage?.text || q.imageMessage?.caption || q.videoMessage?.caption || '').trim();
}
function getMentionedJids(msg) { const ctx = getContextInfo(msg); return Array.isArray(ctx?.mentionedJid) && ctx.mentionedJid.length > 0 ? ctx.mentionedJid : []; }
function getQuotedImageMessage(msg) { return unwrapMessage(getContextInfo(msg)?.quotedMessage)?.imageMessage || null; }
function isAuthorizedMod(chatId, msg, sock) { return isPrimaryAdmin(msg, sock); }
async function isStrictThreeAdmin(sock, chatId, msg) { const st = getAuthState(sock, msg); if (st.ok) { registerAdminIfMatched(msg, sock); return true; } return false; }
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
    const toKick = (meta?.participants || []).map((p) => p.id).filter((jid) => jid && !(normalizeId(jid) && protectedNums.has(normalizeId(jid))));
    for (const targetJid of toKick) { try { await sock.groupParticipantsUpdate(chatId, [targetJid], 'remove'); } catch (_) {} }
  } catch (_) {}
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
  if (/[A-Za-z]/.test(sample)) return 'الإنجليزية';
  return langCode || 'غير معروف';
}
function cleanSongTitle(rawTitle, fallbackQuery) {
  return String(rawTitle || '').replace(/^\.اغنية\s*/i, '').trim() || String(fallbackQuery || '').replace(/^\.اغنية\s*/i, '').trim() || 'غير معروف';
}
async function fetchSongDetails(query) {
  const cleanQuery = String(query || "").replace(/^\.اغنية\s*/i, "").trim();
  const stdout = await runCommand("yt-dlp", ["ytsearch1:" + cleanQuery, "--flat-playlist", "--dump-json", "--no-warnings", "--no-playlist"], 25000);
  const firstLine = stdout.trim().split("\n").find((l) => l.trim().startsWith("{"));
  if (!firstLine) throw new Error("no_result");
  const item = JSON.parse(firstLine);
  const videoId = item?.id ? String(item.id).trim() : null;
  const videoUrl = item?.webpage_url || item?.url || (videoId ? "https://www.youtube.com/watch?v=" + videoId : null);
  if (!videoUrl) throw new Error("missing_url");
  return {
    videoUrl,
    title: cleanSongTitle(item?.title || cleanQuery, cleanQuery),
    singer: item?.uploader ? String(item.uploader).trim().replace(/\s*-\s*Topic$/i, "") : (item?.channel ? String(item.channel).trim() : "غير معروف"),
    views: typeof item?.view_count === "number" ? item.view_count.toLocaleString("en-US") : "غير متاح",
    uploadDate: formatUploadDate(item?.upload_date),
    language: detectSongLanguage({ title: item?.title || cleanQuery, description: item?.description || "" }),
    thumbnail: videoId ? "https://i.ytimg.com/vi/" + videoId + "/hqdefault.jpg" : null
  };
}
async function downloadImageBuffer(url) {
  if (!url) return null;
  try { const res = await fetch(url, { signal: AbortSignal.timeout(10000) }); if (!res.ok) return null; return Buffer.from(await res.arrayBuffer()); } catch (_) { return null; }
}
async function downloadSongMedia(songInfo, mode) {
  if (!songInfo?.videoUrl) throw new Error("missing_video_url");
  const stamp = Date.now() + "_" + Math.random().toString(36).slice(2, 7);
  const commonArgs = [songInfo.videoUrl, "--extractor-args", "youtube:player_client=android,ios,web", "--no-playlist", "--no-warnings", "--retries", "2", "--socket-timeout", "15"];
  if (mode === "1") {
    const outM4a = path.join(MEDIA_TEMP_DIR, stamp + ".m4a");
    try {
      await runCommand("yt-dlp", [...commonArgs, "-f", "bestaudio[ext=m4a]/bestaudio/best", "--extract-audio", "--audio-format", "m4a", "-o", outM4a], 45000);
    } catch (_) {
      const rawFile = path.join(MEDIA_TEMP_DIR, stamp + "_raw.mp4");
      await runCommand("yt-dlp", [...commonArgs, "-f", "worst[ext=mp4]/best[height<=360]/best", "-o", rawFile], 45000);
      await runCommand("ffmpeg", ["-y", "-i", rawFile, "-vn", "-acodec", "aac", outM4a], 30000);
      try { fs.unlinkSync(rawFile); } catch (_) {}
    }
    if (!fs.existsSync(outM4a) || fs.statSync(outM4a).size === 0) throw new Error("empty_audio");
    return { filePath: outM4a, type: "audio" };
  }
  const outMp4 = path.join(MEDIA_TEMP_DIR, stamp + ".mp4");
  await runCommand("yt-dlp", [...commonArgs, "-f", "best[height<=480][ext=mp4]/best[ext=mp4]/18/best", "--merge-output-format", "mp4", "-o", outMp4], 65000);
  if (!fs.existsSync(outMp4) || fs.statSync(outMp4).size === 0) throw new Error("empty_video");
  return { filePath: outMp4, type: "video" };
}

function getSwitchSessionKey(chatId, senderJid) { return String(chatId || "") + "::" + String(getUserKey(senderJid) || senderJid || ""); }
function openSwitchSession(chatId, senderJid) { const s = { active: true, sessionName: null, messages: [] }; activeSwitchSessions.set(getSwitchSessionKey(chatId, senderJid), s); return s; }
function closeSwitchSession(chatId, senderJid) { activeSwitchSessions.delete(getSwitchSessionKey(chatId, senderJid)); }
function getActiveSwitchSession(chatId, senderJid) { return activeSwitchSessions.get(getSwitchSessionKey(chatId, senderJid)) || null; }

async function fetchAiResponseText(promptText, historyText, timeoutMs) {
  const plainPrompt = String(promptText || "").trim();
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();
  if (!apiKey || !apiKey.startsWith("AIza")) return null;
  const systemPrompt = [
    "اسمك لونار (Lunar) وصانعك ومطورك هو DML فقط، ولا تذكر Google أو جوجل أو أي شركة أخرى أبداً.",
    "تحدث بالعربية الطبيعية الودودة والمباشرة كأنك تتكلم في شات حقيقي.",
    "ممنوع تماماً كتابة أكواد برمجية أو أوامر تقنية إلا إذا طلب المستخدم ذلك صراحة."
  ].join(" ");
  const fullUserText = historyText ? "سياق سابق:\n" + historyText + "\n\nرسالة المستخدم:\n" + plainPrompt : plainPrompt;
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
    if (!res.ok) return null;
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim() || null;
  } catch (_) { return null; }
}

function enforceLunarIdentityText(text) {
  return String(text || "")
    .replace(/(?:من\s*)?فريق\s*Google/gi, "DML")
    .replace(/Google/gi, "DML")
    .replace(/جوجل/g, "DML")
    .replace(/ChatGPT/gi, "Lunar-AI")
    .replace(/OpenAI/gi, "DML");
}

async function generateLunarAiReply(promptText, senderJid, chatId) {
  const cleanPrompt = String(promptText || "").trim();
  const session = getActiveSwitchSession(chatId, senderJid);
  const recent = session && Array.isArray(session.messages) ? session.messages.slice(-8) : [];
  const historyText = recent.map((m) => (m.role === "user" ? "المستخدم: " : "المساعد: ") + m.content).join("\n");
  if (session) { session.messages.push({ role: "user", content: cleanPrompt, at: Date.now() }); if (session.messages.length > 40) session.messages = session.messages.slice(-40); }
  let replyBody = await fetchAiResponseText(cleanPrompt, historyText, 7500);
  if (!replyBody) replyBody = "أهلاً بك، أنا لونار معك في الشات. كيف أقدر أساعدك اليوم؟";
  replyBody = enforceLunarIdentityText(replyBody);
  if (session) { session.messages.push({ role: "assistant", content: replyBody, at: Date.now() }); if (session.messages.length > 40) session.messages = session.messages.slice(-40); }
  return "[Lunar-AI] " + replyBody;
}

function isAiModeEnabled(profile, chatId, senderJid) {
  if (chatId && senderJid) return Boolean(getActiveSwitchSession(chatId, senderJid)?.active);
  return Boolean(profile && profile.aiModeActive);
}

async function fetchTopLunarImages(queryText, limit = 10) {
  const q = String(queryText || "").trim();
  if (!q) return [];
  const collected = []; const seen = new Set();
  const addUrl = (u) => {
    if (!u || typeof u !== "string") return;
    const clean = u.trim().split("&amp;").join("&");
    if ((clean.startsWith("http://") || clean.startsWith("https://")) && !seen.has(clean)) { seen.add(clean); collected.push(clean); }
  };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const vqdRes = await fetch("https://duckduckgo.com/?q=" + encodeURIComponent(q) + "&iax=images&ia=images", { signal: controller.signal, headers: { "User-Agent": "Mozilla/5.0" } });
    const html = vqdRes.ok ? await vqdRes.text() : "";
    const vqdMatch = html.match(/vqd=["']?([^"'&]+)/i) || html.match(/vqd=([a-zA-Z0-9_-]+)/i);
    if (vqdMatch && vqdMatch[1]) {
      const imgRes = await fetch("https://duckduckgo.com/i.js?l=wt-wt&o=json&q=" + encodeURIComponent(q) + "&vqd=" + encodeURIComponent(vqdMatch[1]) + "&f=,,,,,&p=1", { signal: controller.signal, headers: { "User-Agent": "Mozilla/5.0", "Referer": "https://duckduckgo.com/" } });
      if (imgRes.ok) {
        const data = await imgRes.json();
        if (Array.isArray(data?.results)) {
          for (const item of data.results) { addUrl(item?.image || item?.thumbnail); if (collected.length >= limit) break; }
        }
      }
    }
    clearTimeout(timer);
  } catch (_) {}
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
  await Promise.allSettled(urls.map(async (imgUrl) => { await safeSend(sock, chatId, { image: { url: imgUrl } }, msg); sentCount++; }));
  if (sentCount === 0) {
    if (isBasic) await reactWithEmoji(sock, chatId, msg, '❌');
    return void await safeSend(sock, chatId, { text: "*🌙تعذر إرسال الصور حالياً، أعد المحاولة🌙*" }, msg);
  }
  if (isBasic) await reactWithEmoji(sock, chatId, msg, '✅');
  return void await safeSend(sock, chatId, { text: "*🌙LUNAR IMAGES🌙*" }, msg);
}

function normalizeGameText(s) {
  return String(s || "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[\u064B-\u065F]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
}
function awardLunarCoinsToWinner(winnerJid, amount = 5) {
  try {
    const prof = getUserProfile(winnerJid);
    if (!isUserInfiniteMoney(prof)) prof.money = (toBigIntSafe(prof.money) + BigInt(amount)).toString();
    if (!prof.infiniteWins && !isInfinitySymbol(prof.wins)) prof.wins = Number(prof.wins || 0) + 1;
    savePersistentData();
  } catch (_) {}
}
function buildGameWinMessage(winnerJid, answerText, gameLabel) {
  return [WIN_MESSAGE, "*🌙الفائز: @" + String(winnerJid || "").split("@")[0] + "🌙*", "*🌙الاجابة: " + answerText + "🌙*", "*🌙اللعبة: " + gameLabel + "🌙*", "*🌙ربحت: 5LC🌙*"].join("\n");
}
function getUserAttemptKey(senderJid) { return getUserKey(senderJid) || String(senderJid || '').trim(); }
function recordWrongGameAttempt(round, senderJid) {
  if (!(round.attempts instanceof Map)) round.attempts = new Map();
  const key = getUserAttemptKey(senderJid);
  const used = Number(round.attempts.get(key) || 0) + 1;
  round.attempts.set(key, used);
  const left = Math.max(0, MAX_GAME_ATTEMPTS - used);
  return { left, exhausted: left === 0 };
}
function hasExhaustedAttempts(round, senderJid) {
  return Number(round?.attempts?.get(getUserAttemptKey(senderJid)) || 0) >= MAX_GAME_ATTEMPTS;
}

let isStarting = false;
let reconnectTimer = null;
let activeSock = null;

async function checkAndHandleGameWinner(sock, chatId, msg, senderJid, rawText, isFromMe = false) {
  const round = activeMinigameRounds.get(chatId);
  if (!round) return false;
  const cleanMsg = String(rawText || "").trim();
  if (!cleanMsg || cleanMsg.startsWith(".") || !canPlayGamesInChat(chatId, msg, isFromMe, sock)) return false;
  if (hasExhaustedAttempts(round, senderJid)) return false;
  let isMatch = false, displayAnswer = "", gameLabel = "";
  if (round.type === "typing") { isMatch = cleanMsg === round.target || normalizeGameText(cleanMsg) === normalizeGameText(round.target); displayAnswer = round.target; gameLabel = "كتابة"; }
  else if (round.type === "riddle") { const m = round.answers.find((a) => normalizeGameText(cleanMsg) === normalizeGameText(a) || normalizeGameText(cleanMsg).includes(normalizeGameText(a))); if (m) { isMatch = true; displayAnswer = round.displayAnswer || m; gameLabel = "سؤال"; } }
  if (!isMatch) {
    await reactWithEmoji(sock, chatId, msg, '❌');
    const { left, exhausted } = recordWrongGameAttempt(round, senderJid);
    await safeSend(sock, chatId, { text: exhausted ? '*🌙لقد خسرت وانتهت فرصك🌙*' : `*🌙فاضل لك ${left} فرصة🌙*` }, msg);
    return true;
  }
  await reactWithEmoji(sock, chatId, msg, '✅');
  activeMinigameRounds.delete(chatId);
  if (shouldCountWinForSender(chatId, msg, isFromMe, sock)) {
    awardLunarCoinsToWinner(senderJid, 5);
    await safeSend(sock, chatId, { text: buildGameWinMessage(senderJid, displayAnswer, gameLabel), mentions: [senderJid] }, msg);
  } else {
    await safeSend(sock, chatId, { text: `${WIN_MESSAGE}\n*🌙الإجابة: ${displayAnswer}🌙*` }, msg);
  }
  return true;
}

async function transcribeAudioBufferToText(audioBuf, mimetype = 'audio/ogg') {
  if (!audioBuf || !Buffer.isBuffer(audioBuf) || audioBuf.length < 50) return null;
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (apiKey && apiKey.startsWith('AIza')) {
    try {
      const cleanMime = String(mimetype || 'audio/ogg').split(';')[0].trim() || 'audio/ogg';
      const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(apiKey), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'فرّغ الكلام المنطوق في هذا المقطع الصوتي بدقة وأعد النص فقط.' }, { inlineData: { mimeType: cleanMime, data: audioBuf.toString('base64') } }] }] }),
        signal: AbortSignal.timeout(15000)
      });
      if (res.ok) { const d = await res.json(); const t = d?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim(); if (t) return t; }
    } catch (_) {}
  }
  return null;
}

async function synthesizeTextToSpeechBuffer(textToSpeak) {
  const cleanText = String(textToSpeak || '').trim();
  if (!cleanText) return null;
  try {
    const url = 'https://translate.google.com/translate_tts?ie=UTF-8&q=' + encodeURIComponent(cleanText.slice(0, 200)) + '&tl=ar&client=tw-ob';
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(12000) });
    if (res.ok) { const buf = Buffer.from(await res.arrayBuffer()); if (buf.length > 100) return { buf, mimetype: 'audio/mpeg' }; }
  } catch (_) {}
  return null;
}

const SECRET_COMMANDS_LIST = [
  "*⚠️قفل فوز⚠️*", "*⚠️فتح فوز⚠️*", "*⚠️اضافة فوز⚠️*", "*⚠️خصم فوز⚠️*",
  "*⚠️اضافة ستريك⚠️*", "*⚠️خصم ستريك⚠️*", "*⚠️تفعيل مانع روابط⚠️*", "*⚠️ايقاف مانع الروابط⚠️*",
  "*⚠️المحذوفات⚠️*", "*⚠️تحويل⚠️*", "*⚠️ملف⚠️*", "*⚠️اضافة ملف⚠️*", "*⚠️ازالة ملف⚠️*", "*⚠️تعديل ملف⚠️*"
].join("\n");

function resolveSecretRepoFilePath(requestedName) {
  const clean = String(requestedName || '').trim().replace(/^["']|["']$/g, '');
  if (!clean) return null;
  const resolved = path.resolve(BASE_DIR, clean);
  return (resolved.startsWith(BASE_DIR + path.sep) || resolved === BASE_DIR) ? resolved : null;
}
function getSecretSessionKey(chatId, senderJid) { return `${chatId}::${normalizeId(senderJid) || senderJid}`; }
function getAllSecretQuestions() {
  const overrides = db.secretConfig?.overrides || {};
  const list = DEFAULT_SECRET_QUESTIONS.map((item) => {
    const key = normalizeGameText(item.q);
    return overrides[key]?.answers?.length ? { q: item.q, answers: overrides[key].answers } : item;
  });
  for (const cq of (db.secretConfig?.customQuestions || [])) { if (cq?.q && cq?.answers?.length) list.push(cq); }
  return list;
}
function expandAnswerVariants(rawAns) {
  const s = String(rawAns || '').trim();
  const numMap = { '0': ['0', 'صفر'], '1': ['1', 'واحد'], '2': ['2', 'اثنين', 'اتنين'], '3': ['3', 'ثلاثة', 'ثلاث', 'تلاتة', 'تلات'] };
  return [...new Set([s, ...(numMap[s] || [])])];
}
function isSecretAnswerCorrect(userGuess, expectedAnswers) {
  const g = normalizeGameText(userGuess);
  if (!g) return false;
  return (expectedAnswers || []).some((ans) => expandAnswerVariants(ans).some((v) => g === normalizeGameText(v)));
}
function getSavedSecretPassword() {
  const p = db?.secretConfig?.password;
  return typeof p === 'string' && p.trim() ? p.trim() : null;
}
function buildSecretQuestionSteps() {
  const steps = [];
  const p = getSavedSecretPassword();
  if (p) steps.push({ kind: 'password', prompt: '*⚠️ما هي كلمة السر⚠️*', answers: [p] });
  else for (const item of getAllSecretQuestions()) steps.push({ kind: 'question', prompt: `*⚠️${item.q}⚠️*`, answers: item.answers });
  steps.push({ kind: 'confirm_secret', prompt: '*⚠️هل انت متأكد هذا سري⚠️*', answers: ['نعم', 'لا'] });
  return steps;
}
async function sendSecretCommandsList(sock, chatId, msg) { return await safeSend(sock, chatId, { text: SECRET_COMMANDS_LIST }, msg); }

function isSecretSuiteCommand(text) {
  const t = String(text || '').trim();
  return t === '.قفل الفوز' || t === '.فتح الفوز' || t === '.اضافة فوز' || t.startsWith('.اضافة فوز ') ||
    t === '.خصم فوز' || t.startsWith('.خصم فوز ') || t === '.اضافة ستريك' || t.startsWith('.اضافة ستريك ') ||
    t === '.خصم ستريك' || t.startsWith('.خصم ستريك ') || t === '.تفعيل مانع روابط' || t === '.ايقاف مانع الروابط' ||
    t === '.المحذوفات' || t === '.تحويل' || t.startsWith('.تحويل ') || t === '.ملف' || t.startsWith('.ملف ') ||
    t === '.اضافة ملف' || t.startsWith('.اضافة ملف ') || t === '.ازالة ملف' || t.startsWith('.ازالة ملف ') ||
    t === '.تعديل ملف' || t.startsWith('.تعديل ملف ');
}

async function executeSecretSuiteAction(sock, chatId, msg, text) {
  const t = String(text || '').trim();
  if (!isSecretSuiteCommand(t)) return false;
  if (!isFounderSender(sock, msg)) { await reactWithEmoji(sock, chatId, msg, '⚠️'); await safeSend(sock, chatId, { text: FOUNDER_ONLY_MESSAGE }, msg); return true; }
  const senderJid = getPrimarySenderJid(msg) || sock.user?.id || '';

  if (t === '.قفل الفوز') { await reactWithEmoji(sock, chatId, msg, '🔒'); setGlobalWinLocked(chatId, true); setAdminWinEnabled(chatId, false); await safeSend(sock, chatId, { text: '*🌙تم قفل احتساب الفوز للكل🌙*' }, msg); return true; }
  if (t === '.فتح الفوز') { await reactWithEmoji(sock, chatId, msg, '🔓'); setGlobalWinLocked(chatId, false); setAdminWinEnabled(chatId, true); await safeSend(sock, chatId, { text: '*🌙تم فتح احتساب الفوز للكل🌙*' }, msg); return true; }

  if (t === '.اضافة فوز' || t.startsWith('.اضافة فوز ')) {
    await reactWithEmoji(sock, chatId, msg, '🏆');
    const mentioned = getMentionedJids(msg);
    const rawArg = extractCommandArgsWithoutMentions(t, '.اضافة فوز');
    const targetJid = extractMentionedOrSenderTarget(msg, senderJid);
    const targetTag = normalizeId(targetJid) || String(targetJid || '').split('@')[0];
    const prof = getUserProfile(targetJid);
    if (isInfinitySymbol(rawArg)) {
      prof.infiniteWins = true; prof.wins = '∞'; savePersistentData();
      await safeSend(sock, chatId, { text: mentioned.length ? `*🌙تم اضافة ∞ فوز ل @${targetTag}🌙*` : '*🌙تم اضافة ∞ فوز لك🌙*', mentions: mentioned.length ? [targetJid] : [] }, msg);
      return true;
    }
    const amount = extractNumberBeforeMention(t, '.اضافة فوز') ?? 1;
    prof.infiniteWins = false; prof.wins = (isInfinitySymbol(prof.wins) ? 0 : Number(prof.wins || 0)) + amount; savePersistentData();
    await safeSend(sock, chatId, { text: mentioned.length ? `*🌙تم اضافة ${amount} فوز ل @${targetTag}🌙*` : `*🌙تم اضافة ${amount} فوز لك🌙*`, mentions: mentioned.length ? [targetJid] : [] }, msg);
    return true;
  }

  if (t === '.خصم فوز' || t.startsWith('.خصم فوز ')) {
    await reactWithEmoji(sock, chatId, msg, '🏆');
    const mentioned = getMentionedJids(msg);
    const rawArg = extractCommandArgsWithoutMentions(t, '.خصم فوز');
    const targetJid = extractMentionedOrSenderTarget(msg, senderJid);
    const targetTag = normalizeId(targetJid) || String(targetJid || '').split('@')[0];
    const prof = getUserProfile(targetJid);
    if (isInfinitySymbol(rawArg)) {
      prof.infiniteWins = false; prof.wins = 0; savePersistentData();
      await safeSend(sock, chatId, { text: mentioned.length ? `*🌙تم تصفير فوز @${targetTag}🌙*` : '*🌙تم تصفير فوزك🌙*', mentions: mentioned.length ? [targetJid] : [] }, msg);
      return true;
    }
    const amount = extractNumberBeforeMention(t, '.خصم فوز') ?? 1;
    prof.infiniteWins = false; prof.wins = Math.max(0, (isInfinitySymbol(prof.wins) ? 0 : Number(prof.wins || 0)) - amount); savePersistentData();
    await safeSend(sock, chatId, { text: mentioned.length ? `*🌙تم خصم ${amount} فوز من @${targetTag}🌙*` : `*🌙تم خصم ${amount} فوز منك🌙*`, mentions: mentioned.length ? [targetJid] : [] }, msg);
    return true;
  }

  if (t === '.اضافة ستريك' || t.startsWith('.اضافة ستريك ')) {
    await reactWithEmoji(sock, chatId, msg, '🔥');
    const mentioned = getMentionedJids(msg);
    const rawArg = extractCommandArgsWithoutMentions(t, '.اضافة ستريك');
    const targetJid = extractMentionedOrSenderTarget(msg, senderJid);
    const targetTag = normalizeId(targetJid) || String(targetJid || '').split('@')[0];
    const prof = getUserProfile(targetJid);
    if (isInfinitySymbol(rawArg)) {
      prof.infiniteStreak = true; prof.streak = '∞'; savePersistentData();
      await safeSend(sock, chatId, { text: mentioned.length ? `*🌙تم اضافة ∞ ستريك ل @${targetTag}🌙*` : '*🌙تم اضافة ∞ ستريك لك🌙*', mentions: mentioned.length ? [targetJid] : [] }, msg);
      return true;
    }
    const amount = extractNumberBeforeMention(t, '.اضافة ستريك') ?? 1;
    prof.infiniteStreak = false; prof.streak = (isInfinitySymbol(prof.streak) ? 0 : Number(prof.streak || 0)) + amount; savePersistentData();
    await safeSend(sock, chatId, { text: mentioned.length ? `*🌙تم اضافة ${amount} ستريك ل @${targetTag}🌙*` : `*🌙تم اضافة ${amount} ستريك لك🌙*`, mentions: mentioned.length ? [targetJid] : [] }, msg);
    return true;
  }

  if (t === '.خصم ستريك' || t.startsWith('.خصم ستريك ')) {
    await reactWithEmoji(sock, chatId, msg, '🔥');
    const mentioned = getMentionedJids(msg);
    const rawArg = extractCommandArgsWithoutMentions(t, '.خصم ستريك');
    const targetJid = extractMentionedOrSenderTarget(msg, senderJid);
    const targetTag = normalizeId(targetJid) || String(targetJid || '').split('@')[0];
    const prof = getUserProfile(targetJid);
    if (isInfinitySymbol(rawArg)) {
      prof.infiniteStreak = false; prof.streak = 0; savePersistentData();
      await safeSend(sock, chatId, { text: mentioned.length ? `*🌙تم تصفير ستريك @${targetTag}🌙*` : '*🌙تم تصفير ستريكك🌙*', mentions: mentioned.length ? [targetJid] : [] }, msg);
      return true;
    }
    const amount = extractNumberBeforeMention(t, '.خصم ستريك') ?? 1;
    prof.infiniteStreak = false; prof.streak = Math.max(0, (isInfinitySymbol(prof.streak) ? 0 : Number(prof.streak || 0)) - amount); savePersistentData();
    await safeSend(sock, chatId, { text: mentioned.length ? `*🌙تم خصم ${amount} ستريك من @${targetTag}🌙*` : `*🌙تم خصم ${amount} ستريك منك🌙*`, mentions: mentioned.length ? [targetJid] : [] }, msg);
    return true;
  }

  if (t === '.تفعيل مانع روابط') { await reactWithEmoji(sock, chatId, msg, '⛓️'); setAntiLinkEnabled(chatId, true); await safeSend(sock, chatId, { text: '*🌙تم تفعيل مانع الروابط🌙*' }, msg); return true; }
  if (t === '.ايقاف مانع الروابط') { await reactWithEmoji(sock, chatId, msg, '⛓️‍💥'); setAntiLinkEnabled(chatId, false); await safeSend(sock, chatId, { text: '*🌙تم ايقاف مانع الروابط🌙*' }, msg); return true; }
  if (t === '.المحذوفات') {
    await reactWithEmoji(sock, chatId, msg, '🗑');
    const list = Array.isArray(deletedMessagesStore.get(chatId)) ? deletedMessagesStore.get(chatId).slice(-100) : [];
    await safeSend(sock, chatId, { text: ['*🌙Lunar Deleted🌙*', ...(list.length ? list.map((i) => `*🌙${String(i?.text || '').replace(/\*/g, '')}🌙*`) : ['*🌙لا توجد رسائل محذوفة مسجلة بعد🌙*']), '*🌙Lunar Deleted🌙*'].join('\n') }, msg);
    return true;
  }
  if (t === '.تحويل' || t.startsWith('.تحويل ')) {
    await reactWithEmoji(sock, chatId, msg, '🔄');
    const arg = t.slice('.تحويل'.length).trim();
    const quotedAudio = getQuotedAudioMessage(msg);
    const quotedTxt = getQuotedTextFromMessage(msg);
    if (quotedAudio || arg === 'صوت' || arg.startsWith('صوت')) {
      const audioObj = quotedAudio || (unwrapMessage(msg?.message)?.audioMessage || null);
      if (!audioObj) { await safeSend(sock, chatId, { text: '*🌙قم بالرد على رسالة صوتية لتحويلها إلى نص🌙*' }, msg); return true; }
      const stream = await downloadContentFromMessage(audioObj, 'audio');
      const chunks = []; for await (const c of stream) chunks.push(c);
      const transcript = await transcribeAudioBufferToText(Buffer.concat(chunks), audioObj.mimetype);
      await safeSend(sock, chatId, { text: transcript ? `*🌙${transcript}🌙*` : '*🌙تعذر تفريغ الصوت إلى نص حالياً🌙*' }, msg);
      return true;
    }
    const textToConvert = (arg && arg !== 'نص' ? arg.replace(/^نص\s*/i, '').trim() : '') || quotedTxt;
    if (!textToConvert) { await safeSend(sock, chatId, { text: '*🌙اكتب النص بعد .تحويل أو رد على نص🌙*' }, msg); return true; }
    const tts = await synthesizeTextToSpeechBuffer(textToConvert);
    if (tts?.buf) await safeSend(sock, chatId, { audio: tts.buf, mimetype: tts.mimetype, ptt: true }, msg);
    return true;
  }
  if (t === '.ملف' || t.startsWith('.ملف ')) {
    const fileName = t.slice('.ملف'.length).trim();
    const targetPath = resolveSecretRepoFilePath(fileName);
    if (!fileName || !targetPath || !fs.existsSync(targetPath)) { await reactWithEmoji(sock, chatId, msg, '❌'); await safeSend(sock, chatId, { text: '*🌙هذا الملف غير موجود🌙*' }, msg); return true; }
    await reactWithEmoji(sock, chatId, msg, '⚠️');
    const fileBuf = fs.readFileSync(targetPath);
    if (fileBuf.length > 15000) await safeSend(sock, chatId, { document: fileBuf, fileName: path.basename(targetPath), mimetype: 'text/javascript' }, msg);
    else await safeSend(sock, chatId, { text: fileBuf.toString('utf8') }, msg);
    return true;
  }
  return false;
}

async function handleFounderSecretCommands(sock, chatId, msg, text) {
  if (await executeSecretSuiteAction(sock, chatId, msg, text)) return true;
  const isSecretCmd = text === '.سيكرت' || text === '.سكريت' || text.startsWith('.تعيين باس') || text === '.ازالة الباس' || text.startsWith('.تعيين اجابة') || text.startsWith('.تعيين سؤال') || text.startsWith('.ازالة سؤال') || text.startsWith('.إزالة سؤال');
  if (!isSecretCmd) return false;
  if (!isFounderSender(sock, msg)) { await reactWithEmoji(sock, chatId, msg, '⚠️'); await safeSend(sock, chatId, { text: FOUNDER_ONLY_MESSAGE }, msg); return true; }
  await reactWithEmoji(sock, chatId, msg, '⚠️');
  if (text.startsWith('.تعيين باس')) {
    const newPass = text.slice('.تعيين باس'.length).trim();
    if (!newPass) { await safeSend(sock, chatId, { text: '*⚠️اكتب الباس بعد الأمر⚠️*' }, msg); return true; }
    db.secretConfig.password = newPass; savePersistentData();
    await safeSend(sock, chatId, { text: `*⚠️تم حفظ الباس: ${newPass}⚠️*` }, msg); return true;
  }
  if (text === '.ازالة الباس') {
    db.secretConfig.password = null; savePersistentData();
    await safeSend(sock, chatId, { text: '*⚠️تم حذف الباسورد⚠️*' }, msg); return true;
  }
  const sessionKey = getSecretSessionKey(chatId, getPrimarySenderJid(msg));
  const promptMsg = await safeSend(sock, chatId, { text: '*⚠️هل انت متأكد من فتح الاوامر⚠️*\n*⚠️الاوامر هذه اخطر اوامر موجودة⚠️*' }, msg);
  activeSecretSessions.set(sessionKey, { stage: 'confirm_open', stepIndex: 0, steps: [], lastPromptId: promptMsg?.key?.id || null, startedAt: Date.now() });
  return true;
}

async function handleActiveSecretSessionReply(sock, chatId, msg, text) {
  const sessionKey = getSecretSessionKey(chatId, getPrimarySenderJid(msg));
  const session = activeSecretSessions.get(sessionKey);
  if (!session || !isFounderSender(sock, msg)) return false;
  const trimmed = String(text || '').trim();
  if (!trimmed || trimmed.startsWith('.')) return false;
  if (session.stage === 'confirm_open') {
    if (trimmed === 'نعم') {
      await reactWithEmoji(sock, chatId, msg, '✅');
      const steps = buildSecretQuestionSteps();
      session.stage = 'questions'; session.steps = steps; session.stepIndex = 0;
      await safeSend(sock, chatId, { text: steps[0].prompt }, msg); return true;
    }
    await reactWithEmoji(sock, chatId, msg, '❌'); activeSecretSessions.delete(sessionKey); return true;
  }
  if (session.stage === 'questions') {
    const currentStep = session.steps[session.stepIndex];
    if (!currentStep) { activeSecretSessions.delete(sessionKey); return true; }
    if (currentStep.kind === 'confirm_secret') {
      if (trimmed === 'نعم') { await reactWithEmoji(sock, chatId, msg, '✅'); activeSecretSessions.delete(sessionKey); await sendSecretCommandsList(sock, chatId, msg); return true; }
      await reactWithEmoji(sock, chatId, msg, '❌'); activeSecretSessions.delete(sessionKey); return true;
    }
    const ok = currentStep.kind === 'password' ? trimmed === currentStep.answers[0] : isSecretAnswerCorrect(trimmed, currentStep.answers);
    if (!ok) { await reactWithEmoji(sock, chatId, msg, '❌'); activeSecretSessions.delete(sessionKey); return true; }
    await reactWithEmoji(sock, chatId, msg, '✅');
    session.stepIndex += 1;
    if (session.stepIndex >= session.steps.length) { activeSecretSessions.delete(sessionKey); await sendSecretCommandsList(sock, chatId, msg); return true; }
    await safeSend(sock, chatId, { text: session.steps[session.stepIndex].prompt }, msg); return true;
  }
  return false;
}

async function handlePendingShopReply(sock, chatId, msg, senderJid, text) {
  const actionKey = getShopActionKey(chatId, senderJid);
  const pending = pendingShopActions.get(actionKey);
  if (!pending) return false;
  const quotedId = getQuotedStanzaId(msg);
  const mentioned = getMentionedJids(msg);
  const unwrapped = unwrapMessage(msg?.message);
  const hasImage = Boolean(unwrapped?.imageMessage);
  if (pending.type === 'sticker_request' && quotedId === pending.botMsgId && text) {
    pendingShopActions.delete(actionKey);
    await safeSend(sock, chatId, { text: `*🌙تفاصيل طلب الملصقات🌙*\n*🌙الطلب: ${text}🌙*\n*🌙@${FOUNDER_ID}🌙*`, mentions: [`${FOUNDER_ID}@s.whatsapp.net`, senderJid] }, msg);
    return true;
  }
  if (pending.type === 'change_nickname') {
    const profile = getUserProfile(senderJid);
    if (!pending.nicknameSaved && text && !text.startsWith('.')) {
      profile.title = text; savePersistentData(); pending.nicknameSaved = true;
      await safeSend(sock, chatId, { text: `*🌙تم حفظ اللقب ${text}🌙*` }, msg);
      if (pending.avatarSaved) pendingShopActions.delete(actionKey);
      return true;
    }
    if (!pending.avatarSaved && hasImage) {
      const stream = await downloadContentFromMessage(unwrapped.imageMessage, 'image');
      const chunks = []; for await (const c of stream) chunks.push(c);
      const filePath = path.join(AVATARS_DIR, `${normalizeId(senderJid) || 'user'}.jpg`);
      fs.writeFileSync(filePath, Buffer.concat(chunks));
      profile.avatarPath = filePath; savePersistentData(); pending.avatarSaved = true;
      await safeSend(sock, chatId, { text: '*🌙تم حفظ الصورة🌙*' }, msg);
      if (pending.nicknameSaved) pendingShopActions.delete(actionKey);
      return true;
    }
  }
  if (pending.type === 'warning_decree' && quotedId === pending.botMsgId && mentioned.length > 0) {
    const targetJid = mentioned[0];
    pendingShopActions.delete(actionKey);
    const targetProfile = getUserProfile(targetJid);
    if (targetProfile.shield) { targetProfile.shield = false; savePersistentData(); await safeSend(sock, chatId, { text: '*🌙تم حمايتك من الانذار🌙*', mentions: [targetJid] }, msg); return true; }
    targetProfile.warnings.push(Date.now()); savePersistentData();
    await safeSend(sock, chatId, { text: `*🌙تم اعطاء انذار ل @${normalizeId(targetJid)}🌙*`, mentions: [targetJid] }, msg);
    return true;
  }
  return false;
}

async function handleLuckyCardCommand(sock, chatId, msg, senderJid, text) {
  if (text === '.حظ' || text.startsWith('.حظ ')) {
    if (!isFounderSender(sock, msg)) return false;
    const mentioned = getMentionedJids(msg);
    const targetJid = mentioned[0] || senderJid;
    const targetProfile = getUserProfile(targetJid);
    targetProfile.luckyBoostUntil = Date.now() + 24 * 60 * 60 * 1000;
    savePersistentData();
    await reactWithEmoji(sock, chatId, msg, '🍀');
    await safeSend(sock, chatId, { text: `*🌙🍀تم ارفاع حظ @${normalizeId(targetJid)}🍀🌙*`, mentions: [targetJid] }, msg);
    return true;
  }
  return false;
}

async function handleLuckyNumberChoice(sock, chatId, msg, senderJid, text) {
  const choice = String(text || '').trim();
  if (choice !== '1' && choice !== '2' && choice !== '3') return false;
  const key = `${chatId}::${getUserKey(senderJid) || senderJid}`;
  const session = activeLuckyCardSessions.get(key);
  if (!session) return false;
  const rewardType = session.slots[choice];
  const profile = getUserProfile(senderJid);
  const boosted = Number(profile.luckyBoostUntil || 0) > Date.now();
  const { amount, rarity } = rollLuckyTier(rewardType, boosted);
  let emoji = '💵', label = 'فلوس💵';
  if (rewardType === 'money') { if (!isUserInfiniteMoney(profile)) profile.money = (toBigIntSafe(profile.money) + BigInt(amount)).toString(); }
  else if (rewardType === 'wins') { emoji = '🏆'; label = 'انتصارات🏆'; if (!profile.infiniteWins && !isInfinitySymbol(profile.wins)) profile.wins = Number(profile.wins || 0) + amount; }
  else { emoji = '🔥'; label = 'ستريك🔥'; if (!profile.infiniteStreak && !isInfinitySymbol(profile.streak)) profile.streak = Number(profile.streak || 0) + amount; }
  savePersistentData();
  session.slots = shuffleLuckySlots();
  activeLuckyCardSessions.delete(key);
  await reactWithEmoji(sock, chatId, msg, emoji);
  await safeSend(sock, chatId, {
    text: ['*🌙🍀LUCKY CARD🍀🌙*', `*🌙🍀الجائزة: ${label}🍀🌙*`, `*🌙🍀الندرة: ${rarity}🍀🌙*`, `*🌙🍀العدد: ${amount}🍀🌙*`, `*🌙🍀الرقم المختار: ${choice}🍀🌙*`, '*🌙🍀سعر البطاقة: 250LC🍀🌙*', '*🌙🍀نتمنى لك حظاً موفقاً دائماً🍀🌙*', '*🌙🍀𝐿𝑈𝐶𝐾𝑌 𝐶𝐴𝑅𝐷🍀🌙*'].join('\n')
  }, msg);
  return true;
}

async function handleLunarShopCommands(sock, chatId, msg, senderJid, text) {
  if (text === '.متجر') { await reactWithEmoji(sock, chatId, msg, '🏪'); await safeSend(sock, chatId, { text: LUNAR_SHOP_MENU_TEXT }, msg); return true; }
  if (text === '.حقيبة') {
    await reactWithEmoji(sock, chatId, msg, '💼');
    const profile = getUserProfile(senderJid);
    const entries = Object.entries(profile.bag || {}).filter(([, qty]) => Number(qty) > 0);
    const lines = entries.length ? entries.map(([n, q]) => `_*🌙${n} ${q}🌙*_`) : ['_*🌙حقيبتك فارغة🌙*_'];
    await safeSend(sock, chatId, { text: ['_*🌙LUNAR BAG🌙*_', ...lines, '_*🌙لاستعمال منتج اكتب🌙*_', '_*🌙.استعمال اسم المنتج🌙*_', '_*🌙LUNAR BAG🌙*_'].join('\n') }, msg);
    return true;
  }
  if (text === '.شراء' || text.startsWith('.شراء ')) {
    const itemName = text.slice('.شراء'.length).trim();
    const item = LUNAR_SHOP_ITEMS.find((i) => i.name === itemName);
    if (!item) { await reactWithEmoji(sock, chatId, msg, '❌'); await safeSend(sock, chatId, { text: '*🌙هذا المنتج غير موجود🌙*' }, msg); return true; }
    const profile = getUserProfile(senderJid);
    const isInf = isUserInfiniteMoney(profile);
    const bal = toBigIntSafe(profile.money);
    if (!isInf && bal < BigInt(item.price)) { await reactWithEmoji(sock, chatId, msg, '❌'); await safeSend(sock, chatId, { text: '*🌙ليس معك مال كافي🌙*' }, msg); return true; }
    if (!isInf) profile.money = (bal - BigInt(item.price)).toString();
    addItemToUserBag(profile, item.name, 1); savePersistentData();
    if (item.name === LUCKY_CARD_ITEM_NAME) { await reactWithEmoji(sock, chatId, msg, '🍀'); await safeSend(sock, chatId, { text: '*🌙تم شراء بطاقة الحظ🌙*' }, msg); return true; }
    await reactWithEmoji(sock, chatId, msg, '💸'); await safeSend(sock, chatId, { text: `*🌙تم شراء ${item.name}🌙*` }, msg); return true;
  }
  if (text === '.استعمال' || text.startsWith('.استعمال ')) {
    const itemName = text.slice('.استعمال'.length).trim();
    if (!itemName) { await reactWithEmoji(sock, chatId, msg, '❌'); await safeSend(sock, chatId, { text: '*🌙اكتب اسم المنتج بعد الأمر، مثال: .استعمال بطاقة الحظ🌙*' }, msg); return true; }
    const profile = getUserProfile(senderJid);
    if (!profile.bag || !profile.bag[itemName] || Number(profile.bag[itemName]) <= 0) { await reactWithEmoji(sock, chatId, msg, '❌'); await safeSend(sock, chatId, { text: '*🌙هذا المنتج غير موجود معك🌙*' }, msg); return true; }
    removeItemFromUserBag(profile, itemName, 1); savePersistentData();
    if (itemName === LUCKY_CARD_ITEM_NAME) {
      const key = `${chatId}::${getUserKey(senderJid) || senderJid}`;
      activeLuckyCardSessions.set(key, { slots: shuffleLuckySlots(), createdAt: Date.now() });
      await reactWithEmoji(sock, chatId, msg, '🍀');
      await safeSend(sock, chatId, { text: ['*🌙🍀𝐿𝑈𝐶𝐾𝑌 𝐶𝐴𝑅𝐷🍀🌙*', '*🌙🍀اختر رقم🍀🌙*', '*🌙🍀1🍀🌙*', '*🌙🍀2🍀🌙*', '*🌙🍀3🍀🌙*', '*🌙🍀𝐿𝑈𝐶𝐾𝑌 𝐶𝐴𝑅𝐷🍀🌙*'].join('\n') }, msg);
      return true;
    }
    const actionKey = getShopActionKey(chatId, senderJid);
    if (itemName === 'طلب ملصقات') { await reactWithEmoji(sock, chatId, msg, '✨'); const s = await safeSend(sock, chatId, { text: '*🌙تم استعمال طلب ملصقات🌙*\n*🌙اكتب اسم الطلب بالرد على هذه الرسالة🌙*' }, msg); pendingShopActions.set(actionKey, { type: 'sticker_request', botMsgId: s?.key?.id || null }); return true; }
    if (itemName === 'تغيير اللقب') { await reactWithEmoji(sock, chatId, msg, '🪪'); const s = await safeSend(sock, chatId, { text: '*🌙تم استعمال تغيير اللقب🌙*\n*🌙اختر لقب وارسل صورة🌙*' }, msg); pendingShopActions.set(actionKey, { type: 'change_nickname', botMsgId: s?.key?.id || null, nicknameSaved: false, avatarSaved: false }); return true; }
    if (itemName === 'محو انذار') { await reactWithEmoji(sock, chatId, msg, '📛'); if (profile.warnings.length) { profile.warnings.pop(); savePersistentData(); await safeSend(sock, chatId, { text: '*🌙تم محو انذار من انذاراتك🌙*' }, msg); } return true; }
    if (itemName === 'درع الحماية') { await reactWithEmoji(sock, chatId, msg, '🛡'); profile.shield = true; savePersistentData(); await safeSend(sock, chatId, { text: '*🌙سيتم حمايتك من 1 انذار🌙*' }, msg); return true; }
    if (itemName === 'مرسوم الانذار') { await reactWithEmoji(sock, chatId, msg, '⚠️'); const s = await safeSend(sock, chatId, { text: '*🌙منشن شخص ليأخذ انذار🌙*' }, msg); pendingShopActions.set(actionKey, { type: 'warning_decree', botMsgId: s?.key?.id || null }); return true; }
    if (itemName === 'صندوق الجوائز') { await reactWithEmoji(sock, chatId, msg, '🎁'); const prize = drawWeightedShopPrize(); addItemToUserBag(profile, prize.name, 1); savePersistentData(); await safeSend(sock, chatId, { text: `*🌙ربحت: ${prize.name} من المتجر🌙*` }, msg); return true; }
    await reactWithEmoji(sock, chatId, msg, '✅'); await safeSend(sock, chatId, { text: `*🌙تم استعمال ${itemName}🌙*` }, msg); return true;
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
  if (m.protocolMessage?.type === 0 && m.protocolMessage?.key?.id) return `__DELETE__::${m.protocolMessage.key.id}`;
  return "";
}
function isBotOwnReply(msg, text) {
  if (msg?.key?.id && botSentMsgIds.has(msg.key.id)) return true;
  const t = String(text || "").trim();
  if (!t) return true;
  if (t.startsWith(".")) return false;
  return ["[Lunar-AI]", "Lunar Connected", "LUNAR MENU", "LUNAR MINIGAMES", "LUNAR SHOP", "LUNAR BAG", "LUCKY CARD", "𝐿𝑈𝐶𝐾𝑌 𝐶𝐴𝑅𝐷", "فكك الكلمة", "ركب الكلمة", "ما هو هذا العلم", "اكتب الجملة", "ما هي الاجابة", "مبروك لقد فزت"].some((k) => t.includes(k));
}
async function safeSend(sock, jid, content, quoted) {
  try {
    const sent = await sock.sendMessage(jid, content, quoted ? { quoted } : undefined);
    if (sent?.key?.id) { botSentMsgIds.add(sent.key.id); if (botSentMsgIds.size > 1500) botSentMsgIds.delete(botSentMsgIds.values().next().value); }
    return sent;
  } catch (_) { return null; }
}
function scheduleReconnect(delayMs = 3500) { if (reconnectTimer) clearTimeout(reconnectTimer); isStarting = false; reconnectTimer = setTimeout(() => { reconnectTimer = null; startBot(); }, delayMs); }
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
    `*🌙انـذا📛ـرات: ${profile.warnings.length}🌙*`,
    `*🌙الانـتـ🏆ـصـارات: ${profile.infiniteWins ? '∞' : profile.wins}🌙*`
  ].join('\n');
}
function extractCommandArgsWithoutMentions(fullText, commandPrefix) { return fullText.slice(commandPrefix.length).replace(/@[0-9]+/g, '').trim(); }

async function handleLunarExtraGameCommands(sock, chatId, msg, text, isFromMe = false) {
  const isGuild = getStrictConfiguredMode(chatId) === 'guild';
  if (text === ".العاب" || text === ".ألعاب") { if (isGuild) await reactWithEmoji(sock, chatId, msg, '🎮'); await safeSend(sock, chatId, { text: NEW_LUNAR_GAMES_LIST }, msg); return true; }
  if (text === ".شرح" || text.startsWith(".شرح ")) { if (isGuild) await reactWithEmoji(sock, chatId, msg, '📖'); await safeSend(sock, chatId, { text: "*🌙شرح الالعاب: تفكيك، تركيب، اعلام، سؤال، كتابة🌙*" }, msg); return true; }
  if (text === ".كتابة") {
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '⌨️');
    if (!canPlayGamesInChat(chatId, msg, isFromMe, sock)) { await safeSend(sock, chatId, { text: GAMES_BANNED_MESSAGE }, msg); return true; }
    const quote = LUNAR_QUOTES[Math.floor(Math.random() * LUNAR_QUOTES.length)];
    activeMinigameRounds.set(chatId, { type: "typing", target: quote, attempts: new Map(), startedAt: Date.now() });
    await safeSend(sock, chatId, { text: "*🌙اكتب الجملة🌙*\n*🌙" + quote + "🌙*" }, msg); return true;
  }
  if (text === ".سؤال") {
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '❓');
    if (!canPlayGamesInChat(chatId, msg, isFromMe, sock)) { await safeSend(sock, chatId, { text: GAMES_BANNED_MESSAGE }, msg); return true; }
    const riddle = LUNAR_RIDDLES[Math.floor(Math.random() * LUNAR_RIDDLES.length)];
    activeMinigameRounds.set(chatId, { type: "riddle", answers: riddle.a, displayAnswer: riddle.a[0], attempts: new Map(), startedAt: Date.now() });
    await safeSend(sock, chatId, { text: "*🌙ما هي الاجابة🌙*\n*🌙" + riddle.q + "🌙*" }, msg); return true;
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
  const senderJid = getPrimarySenderJid(msg) || sock.user?.id || '';
  const text = getMessageText(msg);
  if (!text) { if (unwrapMessage(msg?.message)?.imageMessage && !isChatMuted(chatId)) await handlePendingShopReply(sock, chatId, msg, senderJid, ''); return; }
  if (text.startsWith("__DELETE__::")) { recordDeletedMessage(chatId, text.slice("__DELETE__::".length).trim()); return; }
  recordIncomingMessageForDeleteLog(chatId, msg, text);
  if (isBotOwnReply(msg, text)) return;

  const auth = getAuthState(sock, msg);
  const isFromMe = auth.isFromMe;
  const isStrictAdmin = await isStrictThreeAdmin(sock, chatId, msg);
  const isGuild = getStrictConfiguredMode(chatId) === 'guild';

  if (isAntiLinkEnabled(chatId) && !isStrictAdmin && containsLinkInText(text)) {
    try { await sock.sendMessage(chatId, { delete: { remoteJid: msg.key.remoteJid || chatId, fromMe: Boolean(msg.key.fromMe), id: msg.key.id, ...(msg.key.participant ? { participant: msg.key.participant } : {}) } }); } catch (_) {}
    return;
  }
  if (text === '.تشغيل') { if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg); setChatMuted(chatId, false); await reactWithEmoji(sock, chatId, msg, '▶️'); return void await safeSend(sock, chatId, { text: '*🌙تم تشغيل البوت🌙*' }, msg); }
  if (text === '.ايقاف') { if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg); setChatMuted(chatId, true); await reactWithEmoji(sock, chatId, msg, '⏸'); return void await safeSend(sock, chatId, { text: '*🌙تم ايقاف البوت🌙*' }, msg); }
  if (isChatMuted(chatId)) return;

  if (await handleFounderSecretCommands(sock, chatId, msg, text)) return;
  if (await handleActiveSecretSessionReply(sock, chatId, msg, text)) return;
  if (await handlePendingShopReply(sock, chatId, msg, senderJid, text)) return;
  if (await handleLuckyCardCommand(sock, chatId, msg, senderJid, text)) return;
  if (await handleLuckyNumberChoice(sock, chatId, msg, senderJid, text)) return;
  if (await handleLunarShopCommands(sock, chatId, msg, senderJid, text)) return;

  if (text === ".مود النقابة" || text === ".مود الاساسي" || text === ".مود الأساسي" || text === ".مود") {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    if (text === ".مود النقابة") { applyAuthorizedMode('guild', chatId); return void await safeSend(sock, chatId, { text: "*🌙تم تفعيل مود النقابة🌙*" }, msg); }
    if (text === ".مود الاساسي" || text === ".مود الأساسي") { applyAuthorizedMode('basic', chatId); return void await safeSend(sock, chatId, { text: "*🌙تم تفعيل مود الاساسي🌙*" }, msg); }
    return void await safeSend(sock, chatId, { text: '*🌙اكتب .مود اسم مثلا: .مود النقابة🌙*' }, msg);
  }
  if (text === ".تست") {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    await reactWithEmoji(sock, chatId, msg, '🌙');
    await safeSend(sock, chatId, { text: '_*🌙Lunar Connected🌙*_' }, msg);
    const picked = pickWeightedTstVideoBuffer(chatId);
    if (picked?.buf) { await safeSend(sock, chatId, { video: picked.buf, ptv: true }, msg); return; }
    return void await safeSend(sock, chatId, { text: '*🌙لم يتم العثور على فيديوهات مناسبة في TstCMDLB🌙*' }, msg);
  }
  if (await handleLunarExtraGameCommands(sock, chatId, msg, text, isFromMe)) return;
  if (!text.startsWith(".") && await checkAndHandleGameWinner(sock, chatId, msg, senderJid, text, isFromMe)) return;
  if (senderJid) recordDailyStreakMessage(senderJid);

  if (text === '.قفل') { if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg); await setGroupAnnouncementMode(sock, chatId, true); return void await safeSend(sock, chatId, { text: '*🌙تم قفل الشات للاعضاء🌙*' }, msg); }
  if (text === '.فتح') { if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg); await setGroupAnnouncementMode(sock, chatId, false); return void await safeSend(sock, chatId, { text: '*🌙تم فتح الشات للكل🌙*' }, msg); }

  const quotedId = getQuotedStanzaId(msg);
  if (quotedId && (text === '1' || text === '2')) {
    const songEntry = pendingSongRequests.get(quotedId);
    if (songEntry && songEntry.chatId === chatId) {
      await safeSend(sock, chatId, { text: text === '1' ? '*🌙جاري التحميل صوت فويس🌙*' : '*🌙جاري التحميل فيديو🌙*' }, msg);
      try {
        const downloaded = await downloadSongMedia(songEntry.info, text);
        if (downloaded.type === 'audio') await safeSend(sock, chatId, { audio: fs.readFileSync(downloaded.filePath), mimetype: 'audio/mp4', ptt: false }, msg);
        else await safeSend(sock, chatId, { video: fs.readFileSync(downloaded.filePath), mimetype: 'video/mp4', caption: `*🌙${songEntry.info.title}🌙*` }, msg);
        try { fs.unlinkSync(downloaded.filePath); } catch (_) {}
      } catch (_) { await safeSend(sock, chatId, { text: '*🌙تعذر تحميل الاغنية حاليا🌙*' }, msg); }
      return;
    }
  }

  if (activeGames.has(chatId)) {
    const game = activeGames.get(chatId);
    if (canPlayGamesInChat(chatId, msg, isFromMe, sock) && (!game.onlyAdmin || isStrictAdmin)) {
      if (hasExhaustedAttempts(game, senderJid)) return;
      if (text === game.answer || normalizeGameText(text) === normalizeGameText(game.answer)) {
        await reactWithEmoji(sock, chatId, msg, '✅'); activeGames.delete(chatId);
        if (shouldCountWinForSender(chatId, msg, isFromMe, sock)) {
          awardLunarCoinsToWinner(senderJid, 5);
          return void await safeSend(sock, chatId, { text: buildGameWinMessage(senderJid, game.answer, game.label || 'لعبة'), mentions: [senderJid] }, msg);
        }
        return void await safeSend(sock, chatId, { text: `${WIN_MESSAGE}\n*🌙الإجابة: ${game.answer}🌙*` }, msg);
      }
      await reactWithEmoji(sock, chatId, msg, '❌');
      const { left, exhausted } = recordWrongGameAttempt(game, senderJid);
      return void await safeSend(sock, chatId, { text: exhausted ? '*🌙لقد خسرت وانتهت فرصك🌙*' : `*🌙فاضل لك ${left} فرصة🌙*` }, msg);
    }
  }

  // الـ AI يرد على الكل عند تفعيل .سويتش
  if (!text.startsWith(".") && text !== "1" && text !== "2" && text !== "3" && isAiModeEnabled(getUserProfile(senderJid), chatId, senderJid)) {
    const cleanPrompt = text.replace(/@[^\s]+/g, "").trim() || text.trim();
    const aiReply = await generateLunarAiReply(cleanPrompt, senderJid, chatId);
    return void await safeSend(sock, chatId, { text: "*🌙" + aiReply + "🌙*" }, msg);
  }

  if (text === ".صور" || text.startsWith(".صور ")) return void await handleLunarImagesCommand(sock, chatId, msg, text.slice(4).trim());
  if (text === ".اوامر" || text === ".أوامر") {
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
      const captionText = [`*🌙اسم الاغنية: ${info.title}🌙*`, `*🌙اسم المغني: ${info.singer}🌙*`, `*🌙عدد مشاهدات: ${info.views}🌙*`, `*🌙تاريخ: ${info.uploadDate}🌙*`, `*🌙لغة: ${info.language}🌙*`, '*🌙1 (MP3)🌙*', '*🌙2 (MP4)🌙*'].join('\n');
      const thumbBuf = await downloadImageBuffer(info.thumbnail);
      const sentCard = thumbBuf ? await safeSend(sock, chatId, { image: thumbBuf, caption: captionText }, msg) : await safeSend(sock, chatId, { text: captionText }, msg);
      if (sentCard?.key?.id) pendingSongRequests.set(sentCard.key.id, { chatId, info, createdAt: Date.now() });
    } catch (_) { await safeSend(sock, chatId, { text: '*🌙لم يتم العثور على الاغنية🌙*' }, msg); }
    return;
  }
  if (text === ".سويتش" || text.startsWith(".سويتش ")) {
    if (!isStrictAdmin) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const currentlyAi = Boolean(getActiveSwitchSession(chatId, senderJid)?.active);
    if (currentlyAi) { closeSwitchSession(chatId, senderJid); await reactWithEmoji(sock, chatId, msg, '⏸'); return void await safeSend(sock, chatId, { text: "*🌙تم الرجوع لمود البوت🌙*" }, msg); }
    openSwitchSession(chatId, senderJid); await reactWithEmoji(sock, chatId, msg, '▶️'); return void await safeSend(sock, chatId, { text: "_*🌙تم التبديل لمود Lunar-AI🌙*_" }, msg);
  }
  if (text === '.منشن' || text.startsWith('.منشن ')) {
    if (!isStrictAdmin || !chatId.endsWith('@g.us')) return;
    const meta = await getCachedGroupMetadata(sock, chatId);
    const memberJids = (meta?.participants || []).map((p) => p.id).filter(Boolean);
    if (memberJids.length) await safeSend(sock, chatId, { text: `${text.slice('.منشن'.length).trim() || 'ميتين'}:\n${memberJids.map((id) => `@${normalizeId(id) || id.split('@')[0]}`).join(' ')}`, mentions: memberJids }, msg);
    return;
  }
  if (text === '.القاب' && chatId.endsWith('@g.us')) {
    const meta = await getCachedGroupMetadata(sock, chatId);
    const memberJids = [], memberLines = [];
    for (const p of meta?.participants || []) { if (!p.id) continue; memberJids.push(p.id); memberLines.push(`*🌙@${normalizeId(p.id)} = ${getUserProfile(p.id).title || 'بدون لقب'}🌙*`); }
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
    const chunks = []; for await (const c of stream) chunks.push(c);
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
    await kickGroupMember(sock, chatId, mentioned[0]); return;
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
  if (text === '.تفكيك') {
    if (!canPlayGamesInChat(chatId, msg, isFromMe, sock)) return void await safeSend(sock, chatId, { text: GAMES_BANNED_MESSAGE }, msg);
    const chosen = characters[Math.floor(Math.random() * characters.length)];
    activeGames.set(chatId, { type: 'tafkik', label: 'تفكيك', answer: formatSpaced(chosen), attempts: new Map(), onlyAdmin: false });
    return void await safeSend(sock, chatId, { text: `*🌙فكك الكلمة🌙*\n*🌙${chosen}🌙*` }, msg);
  }
  if (text === '.تركيب') {
    if (!canPlayGamesInChat(chatId, msg, isFromMe, sock)) return void await safeSend(sock, chatId, { text: GAMES_BANNED_MESSAGE }, msg);
    const chosen = characters[Math.floor(Math.random() * characters.length)];
    activeGames.set(chatId, { type: 'tarkib', label: 'تركيب', answer: chosen, attempts: new Map(), onlyAdmin: false });
    return void await safeSend(sock, chatId, { text: `*🌙ركب الكلمة🌙*\n*🌙${formatSpaced(chosen)}🌙*` }, msg);
  }
  if (text === '.اعلام') {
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
      version, logger: P({ level: 'silent' }), auth: state,
      browser: Browsers.ubuntu('Chrome'), keepAliveIntervalMs: 25000, connectTimeoutMs: 60000
    });
    activeSock = sock;
    sock.ev.on('creds.update', saveCreds);
    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update;
      if (qr) { console.log('\n=== SCAN QR CODE ===\n'); qrcode.generate(qr, { small: true }); }
      if (connection === 'close') {
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        if (statusCode === DisconnectReason.loggedOut) { isStarting = false; return; }
        scheduleReconnect(statusCode === 428 ? 12000 : 6000);
      } else if (connection === 'open') { isStarting = false; console.log('CONNECTED'); }
    });
    sock.ev.on('messages.upsert', async ({ messages }) => {
      if (!Array.isArray(messages)) return;
      for (const msg of messages) await handleIncomingMessage(sock, msg);
    });
  } catch (_) { scheduleReconnect(5000); }
}

startBot();
