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
const OWNER_ONLY_MESSAGE = '*🌙هذا الامر للمؤسس فقط🌙*';
const ADMIN_ONLY_MESSAGE = '*🌙هذا الأمر للادمن فقط🌙*';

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
  '214933803393091'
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
const MAX_TST_FALLBACK_BYTES = 25 * 1024 * 1024;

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
  'YE.mp4', 'YOGJ.mp4', 'ZN.mp4', 'TML.mp4'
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
  { name: 'صندوق الجوائز', price: 500, emoji: '🎁' },
  { name: 'بطاقة الحظ', price: 200, emoji: '🍀' },
  { name: 'رتبة التاج الملكي', price: 10000, emoji: '👑' }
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
    const b1 = getValidMediaBuffer(p1, 1024, MAX_TST_FALLBACK_BYTES);
    if (b1) return { buf: b1, name: 'Sukunaedit.mp4', folder: dir };
    const p2 = path.join(dir, 'Sukunaedit2.mp4');
    const b2 = getValidMediaBuffer(p2, 1024, MAX_TST_FALLBACK_BYTES);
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

function getOrderedTstVideoNames() {
  const baseList = Array.isArray(TST_VIDEO_NAMES) ? TST_VIDEO_NAMES : [];
  const ordered = [];
  const seen = new Set();

  for (const name of baseList) {
    const cleanName = String(name || '').trim();
    if (!cleanName) continue;
    const key = cleanName.toLowerCase();
    if (seen.has(key) || BLOCKED_VIDEO_NAMES.has(key)) continue;
    seen.add(key);
    ordered.push(cleanName);
  }

  return ordered;
}

function findTstVideoFileByName(targetName) {
  const lowTarget = String(targetName || '').trim().toLowerCase();
  if (!lowTarget || BLOCKED_VIDEO_NAMES.has(lowTarget)) return null;

  const folders = getTstFolderCandidates().filter((dir) => {
    try {
      return fs.existsSync(dir) && fs.statSync(dir).isDirectory();
    } catch (_) {
      return false;
    }
  });

  for (const dir of folders) {
    let entries = [];
    try {
      entries = fs.readdirSync(dir);
    } catch (_) {
      continue;
    }
    const matchedEntry = entries.find((entry) => String(entry).toLowerCase() === lowTarget);
    if (!matchedEntry) continue;

    const fullPath = path.join(dir, matchedEntry);
    let buf = getValidMediaBuffer(fullPath, 1024, MAX_TST_VIDEO_BYTES);
    if (!buf) {
      try {
        const st = fs.statSync(fullPath);
        if (st.isFile() && st.size >= 1024 && st.size <= MAX_TST_FALLBACK_BYTES) {
          buf = fs.readFileSync(fullPath);
        }
      } catch (_) {}
    }

    if (buf) {
      return { buf, name: matchedEntry, folder: dir };
    }
  }

  return null;
}

function pickOrderedTstVideoByIndex(indexOneBased) {
  const orderedNames = getOrderedTstVideoNames();
  const total = orderedNames.length;
  const idx = Number(indexOneBased);
  if (!Number.isInteger(idx) || idx < 1 || idx > total) {
    return { error: 'out_of_range', total };
  }

  const chosenName = orderedNames[idx - 1];
  const found = findTstVideoFileByName(chosenName);
  if (!found) {
    return { error: 'missing_file', total, name: chosenName };
  }

  return { ...found, index: idx, total };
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
const processedIds = new Set();
const botSentMsgIds = new Set();
const knownAdminIds = new Set();
const mutedChats = new Map();
const gamesBannedChats = new Map();
const userGamesBanned = new Map();
const adminWinEnabledChats = new Map();
const activeSwitchSessions = new Map();
const activeSecretSessions = new Map();
const groupMetaCache = new Map();
const heartEvents = new Map();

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
        if (Array.isArray(list)) deletedMessagesStore.set(chatId, list.slice(-100));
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
  } catch (_) { return null; }
}

function toBigIntSafe(val) {
  if (isInfinitySymbol(val)) return 0n;
  if (typeof val === 'bigint') return val >= 0n ? val : 0n;
  const cleaned = normalizeDigits(val ?? '0');
  if (!cleaned) return 0n;
  try {
    const n = BigInt(cleaned);
    return n >= 0n ? n : 0n;
  } catch (_) { return 0n; }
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
  } catch (_) { return null; }
}

function mergeUserEntry(target, incoming) {
  if (!incoming || typeof incoming !== 'object') return target;
  if (incoming.title) target.title = incoming.title;
  if (incoming.rank) target.rank = incoming.rank;
  if (incoming.avatarPath && fs.existsSync(incoming.avatarPath)) target.avatarPath = incoming.avatarPath;

  if (isInfinitySymbol(incoming.money) || incoming.infiniteMoney) {
    target.infiniteMoney = true; target.money = '∞';
  } else if (!target.infiniteMoney) {
    const tVal = toBigIntSafe(target.money);
    const iVal = toBigIntSafe(incoming.money);
    target.money = (iVal > tVal ? iVal : tVal).toString();
  }

  if (isInfinitySymbol(incoming.streak) || incoming.infiniteStreak) {
    target.infiniteStreak = true; target.streak = '∞';
  } else if (!target.infiniteStreak && typeof incoming.streak === 'number' && incoming.streak > Number(target.streak || 0)) {
    target.streak = incoming.streak;
  }

  if (isInfinitySymbol(incoming.wins) || incoming.infiniteWins) {
    target.infiniteWins = true; target.wins = '∞';
  } else if (!target.infiniteWins && typeof incoming.wins === 'number' && incoming.wins > Number(target.wins || 0)) {
    target.wins = incoming.wins;
  }

  if (incoming.infiniteWarnings) target.infiniteWarnings = true;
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
        warnings: [], infiniteWarnings: false, wins: 0, infiniteWins: false,
        avatarPath: null, bag: {}, shield: false, luckyBoostUntil: 0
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
    extraFounders: Array.isArray(source.extraFounders) ? [...new Set(source.extraFounders.map(normalizeDigits).filter(Boolean))] : [],
    extraAdmins: Array.isArray(source.extraAdmins) ? [...new Set(source.extraAdmins.map(normalizeDigits).filter(Boolean))] : [],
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
if (!db.secretConfig || typeof db.secretConfig !== 'object') db.secretConfig = { password: null, overrides: {}, customQuestions: [] };
if (!Array.isArray(db.secretConfig.customQuestions)) db.secretConfig.customQuestions = [];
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
      warnings: [], infiniteWarnings: false, wins: 0, infiniteWins: false,
      avatarPath: null, bag: {}, shield: false, luckyBoostUntil: 0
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

  u.infiniteWarnings = Boolean(u.infiniteWarnings);
  if (typeof u.dailyMsgs !== 'number') u.dailyMsgs = Number(u.dailyMsgs) || 0;
  if (!u.streakWindowStart) u.streakWindowStart = Date.now();
  const now = Date.now();
  const filtered = u.warnings.filter((ts) => now - ts < THREE_DAYS_MS);
  if (filtered.length !== u.warnings.length) { u.warnings = filtered; savePersistentData(); }
  return u;
}

const WIN_MESSAGE = '*🌙مبروك لقد فزت🌙*';
const GAMES_BANNED_MESSAGE = '*🌙الالعاب مقفولة حاليا🌙*';
const MAX_GAME_ATTEMPTS = 3;

