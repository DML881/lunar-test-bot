// LUNAR_SAFE_PROCESS_GUARD
process.on("unhandledRejection", (e) => {
  const m = String(e?.message || e || "");
  if (m.includes("MessageCounterError") || m.includes("bad-request")) return;
  console.log("SAFE_REJECTION:", m);
});
process.on("uncaughtException", (e) => {
  const m = String(e?.message || e || "");
  if (m.includes("MessageCounterError")) return;
  console.log("SAFE_EXCEPTION:", m);
});
// SAFE_UNHANDLED_REJECTION
// SILENCE_SIGNAL_NOISE
const __origErr = console.error.bind(console);
console.error = (...args) => {
  const m = String(args[0] || "");
  if (m.includes("MessageCounterError") || m.includes("Failed to decrypt message") || m.includes("Session error:")) return;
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
function hasAnyMention(msg, text) {
  try {
    const m = typeof getMentionedJids === "function" ? getMentionedJids(msg) : [];
    if (Array.isArray(m) && m.length > 0) return true;
  } catch (_) {}
  return String(text || "").includes("@");
}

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

const ADMIN_NUMBERS = new Set([
  '201002707721',
  '201063533764',
  '201126599973',
]);

const PRIMARY_OWNER_KEY = '201002707721';

const BASE_DIR = path.resolve(__dirname);
const DATA_FILE = path.join(BASE_DIR, 'bot_data.json');
const TEMP_DATA_FILE = path.join(BASE_DIR, 'bot_data.json.tmp');
const BACKUP_DATA_FILE = path.join(BASE_DIR, 'bot_data.backup.json');
const AVATARS_DIR = path.join(BASE_DIR, 'avatars');
const MEDIA_TEMP_DIR = path.join(BASE_DIR, 'temp_songs');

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

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

const activeGames = new Map();
const pendingSongRequests = new Map();
const processedIds = new Set();
const chatModerators = new Map();
const knownAdminIds = new Set();
const mutedChats = new Map();
const gamesBannedChats = new Map();

let isStarting = false;
let reconnectTimer = null;
let activeSock = null;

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

function formatMoneyDisplay(profile) {
  if (isUserInfiniteMoney(profile)) return '∞';
  return toBigIntSafe(profile?.money).toString();
}

function normalizeId(jid) {
  if (!jid) return '';
  return String(jid).split(':')[0].split('@')[0].replace(/[^0-9]/g, '');
}

function getUserKey(jid) {
  const rawNum = normalizeId(jid);
  if (rawNum === '261761747910732' || rawNum === '201002707721') return PRIMARY_OWNER_KEY;
  if (rawNum === '201063533764') return '201063533764';
  if (rawNum === '201126599973') return '201126599973';
  if (knownAdminIds.has(jid) || (rawNum && knownAdminIds.has(rawNum))) return PRIMARY_OWNER_KEY;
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
  const empty = { users: {}, adminBalance: '0' };
  const primary = tryReadJsonFile(DATA_FILE);
  const backup = tryReadJsonFile(BACKUP_DATA_FILE);
  const source = primary || backup;
  if (!source) return empty;
  const mergedUsers = {};
  const rawUsers = source.users && typeof source.users === 'object' ? source.users : {};
  const backupUsers = backup?.users && typeof backup.users === 'object' ? backup.users : {};
  for (const [k, v] of Object.entries({ ...backupUsers, ...rawUsers })) {
    const canonicalKey = k === '261761747910732' || k === '201002707721' ? PRIMARY_OWNER_KEY : k;
    if (!mergedUsers[canonicalKey]) {
      mergedUsers[canonicalKey] = {
        title: null, rank: null, money: '0', infiniteMoney: false,
        streak: 0, dailyMsgs: 0, streakWindowStart: Date.now(),
        warnings: [], wins: 0, avatarPath: null
      };
    }
    mergeUserEntry(mergedUsers[canonicalKey], v);
  }
  return { users: mergedUsers, adminBalance: source.adminBalance !== undefined ? String(source.adminBalance) : '0' };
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

const WIN_MESSAGE = '*🌙مبروك لقد فزت🌙*';
const ADMIN_ONLY_MESSAGE = '*🌙هذا الأمر للأدمن فقط🌙*';
const GAMES_BANNED_MESSAGE = '*🌙الالعاب مقفولة حاليا🌙*';

function getChatModSet(chatId) {
  if (!chatModerators.has(chatId)) chatModerators.set(chatId, new Set());
  return chatModerators.get(chatId);
}
function isChatMuted(chatId) { return Boolean(mutedChats.get(chatId)); }
function setChatMuted(chatId, muted) { mutedChats.set(chatId, Boolean(muted)); }
function areGamesBanned(chatId) { return Boolean(gamesBannedChats.get(chatId)); }
function setGamesBanned(chatId, banned) { gamesBannedChats.set(chatId, Boolean(banned)); }

function getSenderCandidates(msg) {
  return [...new Set([msg.key?.participant, msg.key?.participantPn, msg.key?.remoteJid].filter(Boolean))];
}
function getPrimarySenderJid(msg) {
  return msg.key?.participant || msg.key?.participantPn || msg.key?.remoteJid || '';
}
function registerAdminIfMatched(msg) {
  const candidates = getSenderCandidates(msg);
  if (candidates.some((jid) => ADMIN_NUMBERS.has(normalizeId(jid)))) {
    for (const jid of candidates) {
      knownAdminIds.add(jid);
      const num = normalizeId(jid);
      if (num) knownAdminIds.add(num);
    }
  }
}
function isSenderInIdSet(msg, idSet) {
  for (const jid of getSenderCandidates(msg)) {
    const num = normalizeId(jid);
    if (idSet.has(jid) || (num && idSet.has(num))) return true;
    if (num && [...idSet].some((entry) => normalizeId(entry) === num || entry === num)) return true;
  }
  return false;
}
function isPrimaryAdmin(msg) {
  registerAdminIfMatched(msg);
  return isSenderInIdSet(msg, ADMIN_NUMBERS) || isSenderInIdSet(msg, knownAdminIds);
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
function getMentionedJids(msg) {
  const ctx = getContextInfo(msg);
  return Array.isArray(ctx?.mentionedJid) && ctx.mentionedJid.length > 0 ? ctx.mentionedJid : [];
}
function getQuotedImageMessage(msg) {
  const quoted = unwrapMessage(getContextInfo(msg)?.quotedMessage);
  return quoted?.imageMessage || null;
}
function isAuthorizedMod(chatId, msg) {
  if (isPrimaryAdmin(msg)) return true;
  return isSenderInIdSet(msg, getChatModSet(chatId));
}
async function resolveGroupTargetJid(sock, chatId, targetJid) {
  if (!chatId.endsWith('@g.us')) return targetJid;
  try {
    const meta = await sock.groupMetadata(chatId);
    const targetNum = normalizeId(targetJid);
    const matched = (meta?.participants || []).find((p) => p.id === targetJid || (targetNum && normalizeId(p.id) === targetNum));
    return matched?.id || targetJid;
  } catch (_) {
    return targetJid;
  }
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
async function kickAllExceptAdminsAndBot(sock, chatId, senderJid) {
  if (!chatId.endsWith('@g.us')) return;
  try {
    const meta = await sock.groupMetadata(chatId);
    const botNum = normalizeId(sock.user?.id || '');
    const senderNum = normalizeId(senderJid);
    const protectedNums = new Set([...ADMIN_NUMBERS, ...[...knownAdminIds].map(normalizeId).filter(Boolean), botNum, senderNum].filter(Boolean));
    const toKick = (meta?.participants || []).map((p) => p.id).filter((jid) => {
      if (!jid) return false;
      const num = normalizeId(jid);
      return !(num && protectedNums.has(num)) && !knownAdminIds.has(jid);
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
function extractSingerName(info) {
  if (Array.isArray(info?.artists) && info.artists.length > 0) return info.artists.filter(Boolean).join(', ');
  if (info?.artist) return String(info.artist).trim();
  if (info?.uploader) return String(info.uploader).trim().replace(/\s*-\s*Topic$/i, '');
  if (info?.channel) return String(info.channel).trim();
  return 'غير معروف';
}
function cleanSongTitle(rawTitle, fallbackQuery) {
  const cleaned = String(rawTitle || '').replace(/^\.اغنية\s*/i, '').trim();
  return cleaned || String(fallbackQuery || '').replace(/^\.اغنية\s*/i, '').trim() || 'غير معروف';
}
async function searchYouTubeVideoId(query) {
  const cleanQ = String(query || "").trim();
  if (!cleanQ) return null;
  try {
    const stdout = await runCommand("yt-dlp", [
      "ytsearch1:" + cleanQ,
      "--flat-playlist",
      "--dump-json",
      "--no-warnings",
      "--no-playlist"
    ], 25000);
    const firstLine = String(stdout || "").trim().split("\n").find((l) => l.trim().startsWith("{"));
    if (firstLine) {
      try {
        const item = JSON.parse(firstLine);
        if (item?.id) return String(item.id).trim();
      } catch (_) {}
    }
  } catch (err) {
    console.log("YT SEARCH ERROR:", err?.message || err);
  }
  return null;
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

  return {
    videoUrl,
    title,
    singer,
    views,
    uploadDate,
    language,
    thumbnail
  };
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
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶٧٨٩".indexOf(d)));

  const match = cleaned.match(/([0-9]+(?:\.[0-9]+)?(?:\s*[+\-*/]\s*[0-9]+(?:\.[0-9]+)?)+)/);
  if (!match) return null;
  const compact = match[1].replace(/\s+/g, "");
  const result = evalSimpleArithmetic(compact);
  if (result === null) return null;
  const pretty = compact.replace(/\*/g, "×").replace(/\//g, "÷");
  return "ناتج " + pretty + " يساوي " + result;
}

function buildNaturalFallbackReply(promptText, recentMessages) {
  const q = String(promptText || "").trim();
  const mathAns = trySmartMathAnswer(q);
  if (mathAns) return mathAns;

  const prevAssistant = Array.isArray(recentMessages)
    ? [...recentMessages].reverse().find((m) => m.role === "assistant")?.content || ""
    : "";

  if (/(قرش|shark)/i.test(q) || (/(اختار|معاك|اتفق|صح|نفس الشي)/i.test(q) && /(قرش|ديناصور)/i.test(prevAssistant))) {
    return "اتفقنا 🦈 القرش هيبة في المحيط، سرعة وهيمنة من غير ما يضيع وقته في الدراما. ناوي تغزو أي بحر الأول؟";
  }
  if (/(ديناصور|dino)/i.test(q)) {
    return "الديناصور ملك زمنه 🦖 بس المشكلة حجمه كان هيخليك مشهور بالغصب في كل مكان.";
  }
  if (/^(مرحبا|اهلا|أهلا|هلا|السلام|سلام|هاي|hi|hello)/i.test(q)) {
    return "هلا والله، منور الشات. قولي إيه اللي في بالك النهاردة؟";
  }
  if (/(كيف حالك|عامل ايه|اخبارك|شلونك|كيفك)/i.test(q)) {
    return "تمام الحمد لله، شغال ومصحصح معاك. وأنت إيه أخبارك؟";
  }
  if (/(اسمك|مين انت|من انت)/i.test(q)) {
    return "أنا لونار، مساعدك في الشات. نتكلم في أي موضوع تحبه، أسئلة أو نقاش أو هزار.";
  }
  if (/(شاطر|احسنت|كفو|بطل|شكرا|شكراً|يسلمو)/i.test(q)) {
    return "تسلم يا صاحبي، كلك ذوق. إيه الخطوة الجاية؟";
  }

  if (prevAssistant) {
    const shortPrev = prevAssistant.replace(/\s+/g, " ").slice(0, 75);
    return "حلو، دامنا بنتكلم عن (" + shortPrev + ")، رأيي إن الفكرة ممتعة وفيها أبعاد حلوة لو تعمقنا فيها. تحب نركز على أي نقطة بالتحديد؟";
  }

  return "فكرة لطيفة، خلينا نفككها ببساطة: إيه أكتر حاجة لفتت نظرك في الموضوع ده؟";
}

async function fetchExternalAiText(promptText, tierName, historyText, timeoutMs) {
  const isPro = tierName === "Lunar-Pro";
  const plainPrompt = String(promptText || "")
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, "")
    .trim() || promptText;

  const styleGuide = isPro
    ? "أنت مساعد ذكي، عميق، واضح، ومحادثتك طبيعية جداً باللغة العربية كأنك تكلم شخصاً في شات حقيقي. أجب مباشرة وبأسلوب إنساني سلس بدون علامات **."
    : "أنت مساعد ذكي ومحادثتك طبيعية وودودة وسلسة باللغة العربية كأنك تكلم صديقك في شات. أجب مباشرة بدون علامات **.";

  const contextSection = historyText ? "\nالمحادثة السابقة:\n" + historyText + "\n" : "";

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs || 3500);
    const url = "https://text.pollinations.ai/" + encodeURIComponent(styleGuide + contextSection + "المستخدم: " + plainPrompt);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const raw = ((await res.text()) || "").trim();
      const clean = raw.replace(/\*\*/g, "").trim();
      if (
        clean &&
        !clean.startsWith("<!DOCTYPE") &&
        !clean.startsWith("<html") &&
        !clean.includes("502 Bad Gateway") &&
        !clean.includes("Rate limit")
      ) {
        return clean.slice(0, isPro ? 1700 : 1100);
      }
    }
  } catch (_) {}

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs || 2500);
    const ddgUrl = "https://api.duckduckgo.com/?q=" + encodeURIComponent(plainPrompt) + "&format=json&no_html=1&skip_disambig=1";
    const res = await fetch(ddgUrl, { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const ddg = await res.json();
      if (ddg && ddg.AbstractText) {
        return String(ddg.AbstractText).trim().slice(0, 1000);
      }
    }
  } catch (_) {}

  return buildNaturalFallbackReply(promptText, []);
}

function isUserSubscribedLunar(profile) {
  const sub = profile && profile.subscription;
  return Boolean(sub && sub.subscribedAt);
}

function getLunarTierName(profile) {
  return isUserSubscribedLunar(profile) ? "Lunar-Plus" : "Lunar-AI";
}

function buildSwitchModeMessage(profile) {
  const modeName = getLunarTierName(profile);
  return "_*🌙تم التبديل لمود " + modeName + "🌙*_";
}

function isMediaGenerationRequest(promptText) {
  const q = String(promptText || "").toLowerCase();
  return /(اصنع|اعمل|سوي|انشئ|هات|نزل|شغل|ابغى|ابي|اريد).*(فيديو|فديو|مقطع فيديو|اغنية|أغنية|اغنيه|أغنيه|ميوزك|موسيقى|song|music|video)/i.test(q)
    || /^(فيديو|فديو|اغنية|أغنية|اغنيه|أغنيه|موسيقى|ميوزك)/i.test(q.trim());
}

function buildSmartConversationalFallback(promptText, recentMessages) {
  const q = String(promptText || "").trim();
  const mathAns = trySmartMathAnswer(q);
  if (mathAns) return mathAns;

  const prevBot = Array.isArray(recentMessages)
    ? [...recentMessages].reverse().find((m) => m.role === "assistant")?.content || ""
    : "";

  if (/^(مرحبا|اهلا|أهلا|هلا|السلام|سلام|هاي|hi|hello)/i.test(q)) {
    return "أهلاً بك يا صديقي، أنا بخير والحمد لله. كيف حالك أنت ووش نقدر نبدأ فيه اليوم؟";
  }
  if (/(كيف حالك|عامل ايه|اخبارك|شلونك|كيفك)/i.test(q)) {
    return "أنا تمام وزي الفل، شغال ومصحصح معاك. وأنت كيف أمورك؟";
  }
  if (/(اسمك|مين انت|من انت)/i.test(q)) {
    return "أنا لونار، مساعدك الذكي في الشات. أقدر أساعدك في الأسئلة، الأفكار، الكتابة، والحسابات.";
  }
  if (prevBot) {
    const shortPrev = prevBot.replace(/\s+/g, " ").slice(0, 80);
    return "فاهم قصدك تمامًا بناءً على كلامنا عن (" + shortPrev + "). كمل الفكرة أو حدد اللي تبي نسويه بالضبط.";
  }

  return "فكرة لطيفة، قولي التفاصيل اللي تحب نبدأ فيها.";
}
async function fetchAiResponseText(promptText, modeName, historyText, timeoutMs) {
  const plainPrompt = String(promptText || "")
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, "")
    .trim() || String(promptText || "").trim();
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";

  if (!apiKey) {
    console.log("[LUNAR_GEMINI_ERR] Missing GEMINI_API_KEY");
    return null;
  }

  const systemPrompt = [
    "اسمك لونار (Lunar) وأنت مساعد ذكاء اصطناعي ودود، ذكي، دافئ، وعفوي.",
    "تحدث بالعربية الطبيعية الودودة والمباشرة كأنك تتكلم في شات حقيقي، وتفاعل بصدق مع مشاعر المستخدم وفرحته أو حزنه وتحياته قبل أي شيء."
  ].join(" ");

  const fullUserText = historyText
    ? "سياق سابق:\n" + historyText + "\n\nرسالة المستخدم:\n" + plainPrompt
    : plainPrompt;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs || 15000);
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
      console.log("[LUNAR_GEMINI_EMPTY]");
      return null;
    }
    return reply;
  } catch (err) {
    console.log("[LUNAR_GEMINI_ERR]", err && err.message ? err.message : String(err));
    return null;
  }
}

