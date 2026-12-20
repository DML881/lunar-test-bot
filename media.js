const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

const config = require('./config');
const store = require('./store');

const BASE_DIR = typeof config.BASE_DIR === 'string' && config.BASE_DIR
  ? config.BASE_DIR
  : path.resolve(__dirname);

const AVATARS_DIR = typeof config.AVATARS_DIR === 'string' && config.AVATARS_DIR
  ? config.AVATARS_DIR
  : path.join(BASE_DIR, 'avatars');

const MEDIA_TEMP_DIR = typeof config.MEDIA_TEMP_DIR === 'string' && config.MEDIA_TEMP_DIR
  ? config.MEDIA_TEMP_DIR
  : path.join(BASE_DIR, 'temp_songs');

const MAX_TST_VIDEO_BYTES = Number(config.MAX_TST_VIDEO_BYTES) || (25 * 1024 * 1024);

const BLOCKED_VIDEO_NAMES = config.BLOCKED_VIDEO_NAMES instanceof Set
  ? config.BLOCKED_VIDEO_NAMES
  : new Set(
      Array.isArray(config.BLOCKED_VIDEO_NAMES)
        ? config.BLOCKED_VIDEO_NAMES.map((x) => String(x).toLowerCase())
        : []
    );

const TST_PRIMARY_VIDEOS = Array.isArray(config.TST_PRIMARY_VIDEOS) && config.TST_PRIMARY_VIDEOS.length
  ? config.TST_PRIMARY_VIDEOS
  : ['Ss.mp4', 'Ss2.mp4', 'Ss3.mp4'];

const PRIMARY_VIDEO_NAMES = config.PRIMARY_VIDEO_NAMES instanceof Set
  ? config.PRIMARY_VIDEO_NAMES
  : new Set(TST_PRIMARY_VIDEOS.map((x) => String(x).toLowerCase()));

const TST_ORDERED_VIDEOS = [
  'AB.mp4', 'AK.mp4', 'AK2.mp4', 'AS.mp4', 'B1.mp4', 'B2.mp4', 'B3.mp4', 'BAKA.mp4',
  'CNE.mp4', 'DM.mp4', 'DMC.mp4', 'DMDMS.mp4', 'DMK.mp4', 'DMTJ.mp4', 'Fairy.mp4', 'GF.mp4',
  'GJ.mp4', 'GJ2.mp4', 'GJ9.mp4', 'GJ0.mp4', 'GK.mp4', 'GS.mp4', 'GS2.mp4', 'HJ.mp4',
  'Hcats.mp4', 'JDAS.mp4', 'JG.mp4', 'JG2.mp4', 'JJ4.mp4', 'JP.mp4', 'KK.mp4', 'KLYN.mp4',
  'LV.mp4', 'MG.mp4', 'MGE.mp4', 'ML.mp4', 'NBE.mp4', 'NEW.mp4', 'NFGJ.mp4', 'NFGJ2.mp4',
  'NN.mp4', 'OB.mp4', 'RT.mp4', 'SBMW.mp4', 'SE.mp4', 'SG.mp4', 'SK.mp4', 'SKJ.mp4',
  'SKK.mp4', 'SKKK.mp4', 'SKKKK.mp4', 'SKKKKK.mp4', 'SMN.mp4', 'SN.mp4', 'Ss.mp4', 'Ss2.mp4',
  'Ss3.mp4', 'Sukunaedit.mp4', 'Sukunaedit2.mp4', 'TJ.mp4', 'TYJJK.mp4', 'YA.mp4', 'YE.mp4', 'YOGJ.mp4',
  'ZN.mp4', 'bllk.mp4', 'bllk2.mp4', 'bllk3.mp4', 'dmslayer.mp4', 'gjjk.mp4', 'jjk.mp4', 'jjk2.mp4',
  'jjk3.mp4', 'mn.mp4', 'tokitoslayer.mp4', 'TML.mp4'
];

for (const dir of [AVATARS_DIR, MEDIA_TEMP_DIR]) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

const lastSentByChat = new Map();

function getTstFolderCandidates() {
  const homeDir = process.env.HOME || '/data/data/com.termux/files/home';
  return [
    path.join(BASE_DIR, 'TstCMDLB'),
    path.join(__dirname, 'TstCMDLB'),
    path.join(homeDir, 'TstCMDLB')
  ];
}

function getValidMediaBuffer(filePath, minBytes = 100, maxBytes = MAX_TST_VIDEO_BYTES) {
  try {
    if (!filePath || !fs.existsSync(filePath)) return null;
    const stat = fs.statSync(filePath);
    if (!stat.isFile() || stat.size < minBytes || stat.size > maxBytes) return null;
    const buf = fs.readFileSync(filePath);
    return Buffer.isBuffer(buf) && buf.length >= minBytes ? buf : null;
  } catch {
    return null;
  }
}