const NEW_LUNAR_MENU = [
  "*🌙👑اوامر المؤسس👑🌙*",
  "*🌙سكريت—فتح الاوامر السرية🌙*",
  "*🌙تعيين باس—اضافة باس🌙*",
  "*🌙ازالة باس—حذف الباس🌙*",
  "*🌙تعيين سؤال—اضافة سؤال🌙*",
  "*🌙تعيين اجابة—تغيير اجابة🌙*",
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
  "*🌙فعالية القلوب—فتح فعالية القلوب🌙*",
  "*🌙بدء الفعالية—بدء فعالية القلوب🌙*",
  "*🌙مشاركة @شخص—تسجيل لشخص🌙*",
  "*🌙الغاء الفعالية—الغاء فعالية القلوب🌙*",
  "*🌙🎮اوامر الالعاب🎮🌙*",
  "*🌙تفكيك—تفكيك اسم شخصية🌙*",
  "*🌙تركيب—تركيب اسم شخصية🌙*",
  "*🌙اعلام—علم دولة عشوائي🌙*",
  "*🌙سؤال—فزورة عشوائية🌙*",
  "*🌙كتابة—حكمة عشوائية🌙*",
  "*🌙شرح—شرح اي لعبة🌙*",
  "*🌙🧢اوامر للكل🧢🌙*",
  "*🌙اوامر—معرفة الاوامر🌙*",
  "*🌙بروفايل—فتح بروفايلك🌙*",
  "*🌙منح @شخص—منح شخص🌙*",
  "*🌙متجر—فتح قائمة المتجر🌙*",
  "*🌙حقيبة—فتح حقيبتك لمعرفة ما فيها🌙*",
  "*🌙استعمال اسم المنتج—استعمال منتج🌙*",
  "*🌙مشاركة—مشاركة فالفعالية🌙*",
  "*🌙خصم قلب—خصم قلب من شخص🌙*",
  "*🌙خروج—خروج من الفعالية🌙*"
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

// =====================================================
// =               نظام فعالية القلوب (20 خانة)          =
// =====================================================
const HEART_SLOT_META = [
  { num: '①', color: '💛' }, { num: '②', color: '🧡' }, { num: '③', color: '💙' }, { num: '④', color: '🩵' },
  { num: '⑤', color: '💚' }, { num: '⑥', color: '🤍' }, { num: '⑦', color: '🩶' }, { num: '⑧', color: '🩷' },
  { num: '⑨', color: '🤎' }, { num: '⑩', color: '💜' }, { num: '⑪', color: '❤' }, { num: '⑫', color: '🩷' },
  { num: '⑬', color: '🖤' }, { num: '⑭', color: '💖' }, { num: '⑮', color: '💗' }, { num: '⑯', color: '💝' },
  { num: '⑰', color: '💓' }, { num: '⑱', color: '💘' }, { num: '⑲', color: '❤️‍🔥' }, { num: '⑳', color: '❤️‍🩹' }
];

function sleepMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getHostDisplayName(senderJid) {
  const prof = getUserProfile(senderJid);
  if (prof?.title && String(prof.title).trim()) return String(prof.title).trim();
  const num = normalizeId(senderJid);
  return num || 'المؤسس';
}

function createEmptyHeartSlots() {
  return HEART_SLOT_META.map((meta, idx) => ({
    index: idx, num: meta.num, color: meta.color,
    title: '…لقب…', jid: null, hearts: 3, eliminated: false
  }));
}

function buildHeartEventBoardText(ev) {
  const lines = [
    '*🌙💛فعالية قلوب مملكة 𝐿𝑢𝑛𝑎𝑟💛🌙*',
    `*🌙الـمـقـ👤ـدم: 〔 ${ev.hostName} 〕🌙*`,
    '*🌙💛اسـمـاء الـمـشـاركـيـن💛🌙*'
  ];
  for (const slot of ev.slots) {
    const label = slot.jid ? `…${slot.title}…` : '…لقب…';
    const heartsCount = slot.jid ? Math.max(0, Number(slot.hearts) || 0) : 3;
    const heartsStr = heartsCount > 0 ? slot.color.repeat(heartsCount) : '💔';
    lines.push(`*🌙${slot.num}〔 ${label} 〕${heartsStr}🌙*`);
  }
  lines.push('*🌙تــوقـ✍︎ـيــع🌙*', '*🌙𝑳𝒖𝒏𝒂𝒓 𝑲𝒊𝒏𝒈𝒅𝒐𝒎🌙*');
  return lines.join('\n');
}

function awardLunarCoinsOnly(jid, amount) {
  if (!jid) return;
  const prof = getUserProfile(jid);
  if (!isUserInfiniteMoney(prof)) {
    prof.money = (toBigIntSafe(prof.money) + BigInt(amount)).toString();
  }
  savePersistentData();
}

function getAliveHeartParticipants(ev) {
  return (ev?.slots || []).filter((s) => s.jid && (Number(s.hearts) || 0) > 0);
}

function getAllHeartParticipants(ev) {
  return (ev?.slots || []).filter((s) => s.jid);
}

function getHeartEventWinnerKey(senderJid) {
  return getUserKey(senderJid) || normalizeId(senderJid) || String(senderJid || '').trim();
}

async function startRandomHeartEventRound(sock, chatId, quotedMsg) {
  const ev = heartEvents.get(chatId);
  if (!ev || !ev.started || ev.finished) return;

  ev.pendingEliminatorKey = null;
  ev.pendingEliminatorJid = null;

  await safeSend(sock, chatId, { text: '*🌙3🌙*' }, quotedMsg);
  await sleepMs(1000);
  await safeSend(sock, chatId, { text: '*🌙2🌙*' }, quotedMsg);
  await sleepMs(1000);
  await safeSend(sock, chatId, { text: '*🌙1🌙*' }, quotedMsg);
  await sleepMs(900);

  const gameTypes = ['tafkik', 'tarkib', 'flag', 'riddle', 'typing'];
  const pick = gameTypes[Math.floor(Math.random() * gameTypes.length)];

  if (pick === 'tafkik') {
    const chosen = characters[Math.floor(Math.random() * characters.length)];
    activeGames.set(chatId, { type: 'tafkik', label: 'تفكيك', answer: formatSpaced(chosen), attempts: new Map(), onlyAdmin: false, isHeartEventRound: true });
    await safeSend(sock, chatId, { text: `*🌙فكك الكلمة🌙*\n*🌙${chosen}🌙*` }, quotedMsg);
    return;
  }
  if (pick === 'tarkib') {
    const chosen = characters[Math.floor(Math.random() * characters.length)];
    activeGames.set(chatId, { type: 'tarkib', label: 'تركيب', answer: chosen, attempts: new Map(), onlyAdmin: false, isHeartEventRound: true });
    await safeSend(sock, chatId, { text: `*🌙ركب الكلمة🌙*\n*🌙${formatSpaced(chosen)}🌙*` }, quotedMsg);
    return;
  }
  if (pick === 'flag') {
    const chosenFlag = flagsList[Math.floor(Math.random() * flagsList.length)];
    activeGames.set(chatId, { type: 'flag', label: 'اعلام', answer: chosenFlag.name, attempts: new Map(), onlyAdmin: false, isHeartEventRound: true });
    await safeSend(sock, chatId, { text: `*🌙ما هو هذا العلم🌙*\n*🌙${chosenFlag.flag}🌙*` }, quotedMsg);
    return;
  }
  if (pick === 'riddle') {
    const riddle = LUNAR_RIDDLES[Math.floor(Math.random() * LUNAR_RIDDLES.length)];
    activeMinigameRounds.set(chatId, { type: 'riddle', answers: riddle.a, displayAnswer: riddle.a[0], attempts: new Map(), startedAt: Date.now(), isHeartEventRound: true });
    await safeSend(sock, chatId, { text: `*🌙ما هي الاجابة🌙*\n*🌙${riddle.q}🌙*` }, quotedMsg);
    return;
  }
  const quote = LUNAR_QUOTES[Math.floor(Math.random() * LUNAR_QUOTES.length)];
  activeMinigameRounds.set(chatId, { type: 'typing', target: quote, attempts: new Map(), startedAt: Date.now(), isHeartEventRound: true });
  await safeSend(sock, chatId, { text: `*🌙اكتب الجملة🌙*\n*🌙${quote}🌙*` }, quotedMsg);
}

async function promptHeartEventEliminationAfterWin(sock, chatId, winnerJid, answerText, gameLabel, quotedMsg) {
  const ev = heartEvents.get(chatId);
  const mentionTag = "@" + String(winnerJid || "").split("@")[0];
  await safeSend(sock, chatId, {
    text: [WIN_MESSAGE, `*🌙الفائز: ${mentionTag}🌙*`, `*🌙الاجابة: ${answerText}🌙*`, `*🌙اللعبة: ${gameLabel}🌙*`].join('\n'),
    mentions: winnerJid ? [winnerJid] : []
  }, quotedMsg);

  if (ev && ev.started && !ev.finished) {
    ev.pendingEliminatorKey = getHeartEventWinnerKey(winnerJid);
    ev.pendingEliminatorJid = winnerJid;
    await safeSend(sock, chatId, { text: '*🌙لاختيار شخص اكتب🌙\n*🌙.خصم قلب لقب🌙*' }, quotedMsg);
  }
}

async function finishHeartEventIfNeeded(sock, chatId, quotedMsg) {
  const ev = heartEvents.get(chatId);
  if (!ev || !ev.started || ev.finished) return false;
  const alive = getAliveHeartParticipants(ev);
  if (alive.length > 1) return false;

  ev.finished = true;
  ev.started = false;
  ev.pendingEliminatorKey = null;
  ev.pendingEliminatorJid = null;
  activeGames.delete(chatId);
  activeMinigameRounds.delete(chatId);

  const winner = alive[0] || getAllHeartParticipants(ev)[0];
  const allParticipants = getAllHeartParticipants(ev);
  const others = winner ? allParticipants.filter((p) => p.index !== winner.index) : [];

  if (winner?.jid) awardLunarCoinsOnly(winner.jid, 500);
  for (const p of others) { if (p?.jid) awardLunarCoinsOnly(p.jid, 100); }

  const lines = [
    '*🌙💛فائز فعالية القلوب💛🌙*',
    `*🌙💛الفائز: ${winner ? winner.title : 'لا يوجد'}💛🌙*`,
    '*🌙💛الجائزة: 500LC💛🌙*',
    '*🌙💛باقي المشاركين💛🌙*',
    ...(others.length > 0 ? others.map((p) => `*🌙💛${p.title}💛🌙*`) : ['*🌙💛لا يوجد🌙💛*']),
    '*🌙💛جائزتهم: 100LC💛🌙*'
  ];
  await safeSend(sock, chatId, { text: lines.join('\n') }, quotedMsg);
  return true;
}

// =====================================================
// =               نظام الصلاحيات (مؤسس وأدمن فقط)       =
// =====================================================
async function canUseAdminCommands(sock, chatId, msg) {
  return isPrimaryAdmin(msg, sock);
}

async function requireModeratorCommand(sock, chatId, msg, emoji = null) {
  const allowed = await canUseAdminCommands(sock, chatId, msg);
  if (allowed) {
    if (emoji) await reactWithEmoji(sock, chatId, msg, emoji);
    return true;
  }
  await reactWithEmoji(sock, chatId, msg, '❌');
  await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
  return false;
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

function registerAdminIfMatched(msg, sock) {
  const st = getAuthState(sock, msg);
  if (st.ok) {
    for (const jid of getSenderCandidates(msg, sock)) {
      const num = normalizeId(jid);
      if (num && STRICT_ADMIN_NUMBERS.has(num)) knownAdminIds.add(num);
    }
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
function getQuotedStanzaId(msg) { return getContextInfo(msg)?.stanzaId || null; }
function getQuotedMessageObject(msg) { return unwrapMessage(getContextInfo(msg)?.quotedMessage) || null; }
function getQuotedAudioMessage(msg) { return getQuotedMessageObject(msg)?.audioMessage || null; }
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
function getQuotedImageMessage(msg) { return unwrapMessage(getContextInfo(msg)?.quotedMessage)?.imageMessage || null; }
function isStrictThreeAdmin(msg, sock) { return isPrimaryAdmin(msg, sock); }

function canPlayGamesInChat(chatId, msg, isFromMe, sock) {
  const senderJid = getPrimarySenderJid(msg);
  if (isUserBannedFromGames(chatId, senderJid)) return false;
  if (areGamesBanned(chatId)) return Boolean(isPrimaryAdmin(msg, sock));
  return true;
}

function shouldCountWinForSender(chatId, msg, isFromMe, sock) {
  const ev = heartEvents.get(chatId);
  if (ev && ev.started && !ev.finished) return false;
  if (isGlobalWinLocked(chatId)) return false;
  if (isPrimaryAdmin(msg, sock)) return isAdminWinEnabled(chatId);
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
    const protectedNums = new Set([...KICK_EXEMPT_NUMBERS, botNum].filter(Boolean));
    const toKick = (meta?.participants || []).map((p) => p.id).filter((jid) => jid && !(normalizeId(jid) && protectedNums.has(normalizeId(jid))));
    for (const targetJid of toKick) {
      try { await sock.groupParticipantsUpdate(chatId, [targetJid], 'remove'); } catch (_) {}
    }
  } catch (err) { console.log('KICK ALL ERROR:', err?.message || err); }
}
function formatSpaced(word) { return [...word].join(' '); }

function evalSimpleArithmetic(exprStr) {
  const tokens = exprStr.match(/[0-9]+(?:\.[0-9]+)?|[+\-*/]/g);
  if (!tokens || tokens.length === 0) return null;
  const nums = []; const ops = []; let i = 0;
  if (tokens[0] === "+" || tokens[0] === "-") {
    const firstNum = Number(tokens[1]);
    if (!Number.isFinite(firstNum)) return null;
    nums.push(tokens[0] === "-" ? -firstNum : firstNum); i = 2;
  } else {
    const firstNum = Number(tokens[0]);
    if (!Number.isFinite(firstNum)) return null;
    nums.push(firstNum); i = 1;
  }
  while (i < tokens.length) {
    const op = tokens[i]; const nextTok = tokens[i + 1];
    if (!["+", "-", "*", "/"].includes(op) || !nextTok || !/^[0-9]+(?:\.[0-9]+)?$/.test(nextTok)) return null;
    const val = Number(nextTok);
    if (op === "*" || op === "/") {
      const prev = nums.pop();
      if (op === "/" && val === 0) return null;
      nums.push(op === "*" ? prev * val : prev / val);
    } else { nums.push(val); ops.push(op); }
    i += 2;
  }
  let total = nums[0]; let nIdx = 1;
  for (const op of ops) { const n = nums[nIdx++]; total = op === "+" ? total + n : total - n; }
  return Number.isFinite(total) ? total : null;
}

function trySmartMathAnswer(rawText) {
  const cleaned = String(rawText || "").replace(/[×xX*]/g, "*").replace(/[÷]/g, "/").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[۰-۹]/g, (d) => String("۰۱۲۳٤٥٦٧٨٩".indexOf(d)));
  const match = cleaned.match(/([0-9]+(?:\.[0-9]+)?(?:\s*[+\-*/]\s*[0-9]+(?:\.[0-9]+)?)+)/);
  if (!match) return null;
  const compact = match[1].replace(/\s+/g, "");
  const result = evalSimpleArithmetic(compact);
  if (result === null) return null;
  return "ناتج " + compact.replace(/\*/g, "×").replace(/\//g, "÷") + " يساوي " + result;
}

function openSwitchSession(chatId, senderJid) {
  const key = String(chatId || "");
  const session = { active: true, sessionName: null, messages: [] };
  activeSwitchSessions.set(key, session);
  return session;
}
function closeSwitchSession(chatId, senderJid) { activeSwitchSessions.delete(String(chatId || "")); }
function getActiveSwitchSession(chatId, senderJid) { return activeSwitchSessions.get(String(chatId || "")) || null; }

function extractSpokenName(rawText) {
  const q = String(rawText || "").trim();
  const m = q.match(/(?:ناديني|نادي\s*علي|نادني|قولي|قلي|قول\s*لي|قل\s*لي|اسمي|انا\s+اسمي|أنا\s+اسمي|يا\s+لونار\s+ناديني|يا\s+لونار\s+اسمي)\s+([^\s،.!?؟]+(?:\s+[^\s،.!?؟]+)?)/i);
  if (m && m[1]) {
    const candidate = m[1].replace(/^(بـ|ب|يا)\s*/i, "").trim();
    if (candidate && candidate.length <= 30) return candidate;
  }
  return null;
}

function buildSmartConversationalFallback(promptText, recentMessages, sessionName) {
  const q = String(promptText || "").trim();
  const mathAns = trySmartMathAnswer(q);
  if (mathAns) return sessionName ? sessionName + "، " + mathAns : mathAns;
  const prefix = sessionName ? "يا " + sessionName + "، " : "";
  const prevBot = Array.isArray(recentMessages) ? [...recentMessages].reverse().find((m) => m.role === "assistant")?.content || "" : "";
  if (/(من\s*صنعك|مين\s*صنعك|من\s*طورك|مين\s*طورك|صانعك|مطورك)/i.test(q)) return prefix + "أنا لونار وصنعني DML.";
  if (/(اسمك|مين انت|من انت)/i.test(q)) return prefix + "أنا لونار وصنعني DML، مساعدك النصي في الشات.";
  if (/^(مرحبا|اهلا|أهلا|هلا|السلام|سلام|هاي|hi|hello)/i.test(q)) return prefix + "أهلاً بك، أنا بخير والحمد لله. كيف حالك ووش نقدر نبدأ فيه اليوم؟";
  if (/(كيف حالك|عامل ايه|اخبارك|شلونك|كيفك)/i.test(q)) return prefix + "أنا تمام وزي الفل، شغال ومصحصح معاك. وأنت كيف أمورك؟";
  if (prevBot) return prefix + "فاهم قصدك تمامًا بناءً على كلامنا عن (" + prevBot.replace(/\s+/g, " ").slice(0, 80) + "). كمل الفكرة أو حدد اللي تبي نسويه بالضبط.";
  return prefix + "سمعتك، قول لي إيش تبغى بالضبط وأساعدك فيه.";
}

async function fetchAiResponseText(promptText, historyText, sessionName, timeoutMs) {
  const plainPrompt = String(promptText || "").replace(/[\u{1F300}-\u{1FAFF}]/gu, "").trim() || String(promptText || "").trim();
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
  if (!apiKey) return null;
  const nameInstruction = sessionName ? "في هذه الجلسة فقط، نادي المستخدم باسم (" + sessionName + ") بشكل طبيعي وعفوي من دون حفظه في بروفايله." : "تحدث بالعربية الطبيعية الودودة والمباشرة كأنك تتكلم في شات حقيقي.";
  const systemPrompt = ["اسمك لونار (Lunar) وصانعك ومطورك هو DML فقط، ولا تذكر Google أو جوجل أو أي شركة أخرى أبداً.", "إذا سُئلت عن اسمك أو من صنعك أو من طورك فقل: أنا لونار وصنعني DML.", "أنت مساعد نصي فقط ولا تولّد صورًا أو فيديوهات أو موسيقى.", nameInstruction].join(" ");
  const fullUserText = historyText ? "سياق سابق:\n" + historyText + "\n\nرسالة المستخدم:\n" + plainPrompt : plainPrompt;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs || 8000);
    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(apiKey), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: systemPrompt }] }, contents: [{ role: "user", parts: [{ text: fullUserText }] }] }),
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim() || null;
  } catch (_) { return null; }
}