function enforceLunarIdentityText(text, modeName) {
  const safeMode = modeName || "Lunar-AI";
  return String(text || "")
    .replace(/ChatGPT/gi, safeMode)
    .replace(/شات\s*جي\s*بي\s*تي/gi, "لونار")
    .replace(/OpenAI/gi, "لونار");
}

async function generateLunarAiReply(promptText, senderJid) {
  const cleanPrompt = String(promptText || "").trim();
  const profile = getUserProfile(senderJid);
  const modeName = getLunarTierName(profile);
  const isPlus = isUserSubscribedLunar(profile);

  if (typeof ensureUserChatSession === "function") {
    const session = ensureUserChatSession(profile);
    const recent = Array.isArray(session.messages) ? session.messages.slice(-8) : [];
    const historyText = recent
      .map((m) => (m.role === "user" ? "المستخدم: " : "المساعد: ") + m.content)
      .join("\n");

    session.messages.push({ role: "user", content: cleanPrompt, at: Date.now() });
    if (session.messages.length > 40) session.messages = session.messages.slice(-40);

    if (!isPlus && isMediaGenerationRequest(cleanPrompt)) {
      const restrictedMsg = "صناعة الفيديو أو الأغنية متاحة لمشتركي مود Lunar-Plus فقط. باقي الأسئلة والطلبات العادية أقدر أساعدك فيها هنا عادي.";
      session.messages.push({ role: "assistant", content: restrictedMsg, at: Date.now() });
      if (typeof savePersistentData === "function") savePersistentData();
      return "[" + modeName + "] " + enforceLunarIdentityText(restrictedMsg, modeName);
    }

    let replyBody = trySmartMathAnswer(cleanPrompt);
    if (!replyBody) {
      replyBody = await fetchAiResponseText(cleanPrompt, modeName, historyText, 3500);
    }
    if (!replyBody) {
      replyBody = buildSmartConversationalFallback(cleanPrompt, recent);
    }

    session.messages.push({ role: "assistant", content: replyBody, at: Date.now() });
    if (session.messages.length > 40) session.messages = session.messages.slice(-40);
    if (typeof savePersistentData === "function") savePersistentData();

    return "[" + modeName + "] " + enforceLunarIdentityText(replyBody, modeName);
  }

  if (!isPlus && isMediaGenerationRequest(cleanPrompt)) {
    return "[" + modeName + "] صناعة الفيديو أو الأغنية متاحة لمشتركي مود Lunar-Plus فقط.";
  }
  const direct = trySmartMathAnswer(cleanPrompt) || (await fetchAiResponseText(cleanPrompt, modeName, "", 3500));
  return "[" + modeName + "] " + enforceLunarIdentityText((direct || buildSmartConversationalFallback(cleanPrompt, [])), modeName);
}