function findTstFileByName(name) {
  if (!name) return null;
  const cleanName = String(name).trim();
  const low = cleanName.toLowerCase();
  if (BLOCKED_VIDEO_NAMES.has(low)) return null;

  for (const folder of getTstFolderCandidates()) {
    if (!fs.existsSync(folder)) continue;
    const direct = path.join(folder, cleanName);
    if (fs.existsSync(direct)) return direct;

    try {
      const entries = fs.readdirSync(folder);
      const match = entries.find((f) => f.toLowerCase() === low);
      if (match) return path.join(folder, match);
    } catch {
      // تجاهل خطأ القراءة
    }
  }
  return null;
}

function pickRandomPrimaryVideo(chatId) {
  const pool = TST_PRIMARY_VIDEOS
    .map((name) => ({ name, filePath: findTstFileByName(name) }))
    .filter((item) => Boolean(item.filePath));

  if (!pool.length) return null;

  const last = chatId ? lastSentByChat.get(chatId) : null;
  const candidates = pool.length > 1 && last ? pool.filter((x) => x.name !== last) : pool;
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  const buffer = getValidMediaBuffer(chosen.filePath, 1024, MAX_TST_VIDEO_BYTES);
  if (!buffer) return null;

  if (chatId) lastSentByChat.set(chatId, chosen.name);
  return { name: chosen.name, filePath: chosen.filePath, buffer, mimetype: 'video/mp4' };
}

function pickTstVideoByIndex(index, chatId) {
  const idx = Number(index);
  if (!Number.isInteger(idx) || idx < 1 || idx > TST_ORDERED_VIDEOS.length) {
    return null;
  }
  const name = TST_ORDERED_VIDEOS[idx - 1];
  const filePath = findTstFileByName(name);
  if (!filePath) return null;

  const buffer = getValidMediaBuffer(filePath, 1024, MAX_TST_VIDEO_BYTES);
  if (!buffer) return null;

  if (chatId) lastSentByChat.set(chatId, name);
  return { name, filePath, buffer, mimetype: 'video/mp4' };
}

function getTstVideo(indexOrUndefined, chatId) {
  if (indexOrUndefined === undefined || indexOrUndefined === null || indexOrUndefined === '') {
    return pickRandomPrimaryVideo(chatId);
  }
  return pickTstVideoByIndex(indexOrUndefined, chatId);
}

function pickTstVideoByIndexOrDefault(idx, chatId) {
  if (idx !== undefined && idx !== null && idx !== '') {
    return pickTstVideoByIndex(idx, chatId);
  }
  return pickRandomPrimaryVideo(chatId);
}

function getStrictMoonBuffer() {
  const candidates = [
    path.join(AVATARS_DIR, 'moon.jpg'),
    path.join(AVATARS_DIR, 'moon.png'),
    path.join(AVATARS_DIR, 'lunar.jpg'),
    path.join(AVATARS_DIR, 'lunar.png'),
    path.join(MEDIA_TEMP_DIR, 'moon.jpg'),
    path.join(BASE_DIR, 'moon.jpg'),
    path.join(BASE_DIR, 'moon.png')
  ];

  for (const p of candidates) {
    const buf = getValidMediaBuffer(p, 100, MAX_TST_VIDEO_BYTES);
    if (buf) return buf;
  }

  try {
    for (const dir of [AVATARS_DIR, MEDIA_TEMP_DIR, BASE_DIR]) {
      if (!dir || !fs.existsSync(dir)) continue;
      const hit = fs.readdirSync(dir).find((f) => /^(moon|lunar).*\.(jpe?g|png|webp)$/i.test(f));
      if (hit) {
        const buf = getValidMediaBuffer(path.join(dir, hit), 100, MAX_TST_VIDEO_BYTES);
        if (buf) return buf;
      }
    }
  } catch {
    // تجاهل خطأ القراءة
  }

  return null;
}

module.exports = {
  AVATARS_DIR,
  MEDIA_TEMP_DIR,
  BLOCKED_VIDEO_NAMES,
  PRIMARY_VIDEO_NAMES,
  TST_ORDERED_VIDEOS,
  getTstFolderCandidates,
  getValidMediaBuffer,
  findTstFileByName,
  pickRandomPrimaryVideo,
  pickTstVideoByIndex,
  getTstVideo,
  pickTstVideoByIndexOrDefault,
  getStrictMoonBuffer,
  getStrictConfiguredMode: store.getStrictConfiguredMode,
  execFile
};