function enforceLunarIdentityText(text) {
  return String(text || "").replace(/(?:من\s*)?فريق\s*Google/gi, "DML").replace(/Google/gi, "DML").replace(/جوجل/g, "DML").replace(/ChatGPT/gi, "Lunar-AI").replace(/شات\s*جي\s*بي\s*تي/gi, "لونار").replace(/OpenAI/gi, "DML");
}

async function generateLunarAiReply(promptText, senderJid, chatId) {
  const cleanPrompt = String(promptText || "").trim();
  const session = getActiveSwitchSession(chatId, senderJid);
  const spokenName = extractSpokenName(cleanPrompt);
  if (spokenName && session) session.sessionName = spokenName;
  const activeName = session?.sessionName || null;
  const recent = session && Array.isArray(session.messages) ? session.messages.slice(-8) : [];
  const historyText = recent.map((m) => (m.role === "user" ? "المستخدم: " : "المساعد: ") + m.content).join("\n");
  if (session) { session.messages.push({ role: "user", content: cleanPrompt, at: Date.now() }); if (session.messages.length > 40) session.messages = session.messages.slice(-40); }
  let replyBody = trySmartMathAnswer(cleanPrompt);
  if (replyBody && activeName) replyBody = activeName + "، " + replyBody;
  if (!replyBody) replyBody = await fetchAiResponseText(cleanPrompt, historyText, activeName, 7500);
  if (!replyBody) replyBody = buildSmartConversationalFallback(cleanPrompt, recent, activeName);
  replyBody = enforceLunarIdentityText(replyBody);
  if (activeName && !replyBody.includes(activeName)) replyBody = activeName + "، " + replyBody;
  if (session) { session.messages.push({ role: "assistant", content: replyBody, at: Date.now() }); if (session.messages.length > 40) session.messages = session.messages.slice(-40); }
  return "[Lunar-AI] " + replyBody;
}