function isAiModeEnabled(profile) {
  return Boolean(profile && profile.aiModeActive);
}

function setAiModeEnabled(profile, enabled) {
  if (!profile || typeof profile !== "object") return false;
  profile.aiModeActive = Boolean(enabled);
  return profile.aiModeActive;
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
  const query = String(rawArgs || "").trim();
  if (!query) {
    return void await safeSend(sock, chatId, { text: "*🌙اكتب كلمة البحث بعد الأمر، مثال: .صور غوجو🌙*" }, msg);
  }

  const urls = await fetchTopLunarImages(query, 10);
  if (!urls.length) {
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
    return void await safeSend(sock, chatId, { text: "*🌙تعذر إرسال الصور حالياً، أعد المحاولة🌙*" }, msg);
  }

  return void await safeSend(sock, chatId, { text: "*🌙LUNAR IMAGES🌙*" }, msg);
}

const NEW_LUNAR_MENU = [
  "*🌙LUNAR MENU🌙*",
  "*🌙.بوت — .منيو — .العاب🌙*",
  "*🌙.بروفايل — .القاب — .منشن🌙*",
  "*🌙.اغنية — .صور — .سويتش — .اشتراك🌙*",
  "*🌙.تشغيل — .ايقاف — .قفل — .فتح🌙*",
  "*🌙.طرد — .حظر — .فك — .اشراف — .تنزيل🌙*",
  "*🌙.لقب — .رتبة — .فلوس — .خصم — .انذار — .خصم انذار🌙*",
  "*🌙.فلوسي — .خصمي — .صورة🌙*",
  "*🌙LUNAR MENU🌙*"
].join("\n");