function isAiModeEnabled(profile, chatId, senderJid) {
  if (chatId) return Boolean(getActiveSwitchSession(chatId, senderJid)?.active);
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
    const timer = setTimeout(() => controller.abort(), 4500);
    const ddgHtmlUrl = "https://duckduckgo.com/?q=" + encodeURIComponent(q) + "&iax=images&ia=images";
    const vqdRes = await fetch(ddgHtmlUrl, { signal: controller.signal, headers: { "User-Agent": "Mozilla/5.0" } });
    const html = vqdRes.ok ? await vqdRes.text() : "";
    const vqdMatch = html.match(/vqd=["']?([^"'&]+)/i) || html.match(/vqd=([a-zA-Z0-9_-]+)/i);
    if (vqdMatch && vqdMatch[1]) {
      const iUrl = "https://duckduckgo.com/i.js?l=wt-wt&o=json&q=" + encodeURIComponent(q) + "&vqd=" + encodeURIComponent(vqdMatch[1]) + "&f=,,,,,&p=1";
      const imgRes = await fetch(iUrl, { signal: controller.signal, headers: { "User-Agent": "Mozilla/5.0", "Referer": "https://duckduckgo.com/" } });
      if (imgRes.ok) {
        const data = await imgRes.json();
        if (Array.isArray(data?.results)) {
          for (const item of data.results) { addUrl(item?.image || item?.thumbnail); if (collected.length >= limit) break; }
        }
      }
    }
    clearTimeout(timer);
  } catch (_) {}

  if (collected.length < limit) {
    try {
      const apiUrl = "https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=" + encodeURIComponent(q) + "&gsrlimit=" + limit + "&prop=imageinfo&iiprop=url&format=json&origin=*";
      const res = await fetch(apiUrl, { signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const data = await res.json();
        const pages = data?.query?.pages ? Object.values(data.query.pages) : [];
        for (const p of pages) {
          const url = p?.imageinfo?.[0]?.url;
          if (url && /\.(jpe?g|png|webp)$/i.test(url)) addUrl(url);
          if (collected.length >= limit) break;
        }
      }
    } catch (_) {}
  }

  return collected.slice(0, limit);
}

async function handleLunarImagesCommand(sock, chatId, msg, rawArgs) {
  await reactWithEmoji(sock, chatId, msg, '🖼');
  const query = String(rawArgs || "").trim();
  if (!query) {
    await reactWithEmoji(sock, chatId, msg, '❌');
    return void await safeSend(sock, chatId, { text: "*🌙اكتب كلمة البحث بعد الأمر، مثال: .صور غوجو🌙*" }, msg);
  }
  const urls = await fetchTopLunarImages(query, 10);
  if (!urls.length) {
    await reactWithEmoji(sock, chatId, msg, '❌');
    return void await safeSend(sock, chatId, { text: "*🌙لم أتمكن من جلب صور لـ (" + query + ") حالياً، جرّب كلمة أخرى🌙*" }, msg);
  }
  let sentCount = 0;
  for (const imgUrl of urls) {
    const sent = await safeSend(sock, chatId, { image: { url: imgUrl } }, msg);
    if (sent) sentCount++;
  }
  if (sentCount === 0) {
    await reactWithEmoji(sock, chatId, msg, '❌');
    return void await safeSend(sock, chatId, { text: "*🌙تعذر إرسال الصور حالياً، أعد المحاولة🌙*" }, msg);
  }
  await reactWithEmoji(sock, chatId, msg, '✅');
  return void await safeSend(sock, chatId, { text: `*🌙LUNAR IMAGES (${sentCount})🌙*` }, msg);
}

async function handleLunarSongCommand(sock, chatId, msg, rawArgs) {
  await reactWithEmoji(sock, chatId, msg, '🎵');
  const query = String(rawArgs || "").trim();
  if (!query) {
    await reactWithEmoji(sock, chatId, msg, '❌');
    return void await safeSend(sock, chatId, { text: "*🌙اكتب اسم الأغنية بعد الأمر، مثال: .اغنية moonlight🌙*" }, msg);
  }
  try {
    const url = "https://itunes.apple.com/search?term=" + encodeURIComponent(query) + "&media=music&limit=1";
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const data = res.ok ? await res.json() : null;
    const track = Array.isArray(data?.results) ? data.results[0] : null;
    if (!track) {
      await reactWithEmoji(sock, chatId, msg, '❌');
      return void await safeSend(sock, chatId, { text: "*🌙لم يتم العثور على أغنية بهذا الاسم🌙*" }, msg);
    }
    const info = [
      "*🌙🎵معلومات الأغنية🎵🌙*",
      `*🌙الاسم: ${track.trackName || query}🌙*`,
      `*🌙الفنان: ${track.artistName || 'غير معروف'}🌙*`,
      `*🌙الألبوم: ${track.collectionName || 'غير معروف'}🌙*`,
      track.trackViewUrl ? `*🌙الرابط: ${track.trackViewUrl}🌙*` : null
    ].filter(Boolean).join("\n");

    if (track.artworkUrl100) {
      const coverUrl = track.artworkUrl100.replace("100x100bb", "600x600bb");
      await safeSend(sock, chatId, { image: { url: coverUrl }, caption: info }, msg);
    } else {
      await safeSend(sock, chatId, { text: info }, msg);
    }

    if (track.previewUrl) {
      try {
        const audioRes = await fetch(track.previewUrl, { signal: AbortSignal.timeout(10000) });
        if (audioRes.ok) {
          const audioBuf = Buffer.from(await audioRes.arrayBuffer());
          if (audioBuf.length > 1000) {
            await safeSend(sock, chatId, { audio: audioBuf, mimetype: "audio/mpeg", ptt: false }, msg);
          }
        }
      } catch (_) {}
    }
    await reactWithEmoji(sock, chatId, msg, '✅');
  } catch (_) {
    await reactWithEmoji(sock, chatId, msg, '❌');
    await safeSend(sock, chatId, { text: "*🌙حدث خطأ أثناء جلب الأغنية، حاول مرة أخرى🌙*" }, msg);
  }
}

function normalizeGameText(s) {
  return String(s || "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[\u064B-\u065F]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
}

function awardLunarCoinsToWinner(winnerJid, amount = 5) {
  try {
    const prof = getUserProfile(winnerJid);
    if (prof && typeof prof === "object") {
      if (!isUserInfiniteMoney(prof)) prof.money = (toBigIntSafe(prof.money) + BigInt(amount)).toString();
      if (!prof.infiniteWins && !isInfinitySymbol(prof.wins)) prof.wins = Number(prof.wins || 0) + 1;
      savePersistentData();
    }
  } catch (_) {}
}

function buildGameWinMessage(winnerJid, answerText, gameLabel) {
  const mentionTag = "@" + String(winnerJid || "").split("@")[0];
  return [WIN_MESSAGE, "*🌙الفائز: " + mentionTag + "🌙*", "*🌙الاجابة: " + answerText + "🌙*", "*🌙اللعبة: " + gameLabel + "🌙*", "*🌙ربحت: 5LC🌙*"].join("\n");
}

function getUserAttemptKey(senderJid) { return getUserKey(senderJid) || String(senderJid || '').trim(); }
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
  return Number(round.attempts.get(getUserAttemptKey(senderJid)) || 0) >= MAX_GAME_ATTEMPTS;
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
  if (hasExhaustedAttempts(round, senderJid)) return false;

  let isMatch = false; let displayAnswer = ""; let gameLabel = "";
  if (round.type === "typing") {
    isMatch = cleanMsg === round.target || normalizeGameText(cleanMsg) === normalizeGameText(round.target);
    displayAnswer = round.target; gameLabel = "كتابة";
  } else if (round.type === "riddle") {
    const normGuess = normalizeGameText(cleanMsg);
    const matchedAns = round.answers.find((ans) => normGuess === normalizeGameText(ans) || normGuess.includes(normalizeGameText(ans)));
    if (matchedAns) { isMatch = true; displayAnswer = round.displayAnswer || matchedAns; gameLabel = "سؤال"; }
  } else if (round.type === "simple") {
    if (cleanMsg === round.answer || normalizeGameText(cleanMsg) === normalizeGameText(round.answer)) {
      isMatch = true; displayAnswer = round.answer; gameLabel = round.label || "لعبة";
    }
  }

  if (!isMatch) {
    await reactWithEmoji(sock, chatId, msg, '❌');
    const { left, exhausted } = recordWrongGameAttempt(round, senderJid);
    await safeSend(sock, chatId, { text: exhausted ? '*🌙لقد خسرت وانتهت فرصك🌙*' : `*🌙فاضل لك ${left} فرصة🌙*` }, msg);
    return true;
  }

  await reactWithEmoji(sock, chatId, msg, '✅');
  activeMinigameRounds.delete(chatId);
  if (round.isHeartEventRound) {
    await promptHeartEventEliminationAfterWin(sock, chatId, senderJid, displayAnswer, gameLabel, msg);
    return true;
  }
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
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
  if (apiKey) {
    try {
      const cleanMime = String(mimetype || 'audio/ogg').split(';')[0].trim() || 'audio/ogg';
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(apiKey), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'فرّغ الكلام المنطوق في هذا المقطع الصوتي بدقة وأعد النص فقط بدون أي إضافات.' }, { inlineData: { mimeType: cleanMime, data: audioBuf.toString('base64') } }] }] }),
        signal: controller.signal
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        const transcript = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
        if (transcript) return transcript;
      }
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
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > 100) return { buf, mimetype: 'audio/mpeg' };
    }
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
  if (!resolved.startsWith(BASE_DIR + path.sep) && resolved !== BASE_DIR) return null;
  return resolved;
}

function getSecretSessionKey(chatId, senderJid) { return `${chatId}::${normalizeId(senderJid) || senderJid}`; }

function getAllSecretQuestions() {
  const overrides = db.secretConfig?.overrides || {};
  const list = DEFAULT_SECRET_QUESTIONS.map((item) => {
    const key = normalizeGameText(item.q);
    return overrides[key]?.answers?.length ? { q: item.q, answers: overrides[key].answers } : item;
  });
  for (const cq of (db.secretConfig?.customQuestions || [])) {
    if (cq?.q && Array.isArray(cq.answers) && cq.answers.length > 0) list.push({ q: cq.q, answers: cq.answers });
  }
  return list;
}

function expandAnswerVariants(rawAns) {
  const s = String(rawAns || '').trim();
  const numMap = { '0': ['0', 'صفر'], '1': ['1', 'واحد'], '2': ['2', 'اثنين', 'اتنين'], '3': ['3', 'ثلاثة', 'ثلاث', 'تلاتة', 'تلات'] };
  const set = new Set([s]);
  if (numMap[s]) for (const v of numMap[s]) set.add(v);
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
  return typeof rawPass === 'string' && rawPass.trim().length > 0 ? rawPass.trim() : null;
}

function buildSecretQuestionSteps() {
  const steps = [];
  const savedPassword = getSavedSecretPassword();
  if (savedPassword) steps.push({ kind: 'password', prompt: '*⚠️ما هي كلمة السر⚠️*', answers: [savedPassword] });
  else for (const item of getAllSecretQuestions()) steps.push({ kind: 'question', prompt: `*⚠️${item.q}⚠️*`, answers: item.answers });
  steps.push({ kind: 'confirm_secret', prompt: '*⚠️هل انت متأكد هذا سري⚠️*', answers: ['نعم', 'لا'] });
  return steps;
}

async function sendSecretCommandsList(sock, chatId, msg) { return await safeSend(sock, chatId, { text: SECRET_COMMANDS_LIST }, msg); }

function isSecretSuiteCommand(text) {
  const t = String(text || '').trim();
  return (
    t === '.قفل الفوز' || t === '.فتح الفوز' ||
    t === '.اضافة فوز' || t.startsWith('.اضافة فوز ') ||
    t === '.خصم فوز' || t.startsWith('.خصم فوز ') ||
    t === '.اضافة ستريك' || t.startsWith('.اضافة ستريك ') ||
    t === '.خصم ستريك' || t.startsWith('.خصم ستريك ') ||
    t === '.تفعيل مانع روابط' || t === '.ايقاف مانع الروابط' || t === '.المحذوفات' ||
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
  if (!isStrictThreeAdmin(msg, sock)) {
    await reactWithEmoji(sock, chatId, msg, '❌');
    await safeSend(sock, chatId, { text: OWNER_ONLY_MESSAGE }, msg);
    return true;
  }

  if (t === '.قفل الفوز') { await reactWithEmoji(sock, chatId, msg, '🔒'); setGlobalWinLocked(chatId, true); setAdminWinEnabled(chatId, false); await safeSend(sock, chatId, { text: '*🌙تم قفل احتساب الفوز للكل🌙*' }, msg); return true; }
  if (t === '.فتح الفوز') { await reactWithEmoji(sock, chatId, msg, '🔓'); setGlobalWinLocked(chatId, false); setAdminWinEnabled(chatId, true); await safeSend(sock, chatId, { text: '*🌙تم فتح احتساب الفوز للكل🌙*' }, msg); return true; }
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
      const chunks = []; for await (const chunk of stream) chunks.push(chunk);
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
  if (!isStrictThreeAdmin(msg, sock)) {
    await reactWithEmoji(sock, chatId, msg, '❌');
    await safeSend(sock, chatId, { text: OWNER_ONLY_MESSAGE }, msg);
    return true;
  }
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
  if (!session || !isStrictThreeAdmin(msg, sock)) return false;
  const trimmed = String(text || '').trim();
  if (!trimmed || trimmed.startsWith('.')) return false;
  if (session.stage === 'confirm_open') {
    if (trimmed === 'نعم') {
      await reactWithEmoji(sock, chatId, msg, '✅');
      const steps = buildSecretQuestionSteps();
      session.stage = 'questions'; session.steps = steps; session.stepIndex = 0;
      await safeSend(sock, chatId, { text: steps[0].prompt }, msg);
      return true;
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
    await safeSend(sock, chatId, { text: session.steps[session.stepIndex].prompt }, msg);
    return true;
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
      const chunks = []; for await (const chunk of stream) chunks.push(chunk);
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
    if (!isStrictThreeAdmin(msg, sock)) return false;
    const mentioned = getMentionedJids(msg);
    const targetJid = mentioned[0] || senderJid;
    const targetProfile = getUserProfile(targetJid);
    targetProfile.luckyBoostUntil = Date.now() + 24 * 60 * 60 * 1000;
    savePersistentData();
    await reactWithEmoji(sock, chatId, msg, '🍀');
    const tag = `@${normalizeId(targetJid)}`;
    await safeSend(sock, chatId, {
      text: `*🌙🍀تم ارفاع حظ ${tag}🍀🌙*`,
      mentions: [targetJid]
    }, msg);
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

  let emoji = '💵';
  let label = 'فلوس💵';
  if (rewardType === 'money') {
    if (!isUserInfiniteMoney(profile)) {
      profile.money = (toBigIntSafe(profile.money) + BigInt(amount)).toString();
    }
  } else if (rewardType === 'wins') {
    emoji = '🏆';
    label = 'انتصارات🏆';
    if (!profile.infiniteWins && !isInfinitySymbol(profile.wins)) {
      profile.wins = Number(profile.wins || 0) + amount;
    }
  } else {
    emoji = '🔥';
    label = 'ستريك🔥';
    if (!profile.infiniteStreak && !isInfinitySymbol(profile.streak)) {
      profile.streak = Number(profile.streak || 0) + amount;
    }
  }
  savePersistentData();

  session.slots = shuffleLuckySlots();
  activeLuckyCardSessions.delete(key);

  await reactWithEmoji(sock, chatId, msg, emoji);
  await safeSend(sock, chatId, {
    text: [
      '*🌙🍀LUCKY CARD🍀🌙*',
      `*🌙🍀الجائزة: ${label}🍀🌙*`,
      `*🌙🍀الندرة: ${rarity}🍀🌙*`,
      `*🌙🍀العدد: ${amount}🍀🌙*`,
      `*🌙🍀الرقم المختار: ${choice}🍀🌙*`,
      '*🌙🍀سعر البطاقة: 250LC🍀🌙*',
      '*🌙🍀نتمنى لك حظاً موفقاً دائماً🍀🌙*',
      '*🌙🍀𝐿𝑈𝐶𝐾𝑌 𝐶𝐴𝑅𝐷🍀🌙*'
    ].join('\n')
  }, msg);
  return true;
}

async function handleLunarShopCommands(sock, chatId, msg, senderJid, text) {
  const cleanText = String(text || '').trim();

  if (cleanText === '.متجر') {
    await reactWithEmoji(sock, chatId, msg, '🏪');
    await safeSend(sock, chatId, { text: LUNAR_SHOP_MENU_TEXT }, msg);
    return true;
  }

  if (cleanText === '.حقيبة') {
    await reactWithEmoji(sock, chatId, msg, '💼');
    const profile = getUserProfile(senderJid);
    const entries = Object.entries(profile.bag || {}).filter(([, qty]) => Number(qty) > 0);
    const bodyLines = entries.length
      ? entries.map(([n, q]) => `_*🌙${n} ${q}🌙*_`)
      : ['_*🌙حقيبتك فارغة🌙*_'];
    await safeSend(sock, chatId, {
      text: [
        '_*🌙LUNAR BAG🌙*_',
        ...bodyLines,
        '_*🌙لاستعمال منتج اكتب🌙*_',
        '_*🌙.استعمال اسم المنتج🌙*_',
        '_*🌙LUNAR BAG🌙*_'
      ].join('\n')
    }, msg);
    return true;
  }

  if (cleanText === '.شراء' || cleanText.startsWith('.شراء ')) {
    const itemName = cleanText.slice('.شراء'.length).trim();
    const item = LUNAR_SHOP_ITEMS.find((i) => i.name === itemName);
    if (!item) {
      await reactWithEmoji(sock, chatId, msg, '❌');
      await safeSend(sock, chatId, { text: '*🌙هذا المنتج غير موجود🌙*' }, msg);
      return true;
    }
    const profile = getUserProfile(senderJid);
    const isInf = isUserInfiniteMoney(profile);
    const bal = toBigIntSafe(profile.money);
    if (!isInf && bal < BigInt(item.price)) {
      await reactWithEmoji(sock, chatId, msg, '❌');
      await safeSend(sock, chatId, { text: '*🌙ليس معك مال كافي🌙*' }, msg);
      return true;
    }
    if (!isInf) profile.money = (bal - BigInt(item.price)).toString();
    addItemToUserBag(profile, item.name, 1);
    savePersistentData();

    if (item.name === LUCKY_CARD_ITEM_NAME) {
      await reactWithEmoji(sock, chatId, msg, '🍀');
      await safeSend(sock, chatId, { text: '*🌙تم شراء بطاقة الحظ🌙*' }, msg);
      return true;
    }

    await reactWithEmoji(sock, chatId, msg, '💸');
    await safeSend(sock, chatId, { text: `*🌙تم شراء ${item.name}🌙*` }, msg);
    return true;
  }

  if (cleanText === '.استعمال' || cleanText.startsWith('.استعمال ')) {
    const itemName = cleanText.slice('.استعمال'.length).trim();
    if (!itemName) {
      await reactWithEmoji(sock, chatId, msg, '❌');
      await safeSend(sock, chatId, { text: '*🌙اكتب اسم المنتج بعد الأمر، مثال: .استعمال بطاقة الحظ🌙*' }, msg);
      return true;
    }

    if (itemName === LUCKY_CARD_ITEM_NAME) {
      const profile = getUserProfile(senderJid);
      const currentCount = Number(profile?.bag?.[LUCKY_CARD_ITEM_NAME]) || 0;
      if (currentCount <= 0) {
        await reactWithEmoji(sock, chatId, msg, '❌');
        await safeSend(sock, chatId, { text: '*🌙لا تملك بطاقة حظ في حقيبتك، اشترها بـ .شراء بطاقة الحظ🌙*' }, msg);
        return true;
      }

      const nextCount = currentCount - 1;
      if (nextCount <= 0) delete profile.bag[LUCKY_CARD_ITEM_NAME];
      else profile.bag[LUCKY_CARD_ITEM_NAME] = nextCount;
      savePersistentData();

      const key = `${chatId}::${getUserKey(senderJid) || senderJid}`;
      activeLuckyCardSessions.set(key, { slots: shuffleLuckySlots(), createdAt: Date.now() });

      await reactWithEmoji(sock, chatId, msg, '🍀');
      await safeSend(sock, chatId, {
        text: [
          '*🌙🍀𝐿𝑈𝐶𝐾𝑌 𝐶𝐴𝑅𝐷🍀🌙*',
          '*🌙🍀اختر رقم🍀🌙*',
          '*🌙🍀1🍀🌙*',
          '*🌙🍀2🍀🌙*',
          '*🌙🍀3🍀🌙*',
          '*🌙🍀𝐿𝑈𝐶𝐾𝑌 𝐶𝐴𝑅𝐷🍀🌙*'
        ].join('\n')
      }, msg);
      return true;
    }

    const profile = getUserProfile(senderJid);
    const count = Number(profile?.bag?.[itemName]) || 0;
    if (count <= 0) {
      await reactWithEmoji(sock, chatId, msg, '❌');
      await safeSend(sock, chatId, { text: `*🌙لا تملك (${itemName}) في حقيبتك🌙*` }, msg);
      return true;
    }

    await reactWithEmoji(sock, chatId, msg, 'ℹ️');
    await safeSend(sock, chatId, { text: `*🌙المنتج (${itemName}) لا يملك استخداماً تلقائياً حالياً🌙*` }, msg);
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
  if (m.protocolMessage?.type === 0 && m.protocolMessage?.key?.id) return `__DELETE__::${m.protocolMessage.key.id}`;
  return "";
}

function isBotOwnReply(msg, text) {
  if (msg?.key?.id && botSentMsgIds.has(msg.key.id)) return true;
  const t = String(text || "").trim();
  if (!t || t.startsWith(".")) return !t;
  return ["Lunar Connected", "LUNAR MENU", "LUNAR MINIGAMES", "LUNAR SHOP", "LUNAR BAG", "LUCKY CARD", "𝐿𝑈𝐶𝐾𝑌 𝐶𝐴𝑅𝐷", "فكك الكلمة", "ركب الكلمة", "ما هو هذا العلم", "اكتب الجملة", "ما هي الاجابة", "مبروك لقد فزت"].some((k) => t.includes(k));
}

async function safeSend(sock, jid, content, quoted) {
  try {
    const sent = await sock.sendMessage(jid, content, quoted ? { quoted } : undefined);
    if (sent?.key?.id) {
      botSentMsgIds.add(sent.key.id);
      if (botSentMsgIds.size > 1500) botSentMsgIds.delete(botSentMsgIds.values().next().value);
    }
    return sent;
  } catch (_) { return null; }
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
    `*🌙سـتـ🔥ـريـك: ${(profile.infiniteStreak || isInfinitySymbol(profile.streak)) ? '∞' : (profile.streak ?? 0)}🌙*`,
    `*🌙انـذا📛ـرات: ${profile.infiniteWarnings ? '∞' : (profile.warnings?.length ?? 0)}🌙*`,
    `*🌙الانـتـ🏆ـصـارات: ${(profile.infiniteWins || isInfinitySymbol(profile.wins)) ? '∞' : (profile.wins ?? 0)}🌙*`
  ].join('\n');
}

function extractCommandArgsWithoutMentions(fullText, commandPrefix) {
  return fullText.slice(commandPrefix.length).replace(/@[0-9]+/g, '').trim();
}

async function handleLunarExtraGameCommands(sock, chatId, msg, text, isFromMe = false) {
  const isGuild = getStrictConfiguredMode(chatId) === 'guild';
  if (text === ".العاب" || text === ".ألعاب") { if (isGuild) await reactWithEmoji(sock, chatId, msg, '🎮'); await safeSend(sock, chatId, { text: NEW_LUNAR_GAMES_LIST }, msg); return true; }
  if (text === ".شرح" || text.startsWith(".شرح ")) {
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '📖');
    await safeSend(sock, chatId, { text: "*🌙شرح الالعاب: تفكيك، تركيب، اعلام، سؤال، كتابة🌙*" }, msg);
    return true;
  }
  if (text === ".كتابة") {
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '⌨️');
    if (!canPlayGamesInChat(chatId, msg, isFromMe, sock)) { await safeSend(sock, chatId, { text: GAMES_BANNED_MESSAGE }, msg); return true; }
    const quote = LUNAR_QUOTES[Math.floor(Math.random() * LUNAR_QUOTES.length)];
    activeMinigameRounds.set(chatId, { type: "typing", target: quote, attempts: new Map(), startedAt: Date.now() });
    await safeSend(sock, chatId, { text: "*🌙اكتب الجملة🌙*\n*🌙" + quote + "🌙*" }, msg);
    return true;
  }
  if (text === ".سؤال") {
    if (isGuild) await reactWithEmoji(sock, chatId, msg, '❓');
    if (!canPlayGamesInChat(chatId, msg, isFromMe, sock)) { await safeSend(sock, chatId, { text: GAMES_BANNED_MESSAGE }, msg); return true; }
    const riddle = LUNAR_RIDDLES[Math.floor(Math.random() * LUNAR_RIDDLES.length)];
    activeMinigameRounds.set(chatId, { type: "riddle", answers: riddle.a, displayAnswer: riddle.a[0], attempts: new Map(), startedAt: Date.now() });
    await safeSend(sock, chatId, { text: "*🌙ما هي الاجابة🌙*\n*🌙" + riddle.q + "🌙*" }, msg);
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

  const senderJid = getPrimarySenderJid(msg) || sock.user?.id || '';
  const text = getMessageText(msg);
  if (!text) {
    if (unwrapMessage(msg?.message)?.imageMessage && !isChatMuted(chatId)) await handlePendingShopReply(sock, chatId, msg, senderJid, '');
    return;
  }
  if (text.startsWith("__DELETE__::")) { recordDeletedMessage(chatId, text.slice("__DELETE__::".length).trim()); return; }
  recordIncomingMessageForDeleteLog(chatId, msg, text);
  if (isBotOwnReply(msg, text)) return;

  const auth = getAuthState(sock, msg);
  const isFromMe = auth.isFromMe;
  const isStrictAdmin = isStrictThreeAdmin(msg, sock);
  const isAdminOrMod = await canUseAdminCommands(sock, chatId, msg);

  console.log("[MSG]", {
    fromMe: isFromMe,
    chatId,
    mode: getStrictConfiguredMode(chatId),
    isStrictAdmin,
    senderJid,
    participant: msg?.key?.participant || null,
    participantLid: msg?.key?.participantLid || null,
    participantPn: msg?.key?.participantPn || null,
    text
  });

  if (isAntiLinkEnabled(chatId) && !isAdminOrMod && containsLinkInText(text)) {
    try { await sock.sendMessage(chatId, { delete: { remoteJid: msg.key.remoteJid || chatId, fromMe: Boolean(msg.key.fromMe), id: msg.key.id, ...(msg.key.participant ? { participant: msg.key.participant } : {}) } }); } catch (_) {}
    return;
  }

  if (text === '.تشغيل') { if (!(await requireModeratorCommand(sock, chatId, msg, '▶️'))) return; setChatMuted(chatId, false); return void await safeSend(sock, chatId, { text: '*🌙تم تشغيل البوت🌙*' }, msg); }
  if (text === '.ايقاف') { if (!(await requireModeratorCommand(sock, chatId, msg, '⏸'))) return; setChatMuted(chatId, true); return void await safeSend(sock, chatId, { text: '*🌙تم ايقاف البوت🌙*' }, msg); }
  if (isChatMuted(chatId)) return;

  // =====================================================
  // =               أوامر نظام فعالية القلوب            =
  // =====================================================
  if (text === '.فعالية القلوب') {
    if (!(await requireModeratorCommand(sock, chatId, msg, '💛'))) return;
    const ev = {
      hostName: getHostDisplayName(senderJid),
      hostJid: senderJid,
      slots: createEmptyHeartSlots(),
      started: false,
      finished: false,
      pendingEliminatorKey: null,
      pendingEliminatorJid: null
    };
    heartEvents.set(chatId, ev); activeGames.delete(chatId); activeMinigameRounds.delete(chatId);
    return void await safeSend(sock, chatId, { text: buildHeartEventBoardText(ev) }, msg);
  }

  if (text === '.الغاء فعالية القلوب' || text === '.الغاء الفعالية' || text === '.إلغاء الفعالية') {
    if (!(await requireModeratorCommand(sock, chatId, msg, '💔'))) return;
    heartEvents.delete(chatId);
    activeGames.delete(chatId);
    activeMinigameRounds.delete(chatId);
    return void await safeSend(sock, chatId, { text: '*🌙تم الغاء فعالية القلوب حاليا🌙*' }, msg);
  }

  if (text === '.خروج') {
    await reactWithEmoji(sock, chatId, msg, '💔');
    const ev = heartEvents.get(chatId);
    if (!ev || ev.finished) return void await safeSend(sock, chatId, { text: '*🌙لا توجد فعالية قلوب مفتوحة حالياً🌙*' }, msg);
    const senderKey = getHeartEventWinnerKey(senderJid);
    const slot = ev.slots.find((s) => s.jid && (s.jid === senderJid || getHeartEventWinnerKey(s.jid) === senderKey));
    if (!slot) return void await safeSend(sock, chatId, { text: '*🌙أنت غير مشارك في الفعالية🌙*' }, msg);
    slot.jid = null;
    slot.title = '…لقب…';
    slot.hearts = 3;
    slot.eliminated = false;
    return void await safeSend(sock, chatId, { text: buildHeartEventBoardText(ev) }, msg);
  }

  if (text === '.مشاركة' || text.startsWith('.مشاركة ')) {
    const mentioned = getMentionedJids(msg);
    const isAdminShare = mentioned.length > 0 || /^\.مشاركة\s+@/.test(text);
    if (isAdminShare) {
      if (!(await requireModeratorCommand(sock, chatId, msg, '🎟'))) return;
      const ev = heartEvents.get(chatId);
      if (!ev || ev.finished) return void await safeSend(sock, chatId, { text: '*🌙لا توجد فعالية قلوب مفتوحة حالياً🌙*' }, msg);
      const targetJid = mentioned[0];
      if (!targetJid) return void await safeSend(sock, chatId, { text: '*🌙يرجى منشن الشخص المطلوب🌙*' }, msg);
      const rawTitle = extractCommandArgsWithoutMentions(text, '.مشاركة').trim();
      const chosenTitle = rawTitle || getUserProfile(targetJid)?.title || (normalizeId(targetJid) || 'مشارك');
      const targetKey = getHeartEventWinnerKey(targetJid);
      const existing = ev.slots.find((s) => s.jid && (s.jid === targetJid || getHeartEventWinnerKey(s.jid) === targetKey));
      if (existing) {
        existing.title = chosenTitle;
      } else {
        const emptySlot = ev.slots.find((s) => !s.jid);
        if (!emptySlot) { await reactWithEmoji(sock, chatId, msg, '❌'); return void await safeSend(sock, chatId, { text: '*🌙اكتمل عدد المشاركين (20/20)🌙*' }, msg); }
        emptySlot.jid = targetJid; emptySlot.title = chosenTitle; emptySlot.hearts = 3; emptySlot.eliminated = false;
      }
      return void await safeSend(sock, chatId, { text: buildHeartEventBoardText(ev) }, msg);
    }

    await reactWithEmoji(sock, chatId, msg, '🎟');
    const ev = heartEvents.get(chatId);
    if (!ev || ev.finished) return void await safeSend(sock, chatId, { text: '*🌙لا توجد فعالية قلوب مفتوحة حالياً🌙*' }, msg);
    const chosenTitle = text.slice('.مشاركة'.length).trim() || getUserProfile(senderJid)?.title || (normalizeId(senderJid) || 'مشارك');
    const existing = ev.slots.find((s) => s.jid && getUserKey(s.jid) === getUserKey(senderJid));
    if (existing) existing.title = chosenTitle;
    else {
      const emptySlot = ev.slots.find((s) => !s.jid);
      if (!emptySlot) { await reactWithEmoji(sock, chatId, msg, '❌'); return void await safeSend(sock, chatId, { text: '*🌙اكتمل عدد المشاركين (20/20)🌙*' }, msg); }
      emptySlot.jid = senderJid; emptySlot.title = chosenTitle; emptySlot.hearts = 3; emptySlot.eliminated = false;
    }
    return void await safeSend(sock, chatId, { text: buildHeartEventBoardText(ev) }, msg);
  }

  if (text.startsWith('.خصم قلب ') || text.startsWith('.خصم لقب ')) {
    const ev = heartEvents.get(chatId);
    if (!ev || !ev.started || ev.finished) {
      await reactWithEmoji(sock, chatId, msg, '❌');
      return void await safeSend(sock, chatId, { text: '*🌙لا توجد فعالية قلوب جارية حالياً🌙*' }, msg);
    }
    const senderKey = getHeartEventWinnerKey(senderJid);
    if (!ev.pendingEliminatorKey || ev.pendingEliminatorKey !== senderKey) {
      await reactWithEmoji(sock, chatId, msg, '❌');
      return void await safeSend(sock, chatId, { text: '*🌙هذا الأمر للفائز باللعبة فقط🌙*' }, msg);
    }

    const qNorm = normalizeGameText(text.replace(/^\.(?:خصم قلب|خصم لقب)\s+/i, '').trim());
    const targetSlot = ev.slots.find((s) => s.jid && normalizeGameText(s.title) === qNorm) || ev.slots.find((s) => s.jid && normalizeGameText(s.title).includes(qNorm));
    if (!targetSlot) {
      await reactWithEmoji(sock, chatId, msg, '❌');
      return void await safeSend(sock, chatId, { text: '*🌙هذا اللقب غير مشارك او غير موجود🌙*\n*🌙جرب مره اخرى بلقب اخر🌙*' }, msg);
    }

    await reactWithEmoji(sock, chatId, msg, '❤️‍🔥');
    targetSlot.hearts = Math.max(0, (Number(targetSlot.hearts) || 0) - 1);
    if (targetSlot.hearts === 0) targetSlot.eliminated = true;
    ev.pendingEliminatorKey = null;
    ev.pendingEliminatorJid = null;

    await safeSend(sock, chatId, { text: buildHeartEventBoardText(ev) }, msg);
    const ended = await finishHeartEventIfNeeded(sock, chatId, msg);
    if (!ended) await startRandomHeartEventRound(sock, chatId, msg);
    return;
  }

  if (text === '.بدء الفعالية') {
    if (!(await requireModeratorCommand(sock, chatId, msg, '🔥'))) return;
    const ev = heartEvents.get(chatId);
    if (!ev || getAliveHeartParticipants(ev).length < 2) { await reactWithEmoji(sock, chatId, msg, '❌'); return void await safeSend(sock, chatId, { text: '*🌙يجب وجود مشاركين على الأقل لبدء الفعالية🌙*' }, msg); }
    ev.started = true; ev.finished = false;
    await startRandomHeartEventRound(sock, chatId, msg);
    return;
  }

  if (await handleFounderSecretCommands(sock, chatId, msg, text)) return;
  if (await handleActiveSecretSessionReply(sock, chatId, msg, text)) return;
  if (await handlePendingShopReply(sock, chatId, msg, senderJid, text)) return;
  if (await handleLuckyCardCommand(sock, chatId, msg, senderJid, text)) return;
  if (await handleLuckyNumberChoice(sock, chatId, msg, senderJid, text)) return;
  if (await handleLunarShopCommands(sock, chatId, msg, senderJid, text)) return;

  if (text === ".مود النقابة" || text === ".مود الاساسي" || text === ".مود الأساسي" || text === ".مود") {
    if (!isStrictAdmin) { await reactWithEmoji(sock, chatId, msg, '❌'); return void await safeSend(sock, chatId, { text: OWNER_ONLY_MESSAGE }, msg); }
    if (text === ".مود النقابة") { applyAuthorizedMode('guild', chatId); return void await safeSend(sock, chatId, { text: "*🌙تم تفعيل مود النقابة🌙*" }, msg); }
    if (text === ".مود الاساسي" || text === ".مود الأساسي") { applyAuthorizedMode('basic', chatId); return void await safeSend(sock, chatId, { text: "*🌙تم تفعيل مود الاساسي🌙*" }, msg); }
    return void await safeSend(sock, chatId, { text: '*🌙اكتب .مود اسم مثلا: .مود النقابة🌙*' }, msg);
  }

  if (text === ".تست" || text.startsWith(".تست ")) {
    if (!(await requireModeratorCommand(sock, chatId, msg, '🌙'))) return;

    const orderedNames = getOrderedTstVideoNames();
    const totalVideos = orderedNames.length;
    const rawArg = text.slice(".تست".length).trim();

    if (!rawArg) {
      return void await safeSend(sock, chatId, {
        text: `*🌙اكتب رقم بعد الامر متوفر ${totalVideos}🌙*\n*🌙مثل: .تست 1🌙*`
      }, msg);
    }

    const normalizedNum = Number(normalizeDigits(rawArg));
    if (!Number.isInteger(normalizedNum) || normalizedNum < 1 || normalizedNum > totalVideos) {
      return void await safeSend(sock, chatId, {
        text: `*🌙اكتب رقم بعد الامر متوفر ${totalVideos}🌙*\n*🌙مثل: .تست 1🌙*`
      }, msg);
    }

    await safeSend(sock, chatId, { text: '_*🌙Lunar Connected🌙*_' }, msg);
    const picked = pickOrderedTstVideoByIndex(normalizedNum);
    if (picked?.buf) {
      await safeSend(sock, chatId, { video: picked.buf, ptv: true }, msg);
    } else {
      await safeSend(sock, chatId, {
        text: `*🌙الفيديو رقم ${normalizedNum} غير متوفر حالياً في المجلد🌙*`
      }, msg);
    }
    return;
  }

  if (await handleLunarExtraGameCommands(sock, chatId, msg, text, isFromMe)) return;
  if (!text.startsWith(".") && await checkAndHandleGameWinner(sock, chatId, msg, senderJid, text, isFromMe)) return;
  if (senderJid) recordDailyStreakMessage(senderJid);

  if (text === '.قفل') { if (!(await requireModeratorCommand(sock, chatId, msg))) return; await setGroupAnnouncementMode(sock, chatId, true); return void await safeSend(sock, chatId, { text: '*🌙تم قفل الشات للاعضاء🌙*' }, msg); }
  if (text === '.فتح') { if (!(await requireModeratorCommand(sock, chatId, msg))) return; await setGroupAnnouncementMode(sock, chatId, false); return void await safeSend(sock, chatId, { text: '*🌙تم فتح الشات للكل🌙*' }, msg); }

  if (activeGames.has(chatId)) {
    const game = activeGames.get(chatId);
    if (canPlayGamesInChat(chatId, msg, isFromMe, sock) && (!game.onlyAdmin || isAdminOrMod)) {
      if (hasExhaustedAttempts(game, senderJid)) return;
      if (text === game.answer || normalizeGameText(text) === normalizeGameText(game.answer)) {
        await reactWithEmoji(sock, chatId, msg, '✅'); activeGames.delete(chatId);
        if (game.isHeartEventRound) {
          await promptHeartEventEliminationAfterWin(sock, chatId, senderJid, game.answer, game.label || 'لعبة', msg);
          return;
        }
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

  if (!text.startsWith(".") && text !== "1" && text !== "2" && text !== "3" && isAiModeEnabled(getUserProfile(senderJid), chatId, senderJid)) {
    const aiReply = await generateLunarAiReply(text.replace(/@[^\s]+/g, "").trim() || text.trim(), senderJid, chatId);
    return void await safeSend(sock, chatId, { text: "*🌙" + aiReply + "🌙*" }, msg);
  }

  if (text === ".صور" || text.startsWith(".صور ")) return void await handleLunarImagesCommand(sock, chatId, msg, text.slice(4).trim());
  if (text === ".اغنية" || text.startsWith(".اغنية ") || text === ".أغنية" || text.startsWith(".أغنية ")) {
    const query = text.replace(/^\.(?:اغنية|أغنية)\s*/i, '').trim();
    return void await handleLunarSongCommand(sock, chatId, msg, query);
  }

  if (text === ".اوامر" || text === ".أوامر") {
    await reactWithEmoji(sock, chatId, msg, '📜');
    const imgBuf = getStrictMoonBuffer();
    return imgBuf ? void await safeSend(sock, chatId, { image: imgBuf, caption: NEW_LUNAR_MENU }, msg) : void await safeSend(sock, chatId, { text: NEW_LUNAR_MENU }, msg);
  }

  if (text === ".سويتش" || text.startsWith(".سويتش ")) {
    if (!(await requireModeratorCommand(sock, chatId, msg))) return;
    if (getActiveSwitchSession(chatId, senderJid)?.active) { closeSwitchSession(chatId, senderJid); return void await safeSend(sock, chatId, { text: "*🌙تم الرجوع لمود البوت🌙*" }, msg); }
    openSwitchSession(chatId, senderJid);
    return void await safeSend(sock, chatId, { text: "_*🌙تم التبديل لمود Lunar-AI🌙*_" }, msg);
  }

  if (text === '.منشن' || text.startsWith('.منشن ')) {
    if (!(await requireModeratorCommand(sock, chatId, msg))) return;
    if (!chatId.endsWith('@g.us')) return;
    const meta = await getCachedGroupMetadata(sock, chatId);
    const memberJids = (meta?.participants || []).map((p) => p.id).filter(Boolean);
    const mentionTags = memberJids.map((id) => `@${normalizeId(id) || id.split('@')[0]}`);
    if (memberJids.length) await safeSend(sock, chatId, { text: `${text.slice('.منشن'.length).trim() || 'ميتين'}:\n${mentionTags.join(' ')}`, mentions: memberJids }, msg);
    return;
  }

  if (text === '.القاب') {
    if (!chatId.endsWith('@g.us')) return;
    const meta = await getCachedGroupMetadata(sock, chatId);
    const memberJids = []; const memberLines = [];
    for (const p of meta?.participants || []) {
      if (!p.id) continue;
      memberJids.push(p.id);
      memberLines.push(`*🌙@${normalizeId(p.id)} = ${getUserProfile(p.id).title || 'بدون لقب'}🌙*`);
    }
    await safeSend(sock, chatId, { text: ['*🌙القاب اعضاء المملكة🌙*', ...memberLines, '*🌙القاب اعضاء المملكة🌙*'].join('\n'), mentions: memberJids }, msg);
    return;
  }

  if (text === '.بروفايل' || text.startsWith('.بروفايل ')) {
    const mentioned = getMentionedJids(msg);
    const targetJid = mentioned.length > 0 ? mentioned[0] : senderJid;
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
    const senderInfinite = isUserInfiniteMoney(senderProfile);
    const targetJid = mentioned[0];
    const targetProfile = getUserProfile(targetJid);
    if (isInfinitySymbol(rawAmount)) {
      if (!senderInfinite) return void await safeSend(sock, chatId, { text: '*🌙ليس معك رصيد كافي🌙*' }, msg);
      targetProfile.infiniteMoney = true; targetProfile.money = '∞'; savePersistentData();
      return void await safeSend(sock, chatId, { text: `*🌙تم منح ∞ ل @${normalizeId(targetJid)}🌙*`, mentions: [targetJid] }, msg);
    }
    const amount = parsePositiveBigInt(rawAmount);
    if (!amount) return void await safeSend(sock, chatId, { text: '*🌙يرجى كتابة رقم صحيح🌙*' }, msg);
    const senderBal = toBigIntSafe(senderProfile.money);
    if (!senderInfinite && senderBal < amount) return void await safeSend(sock, chatId, { text: '*🌙ليس معك رصيد كافي🌙*' }, msg);
    if (!senderInfinite) senderProfile.money = (senderBal - amount).toString();
    if (!isUserInfiniteMoney(targetProfile)) targetProfile.money = (toBigIntSafe(targetProfile.money) + amount).toString();
    savePersistentData();
    return void await safeSend(sock, chatId, { text: `*🌙تم منح ${amount.toString()} ل @${normalizeId(targetJid)}🌙*`, mentions: [targetJid] }, msg);
  }

  if (text === '.صورة بوت') {
    if (!(await requireModeratorCommand(sock, chatId, msg))) return;
    const quotedImg = getQuotedImageMessage(msg);
    if (!quotedImg) return void await safeSend(sock, chatId, { text: '*🌙اعمل ريبلاي على صورة واكتب .صورة بوت🌙*' }, msg);
    const stream = await downloadContentFromMessage(quotedImg, 'image');
    const chunks = []; for await (const chunk of stream) chunks.push(chunk);
    saveBotMoonImageBuffer(Buffer.concat(chunks));
    return void await safeSend(sock, chatId, { text: '*🌙تم حفظ الصورة للبوت🌙*' }, msg);
  }

  if (text.startsWith('.لقب')) {
    if (!(await requireModeratorCommand(sock, chatId, msg))) return;
    const titleVal = extractCommandArgsWithoutMentions(text, '.لقب');
    if (!titleVal) return void await safeSend(sock, chatId, { text: '*يرجى كتابة اللقب المطلوب*' }, msg);
    const targetJid = getMentionedJids(msg)[0] || senderJid;
    getUserProfile(targetJid).title = titleVal; savePersistentData();
    return void await safeSend(sock, chatId, { text: `*🌙تم حفظ اللقب ${titleVal} ل @${normalizeId(targetJid)}🌙*`, mentions: [targetJid] }, msg);
  }

  if (text.startsWith('.رتبة')) {
    if (!(await requireModeratorCommand(sock, chatId, msg))) return;
    const rankVal = extractCommandArgsWithoutMentions(text, '.رتبة');
    if (!rankVal) return void await safeSend(sock, chatId, { text: '*يرجى كتابة الرتبة المطلوبة*' }, msg);
    const targetJid = getMentionedJids(msg)[0] || senderJid;
    getUserProfile(targetJid).rank = rankVal; savePersistentData();
    return void await safeSend(sock, chatId, { text: `*🌙تم حفظ الرتبة ${rankVal} ل @${normalizeId(targetJid)}🌙*`, mentions: [targetJid] }, msg);
  }

  if (text.startsWith('.فلوس')) {
    if (!(await requireModeratorCommand(sock, chatId, msg))) return;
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

  if (text.startsWith('.خصم') && !text.startsWith('.خصم انذار') && !text.startsWith('.خصم قلب') && !text.startsWith('.خصم لقب')) {
    if (!(await requireModeratorCommand(sock, chatId, msg))) return;
    const mentioned = getMentionedJids(msg);
    const amount = parsePositiveBigInt(extractCommandArgsWithoutMentions(text, '.خصم'));
    if (!amount) return void await safeSend(sock, chatId, { text: '*🌙يرجى كتابة رقم صحيح🌙*' }, msg);
    const targetProfile = getUserProfile(mentioned[0] || senderJid);
    if (!isUserInfiniteMoney(targetProfile)) {
      const currBal = toBigIntSafe(targetProfile.money);
      targetProfile.money = (currBal > amount ? currBal - amount : 0n).toString();
      savePersistentData();
    }
    return void await safeSend(sock, chatId, { text: `*🌙تم خصم ${amount.toString()}🌙*` }, msg);
  }

  if (text.startsWith('.طرد')) {
    if (!(await requireModeratorCommand(sock, chatId, msg))) return;
    const argsText = text.slice('.طرد').trim();
    if (argsText === 'الكل' || argsText === '@الكل') { await kickAllExceptAdminsAndBot(sock, chatId); return void await safeSend(sock, chatId, { text: '*🌙تم طرد الكل🌙*' }, msg); }
    const mentioned = getMentionedJids(msg);
    if (!mentioned.length) return void await safeSend(sock, chatId, { text: '*يرجى منشن الشخص المطلوب*' }, msg);
    await safeSend(sock, chatId, { text: `*🌙تم طرد @${normalizeId(mentioned[0])}🌙*`, mentions: [mentioned[0]] }, msg);
    await kickGroupMember(sock, chatId, mentioned[0]);
    return;
  }

  if (text === '.حظر' || text.startsWith('.حظر ')) {
    if (!(await requireModeratorCommand(sock, chatId, msg))) return;
    const mentioned = getMentionedJids(msg);
    if (mentioned.length) { setUserBannedFromGames(chatId, mentioned[0], true); return void await safeSend(sock, chatId, { text: `*🌙تم حظر @${normalizeId(mentioned[0])} من الالعاب🌙*`, mentions: [mentioned[0]] }, msg); }
    setGamesBanned(chatId, true); return void await safeSend(sock, chatId, { text: '*🌙تم حظر الالعاب🌙*' }, msg);
  }

  if (text === '.فك' || text.startsWith('.فك ')) {
    if (!(await requireModeratorCommand(sock, chatId, msg))) return;
    const mentioned = getMentionedJids(msg);
    if (mentioned.length) { setUserBannedFromGames(chatId, mentioned[0], false); return void await safeSend(sock, chatId, { text: `*🌙تم فك حظر الالعاب عن @${normalizeId(mentioned[0])}🌙*`, mentions: [mentioned[0]] }, msg); }
    setGamesBanned(chatId, false); return void await safeSend(sock, chatId, { text: '*🌙تم فتح الالعاب🌙*' }, msg);
  }

  if (text.startsWith('.اشراف')) {
    if (!(await requireModeratorCommand(sock, chatId, msg))) return;
    const m = getMentionedJids(msg);
    if (!m[0]) return void await safeSend(sock, chatId, { text: '*يرجى منشن الشخص المطلوب*' }, msg);
    await updateGroupAdminRole(sock, chatId, m[0], 'promote');
    return void await safeSend(sock, chatId, { text: '*🌙تم الاشراف🌙*' }, msg);
  }

  if (text.startsWith('.تنزيل')) {
    if (!(await requireModeratorCommand(sock, chatId, msg))) return;
    const m = getMentionedJids(msg);
    if (!m[0]) return void await safeSend(sock, chatId, { text: '*يرجى منشن الشخص المطلوب*' }, msg);
    await updateGroupAdminRole(sock, chatId, m[0], 'demote');
    return void await safeSend(sock, chatId, { text: '*🌙تم التنزيل🌙*' }, msg);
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