const NEW_LUNAR_GAMES_LIST = [
  "_*🌙LUNAR MINIGAMES🌙*_",
  "_*🌙اعلام🌙*_",
  "_*🌙كتابة🌙*_",
  "_*🌙تفكيك🌙*_",
  "_*🌙تركيب🌙*_",
  "_*🌙سؤال🌙*_",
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
    "*🌙مبروك فزت " + mentionTag + "🌙*",
    "*🌙الاجابة: " + answerText + "🌙*",
    "*🌙اللعبة: " + gameLabel + "🌙*",
    "*🌙ربحت: 5LC🌙*"
  ].join("\n");
}

async function checkAndHandleGameWinner(sock, chatId, msg, senderJid, rawText) {
  const round = activeMinigameRounds.get(chatId);
  if (!round) return false;
  const cleanMsg = String(rawText || "").trim();
  if (!cleanMsg || cleanMsg.startsWith(".")) return false;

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
  }

  if (!isMatch) return false;

  activeMinigameRounds.delete(chatId);
  awardLunarCoinsToWinner(senderJid, 5);
  const winText = buildGameWinMessage(senderJid, displayAnswer, gameLabel);
  await safeSend(sock, chatId, { text: winText, mentions: [senderJid] }, msg);
  return true;
}

async function handleLunarExtraGameCommands(sock, chatId, msg, text) {
  if (text === ".العاب" || text === ".ألعاب") {
    await safeSend(sock, chatId, { text: NEW_LUNAR_GAMES_LIST }, msg);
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
    const quote = LUNAR_QUOTES[Math.floor(Math.random() * LUNAR_QUOTES.length)];
    activeMinigameRounds.set(chatId, { type: "typing", target: quote, startedAt: Date.now() });
    await safeSend(sock, chatId, { text: "*🌙اكتب الجملة🌙*\n*🌙" + quote + "🌙*" }, msg);
    return true;
  }
  if (text === ".سؤال") {
    const riddle = LUNAR_RIDDLES[Math.floor(Math.random() * LUNAR_RIDDLES.length)];
    activeMinigameRounds.set(chatId, { type: "riddle", answers: riddle.a, displayAnswer: riddle.a[0], startedAt: Date.now() });
    await safeSend(sock, chatId, { text: "*🌙ما هي الاجابة🌙*\n*🌙" + riddle.q + "🌙*" }, msg);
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
    else if (typeof unwrapMessage === "function") {
      const u = unwrapMessage(m);
      if (u && u !== m) m = u;
      else break;
    } else break;
  }
  if (!m) return "";
  if (typeof m.conversation === "string") return m.conversation.trim();
  if (typeof m.extendedTextMessage?.text === "string") return m.extendedTextMessage.text.trim();
  if (typeof m.imageMessage?.caption === "string") return m.imageMessage.caption.trim();
  if (typeof m.videoMessage?.caption === "string") return m.videoMessage.caption.trim();
  return "";
}

function isBotOwnReply(text) {
  const t = String(text || "").trim();
  if (!t) return true;
  if (t.startsWith(".")) return false;
  if (
    t.startsWith("🌙جاري البحث") ||
    t.startsWith("*🌙جاري البحث") ||
    t.startsWith("*🌙 تم تحميل") ||
    t.startsWith("*🌙 تم إرسال") ||
    t.includes("[Lunar-AI]") ||
    t.includes("[Lunar-Plus]") ||
    t.includes("[Lunar-Pro]") ||
    t.startsWith("*🌙مرحبا انا لونار🌙*")
  ) {
    return true;
  }
  return false;
}

async function safeSend(sock, jid, content, quoted) {
  try { return await sock.sendMessage(jid, content, quoted ? { quoted } : undefined); }
  catch (err) { console.log('SEND ERROR:', err?.message || err); return null; }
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
  if (!getUserKey(senderJid)) return;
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
    `*🌙الـرتـ✨بـة: ${profile.rank || 'عضو'}🌙*`,
    `*🌙فـلـ💵وس: ${formatMoneyDisplay(profile)}🌙*`,
    `*🌙سـتـ🔥ريـك: ${profile.streak}🌙*`,
    `*🌙انـذا📛رات: ${profile.warnings.length}🌙*`,
    `*🌙الانـتـ🏆صـارات: ${profile.wins}🌙*`
  ].join('\n');
}
function parseSubscriptionInput(rawInput) {
  const cleaned = String(rawInput || "").trim();
  if (!cleaned) return null;
  const parts = cleaned.split(/\s+/);
  let costRaw = "";
  let durationText = "";

  if (parts.length === 1 && parsePositiveBigInt(parts[0])) {
    costRaw = parts[0];
    durationText = "مؤقتة";
  } else if (parts.length >= 2 && parsePositiveBigInt(parts[parts.length - 1])) {
    costRaw = parts[parts.length - 1];
    durationText = parts.slice(0, -1).join(" ").trim() || "مؤقتة";
  } else {
    const match = cleaned.match(/^(.*?)\s+([0-9٠-٩۰-۹]+)$/);
    if (match) {
      durationText = (match[1] || "").trim() || "مؤقتة";
      costRaw = (match[2] || "").trim();
    }
  }

  const cost = parsePositiveBigInt(costRaw);
  if (!cost) return null;
  return { durationText, cost };
}

function extractCommandArgsWithoutMentions(fullText, commandPrefix) {
  return fullText.slice(commandPrefix.length).replace(/@[0-9]+/g, '').trim();
}

async function handleIncomingMessage(sock, msg) {
  if (!msg || !msg.message || !msg.key?.id) return;
  if (msg.key.fromMe) return;

  const msgId = msg.key.id;
  if (processedIds.has(msgId)) return;
  processedIds.add(msgId);
  if (processedIds.size > 1000) processedIds.delete(processedIds.values().next().value);

  const chatId = msg.key.remoteJid;
  if (!chatId) return;
  registerAdminIfMatched(msg);

  const text = getMessageText(msg);
  if (!text || isBotOwnReply(text)) return;

  if (text.trim() === ".بوت" || text.trim() === "🌙.بوت🌙") {
    try {
      await sock.sendMessage(chatId, { text: "*🌙مرحبا انا لونار🌙*\n*🌙.منيو لفتح الاوامر🌙*" }, { quoted: msg });
    } catch (e) {
      console.log("BOT_REPLY_ERR:", e?.message || e);
    }
    return;
  }

  if (text) console.log("[MSG]", { fromMe: !!msg.key.fromMe, chatId, text });
  if (text && typeof handleLunarExtraGameCommands === "function" && await handleLunarExtraGameCommands(sock, chatId, msg, text)) {
    return;
  }

  const senderJid = getPrimarySenderJid(msg);
  if (typeof text !== "undefined" && text && !text.startsWith(".") && typeof checkAndHandleGameWinner === "function" && await checkAndHandleGameWinner(sock, chatId, msg, senderJid, text)) {
    return;
  }
  if (!msg.key?.fromMe && senderJid) recordDailyStreakMessage(senderJid);

  if (text === '.تشغيل') {
    if (!isAuthorizedMod(chatId, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    setChatMuted(chatId, false);
    return void await safeSend(sock, chatId, { text: '*🌙تم تشغيل البوت🌙*' }, msg);
  }
  if (text === '.ايقاف') {
    if (!isAuthorizedMod(chatId, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    setChatMuted(chatId, true);
    return void await safeSend(sock, chatId, { text: '*🌙تم ايقاف البوت🌙*' }, msg);
  }
  if (text === '.قفل') {
    if (!isAuthorizedMod(chatId, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    await setGroupAnnouncementMode(sock, chatId, true);
    return void await safeSend(sock, chatId, { text: '*🌙تم قفل الشات للاعضاء🌙*' }, msg);
  }
  if (text === '.فتح') {
    if (!isAuthorizedMod(chatId, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    await setGroupAnnouncementMode(sock, chatId, false);
    return void await safeSend(sock, chatId, { text: '*🌙تم فتح الشات للكل🌙*' }, msg);
  }
  if (isChatMuted(chatId)) return;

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
        console.log('SONG DOWNLOAD ERROR:', err?.message || err);
        await safeSend(sock, chatId, { text: '*🌙تعذر تحميل الاغنية حاليا🌙*' }, msg);
      }
      return;
    }
  }

  if (activeGames.has(chatId)) {
    const game = activeGames.get(chatId);
    if ((!game.onlyAdmin || isAuthorizedMod(chatId, msg)) && text === game.answer) {
      activeGames.delete(chatId);
      getUserProfile(senderJid).wins += 1;
      savePersistentData();
      return void await safeSend(sock, chatId, { text: WIN_MESSAGE }, msg);
    }
  }

  if (text === ".اشتراك" || text.startsWith(".اشتراك")) {
    const rawSub = text.replace(/^\.اشتراك\s*/i, "").trim();
    const parsedSub = parseSubscriptionInput(rawSub);
    if (!parsedSub) {
      return void await safeSend(sock, chatId, { text: "*🌙اكتب: .اشتراك [المدة] [المبلغ]🌙*" }, msg);
    }
    const userProfile = getUserProfile(senderJid);
    const isInfinite = isUserInfiniteMoney(userProfile);
    const currentBal = toBigIntSafe(userProfile.money);
    if (!isInfinite && currentBal < parsedSub.cost) {
      return void await safeSend(sock, chatId, { text: "*🌙ليس معك رصيد كافي🌙*" }, msg);
    }
    if (!isInfinite) {
      userProfile.money = (currentBal - parsedSub.cost).toString();
    }
    userProfile.subscription = {
      duration: parsedSub.durationText,
      cost: parsedSub.cost.toString(),
      subscribedAt: Date.now()
    };
    userProfile.aiEnabled = true;
    savePersistentData();
    return void await safeSend(sock, chatId, { text: "*🌙تم اشتراك " + parsedSub.durationText + " في لونار AI🌙*" }, msg);
  }

  if (quotedId && !text.startsWith(".") && text !== "1" && text !== "2") {
    const quotedMsgObj = getContextInfo(msg)?.quotedMessage;
    const quotedSender = getContextInfo(msg)?.participant || "";
    const botNum = normalizeId(sock.user?.id || "");
    const quotedSenderNum = normalizeId(quotedSender);
    const isReplyToBot = Boolean(quotedMsgObj) && (
      getContextInfo(msg)?.fromMe === true ||
      (botNum && quotedSenderNum === botNum) ||
      pendingSongRequests.has(quotedId)
    );
    if (isReplyToBot) {
      const aiReply = await generateLunarAiReply(text, senderJid);
      return void await safeSend(sock, chatId, { text: "*🌙" + aiReply + "🌙*" }, msg);
    }
  }

  if (!text.startsWith(".") && isAiModeEnabled(getUserProfile(senderJid)) && hasAnyMention(msg, text)) {
    const cleanPrompt = text.replace(/@[^\s]+/g, "").trim() || "مرحبا";
    const aiReply = await generateLunarAiReply(cleanPrompt, senderJid);
    return void await safeSend(sock, chatId, { text: "*🌙" + aiReply + "🌙*" }, msg);
  }

  if (text === ".صور" || text.startsWith(".صور ")) {
    const imgQuery = text.slice(4).trim();
    return void await handleLunarImagesCommand(sock, chatId, msg, imgQuery);
  }

  if (text === ".منيو" || text === ".اوامر" || text === ".أوامر") {
    return void await safeSend(sock, chatId, { text: NEW_LUNAR_MENU }, msg);
  }

  if (text === '.اغنية' || text.startsWith('.اغنية')) {
    const query = text.slice('.اغنية').trim();
    if (!query) return void await safeSend(sock, chatId, { text: NEW_LUNAR_MENU }, msg);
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
    } catch (err) {
      console.log('SONG SEARCH ERROR:', err?.message || err);
      await safeSend(sock, chatId, { text: '*🌙لم يتم العثور على الاغنية🌙*' }, msg);
    }
    return;
  }

  if (text === ".سويتش" || text.startsWith(".سويتش ")) {
    const userProf = getUserProfile(senderJid);
    const currentlyAi = isAiModeEnabled(userProf);

    if (currentlyAi) {
      setAiModeEnabled(userProf, false);
      userProf.activeSwitch = "bot";
      if (typeof savePersistentData === "function") savePersistentData();
      return void await safeSend(sock, chatId, { text: "*🌙تم الرجوع لمود البوت🌙*" }, msg);
    }

    setAiModeEnabled(userProf, true);
    userProf.activeSwitch = typeof getLunarTierName === "function" ? getLunarTierName(userProf) : "Lunar-AI";
    if (typeof savePersistentData === "function") savePersistentData();
    const switchMsg = typeof buildSwitchModeMessage === "function"
      ? buildSwitchModeMessage(userProf)
      : "_*🌙تم التبديل لمود Lunar-AI🌙*_";
    return void await safeSend(sock, chatId, { text: switchMsg }, msg);
  }

  if (text === '.منشن') {
    if (!isAuthorizedMod(chatId, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    if (!chatId.endsWith('@g.us')) return;
    try {
      const meta = await sock.groupMetadata(chatId);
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
    if (!chatId.endsWith('@g.us')) return;
    try {
      const meta = await sock.groupMetadata(chatId);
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
    const targetJid = mentioned.length > 0 ? mentioned[0] : senderJid;
    const profile = getUserProfile(targetJid);
    const profileText = buildProfileText(targetJid, profile);
    if (profile.avatarPath && fs.existsSync(profile.avatarPath)) {
      await safeSend(sock, chatId, { image: fs.readFileSync(profile.avatarPath), caption: profileText, mentions: [targetJid] }, msg);
    } else {
      await safeSend(sock, chatId, { text: profileText, mentions: [targetJid] }, msg);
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
      return void await safeSend(sock, chatId, { text: `*🌙تم منح ∞ ل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
    }
    const amount = parsePositiveBigInt(rawAmount);
    if (!amount) return void await safeSend(sock, chatId, { text: '*🌙يرجى كتابة رقم صحيح🌙*' }, msg);
    const senderBal = toBigIntSafe(senderProfile.money);
    if (!senderInfinite && senderBal < amount) return void await safeSend(sock, chatId, { text: '*🌙ليس معك رصيد كافي🌙*' }, msg);
    if (!senderInfinite) senderProfile.money = (senderBal - amount).toString();
    if (!isUserInfiniteMoney(targetProfile)) targetProfile.money = (toBigIntSafe(targetProfile.money) + amount).toString();
    savePersistentData();
    return void await safeSend(sock, chatId, { text: `*🌙تم منح ${amount.toString()} ل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
  }

  if (text.startsWith('.فلوسي')) {
    if (!isAuthorizedMod(chatId, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const rawVal = text.slice('.فلوسي').trim();
    const adminProfile = getUserProfile(senderJid);
    if (isInfinitySymbol(rawVal)) {
      adminProfile.infiniteMoney = true; adminProfile.money = '∞'; db.adminBalance = '∞'; savePersistentData();
      return void await safeSend(sock, chatId, { text: '*🌙تم حفظ ∞ للأدمن🌙*' }, msg);
    }
    const amount = parsePositiveBigInt(rawVal);
    if (!amount) return void await safeSend(sock, chatId, { text: '*🌙يرجى كتابة رقم صحيح🌙*' }, msg);
    adminProfile.infiniteMoney = false;
    const nextBal = toBigIntSafe(adminProfile.money) + amount;
    adminProfile.money = nextBal.toString(); db.adminBalance = nextBal.toString(); savePersistentData();
    return void await safeSend(sock, chatId, { text: `*🌙تم حفظ ${amount.toString()} للأدمن🌙*` }, msg);
  }

  if (text.startsWith('.خصمي')) {
    if (!isAuthorizedMod(chatId, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const amount = parsePositiveBigInt(text.slice('.خصمي').trim());
    if (!amount) return void await safeSend(sock, chatId, { text: '*🌙يرجى كتابة رقم صحيح🌙*' }, msg);
    const adminProfile = getUserProfile(senderJid);
    if (!isUserInfiniteMoney(adminProfile)) {
      const currBal = toBigIntSafe(adminProfile.money);
      const nextBal = currBal > amount ? currBal - amount : 0n;
      adminProfile.money = nextBal.toString(); db.adminBalance = nextBal.toString(); savePersistentData();
    }
    return void await safeSend(sock, chatId, { text: `*🌙تم خصم ${amount.toString()} من الأدمن🌙*` }, msg);
  }

  if (text.startsWith('.صورة')) {
    if (!isAuthorizedMod(chatId, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const quotedImg = getQuotedImageMessage(msg);
    if (!quotedImg) return void await safeSend(sock, chatId, { text: '*🌙يرجى عمل ريبلاي على صورة🌙*' }, msg);
    const mentioned = getMentionedJids(msg);
    const targetJid = mentioned.length > 0 ? mentioned[0] : senderJid;
    const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
    const targetProfile = getUserProfile(targetJid);
    try {
      const stream = await downloadContentFromMessage(quotedImg, 'image');
      const chunks = [];
      for await (const chunk of stream) chunks.push(chunk);
      const filePath = path.join(AVATARS_DIR, `${getUserKey(targetJid)}.jpg`);
      fs.writeFileSync(filePath, Buffer.concat(chunks));
      targetProfile.avatarPath = filePath;
      savePersistentData();
      await safeSend(sock, chatId, { text: `*🌙تم حفظ الصورة ل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
    } catch (err) {
      console.log('SAVE AVATAR ERROR:', err?.message || err);
    }
    return;
  }

  if (text.startsWith('.لقب')) {
    if (!isAuthorizedMod(chatId, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const titleVal = extractCommandArgsWithoutMentions(text, '.لقب');
    if (!titleVal) return void await safeSend(sock, chatId, { text: '*يرجى كتابة اللقب المطلوب*' }, msg);
    const mentioned = getMentionedJids(msg);
    const targetJid = mentioned.length > 0 ? mentioned[0] : senderJid;
    const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
    getUserProfile(targetJid).title = titleVal;
    savePersistentData();
    return void await safeSend(sock, chatId, { text: `*🌙تم حفظ اللقب ${titleVal} ل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
  }

  if (text.startsWith('.رتبة')) {
    if (!isAuthorizedMod(chatId, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const rankVal = extractCommandArgsWithoutMentions(text, '.رتبة');
    if (!rankVal) return void await safeSend(sock, chatId, { text: '*يرجى كتابة الرتبة المطلوبة*' }, msg);
    const mentioned = getMentionedJids(msg);
    const targetJid = mentioned.length > 0 ? mentioned[0] : senderJid;
    const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
    getUserProfile(targetJid).rank = rankVal;
    savePersistentData();
    return void await safeSend(sock, chatId, { text: `*🌙تم حفظ الرتبة ${rankVal} ل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
  }

  if (text.startsWith('.فلوس') && !text.startsWith('.فلوسي')) {
    if (!isAuthorizedMod(chatId, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const mentioned = getMentionedJids(msg);
    if (!mentioned.length) return void await safeSend(sock, chatId, { text: '*يرجى منشن الشخص المطلوب*' }, msg);
    const rawVal = extractCommandArgsWithoutMentions(text, '.فلوس');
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

  if (text.startsWith('.خصم') && !text.startsWith('.خصمي') && !text.startsWith('.خصم انذار')) {
    if (!isAuthorizedMod(chatId, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const mentioned = getMentionedJids(msg);
    if (!mentioned.length) return void await safeSend(sock, chatId, { text: '*يرجى منشن الشخص المطلوب*' }, msg);
    const amount = parsePositiveBigInt(extractCommandArgsWithoutMentions(text, '.خصم'));
    if (!amount) return void await safeSend(sock, chatId, { text: '*🌙يرجى كتابة رقم صحيح🌙*' }, msg);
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
    if (!isAuthorizedMod(chatId, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const mentioned = getMentionedJids(msg);
    if (!mentioned.length) return void await safeSend(sock, chatId, { text: '*يرجى منشن الشخص المطلوب*' }, msg);
    const targetJid = mentioned[0];
    const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
    getUserProfile(targetJid).warnings.push(Date.now());
    savePersistentData();
    return void await safeSend(sock, chatId, { text: `*🌙تم اعطاء انذار ل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
  }

  if (text.startsWith('.خصم انذار')) {
    if (!isAuthorizedMod(chatId, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const mentioned = getMentionedJids(msg);
    if (!mentioned.length) return void await safeSend(sock, chatId, { text: '*يرجى منشن الشخص المطلوب*' }, msg);
    const targetJid = mentioned[0];
    const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
    const p = getUserProfile(targetJid);
    if (p.warnings.length > 0) { p.warnings.pop(); savePersistentData(); }
    return void await safeSend(sock, chatId, { text: `*🌙تم خصم انذار من @${targetTag}🌙*`, mentions: [targetJid] }, msg);
  }

  if (text.startsWith('.طرد')) {
    if (!isAuthorizedMod(chatId, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const argsText = text.slice('.طرد').trim();
    if (argsText === 'الكل' || argsText === '@الكل') {
      await kickAllExceptAdminsAndBot(sock, chatId, senderJid);
      return void await safeSend(sock, chatId, { text: '*🌙تم طرد الكل الا الأدمن والبوت🌙*' }, msg);
    }
    const mentioned = getMentionedJids(msg);
    if (!mentioned.length) return void await safeSend(sock, chatId, { text: '*يرجى منشن الشخص المطلوب*' }, msg);
    const targetJid = mentioned[0];
    const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
    await safeSend(sock, chatId, { text: `*🌙تم طرد @${targetTag}🌙*`, mentions: [targetJid] }, msg);
    await kickGroupMember(sock, chatId, targetJid);
    return;
  }

  if (text === '.حظر') {
    if (!isAuthorizedMod(chatId, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    setGamesBanned(chatId, true);
    return void await safeSend(sock, chatId, { text: '*🌙تم حظر الالعاب🌙*' }, msg);
  }
  if (text === '.فك') {
    if (!isAuthorizedMod(chatId, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    setGamesBanned(chatId, false);
    return void await safeSend(sock, chatId, { text: '*🌙تم فتح الالعاب🌙*' }, msg);
  }

  if (text.startsWith('.اشراف')) {
    if (!isAuthorizedMod(chatId, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const mentioned = getMentionedJids(msg);
    if (!mentioned.length) return void await safeSend(sock, chatId, { text: '*يرجى منشن الشخص المطلوب*' }, msg);
    const targetJid = mentioned[0];
    const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
    const modSet = getChatModSet(chatId);
    modSet.add(targetJid); if (targetTag) modSet.add(targetTag);
    await updateGroupAdminRole(sock, chatId, targetJid, 'promote');
    return void await safeSend(sock, chatId, { text: `*🌙تم اشراف @${targetTag}🌙*`, mentions: [targetJid] }, msg);
  }

  if (text.startsWith('.تنزيل')) {
    if (!isAuthorizedMod(chatId, msg)) return void await safeSend(sock, chatId, { text: ADMIN_ONLY_MESSAGE }, msg);
    const mentioned = getMentionedJids(msg);
    if (!mentioned.length) return void await safeSend(sock, chatId, { text: '*يرجى منشن الشخص المطلوب*' }, msg);
    const targetJid = mentioned[0];
    const targetTag = normalizeId(targetJid) || targetJid.split('@')[0];
    const modSet = getChatModSet(chatId);
    for (const id of [...modSet]) { if (id === targetJid || normalizeId(id) === targetTag || id === targetTag) modSet.delete(id); }
    await updateGroupAdminRole(sock, chatId, targetJid, 'demote');
    return void await safeSend(sock, chatId, { text: `*🌙تم تنزيل @${targetTag}🌙*`, mentions: [targetJid] }, msg);
  }

  if (text === '.تفكيك') {
    const banned = areGamesBanned(chatId);
    if (banned && !isAuthorizedMod(chatId, msg)) return void await safeSend(sock, chatId, { text: GAMES_BANNED_MESSAGE }, msg);
    const chosen = characters[Math.floor(Math.random() * characters.length)];
    activeGames.set(chatId, { type: 'tafkik', answer: formatSpaced(chosen), onlyAdmin: banned });
    return void await safeSend(sock, chatId, { text: `*🌙فكك الكلمة🌙*\n*🌙${chosen}🌙*` }, msg);
  }

  if (text === '.تركيب') {
    const banned = areGamesBanned(chatId);
    if (banned && !isAuthorizedMod(chatId, msg)) return void await safeSend(sock, chatId, { text: GAMES_BANNED_MESSAGE }, msg);
    const chosen = characters[Math.floor(Math.random() * characters.length)];
    activeGames.set(chatId, { type: 'tarkib', answer: chosen, onlyAdmin: banned });
    return void await safeSend(sock, chatId, { text: `*🌙ركب الكلمة🌙*\n*🌙${formatSpaced(chosen)}🌙*` }, msg);
  }

  if (text === '.اعلام') {
    const banned = areGamesBanned(chatId);
    if (banned && !isAuthorizedMod(chatId, msg)) return void await safeSend(sock, chatId, { text: GAMES_BANNED_MESSAGE }, msg);
    const chosenFlag = flagsList[Math.floor(Math.random() * flagsList.length)];
    activeGames.set(chatId, { type: 'flag', answer: chosenFlag.name, onlyAdmin: banned });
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

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
      if (!Array.isArray(messages)) return;
      for (const msg of messages) await handleIncomingMessage(sock, msg);
    });
  } catch (err) {
    console.log('START ERROR:', err?.message || err);
    scheduleReconnect(5000);
  }
}

process.on('unhandledRejection', (err) => console.log('UNHANDLED REJECTION:', err?.message || err));
process.on('uncaughtException', (err) => console.log('UNCAUGHT EXCEPTION:', err?.message || err));
startBot();
