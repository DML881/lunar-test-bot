const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const {
  BASE_DIR,
  AVATARS_DIR,
  MEDIA_TEMP_DIR,
  PRIMARY_VIDEO_NAMES,
  TST_PRIMARY_VIDEOS,
  BLOCKED_VIDEO_NAMES,
  MAX_TST_VIDEO_BYTES,
  TST_VIDEO_NAMES
} = require('./config');
const { getStrictConfiguredMode } = require('./store');

if (!fs.existsSync(AVATARS_DIR)) fs.mkdirSync(AVATARS_DIR, { recursive: true });
if (!fs.existsSync(MEDIA_TEMP_DIR)) fs.mkdirSync(MEDIA_TEMP_DIR, { recursive: true });

const lastSentByChat = new Map();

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
    for (const name of ['Sukunaedit.mp4', 'Sukunaedit2.mp4']) {
      const p = path.join(dir, name);
      const buf = getValidMediaBuffer(p, 1024) || getValidMediaBuffer(p, 1024, MAX_TST_VIDEO_BYTES);
      if (buf) return { buf, name, folder: dir };
    }
  }
  return null;
}

function findTstFileByName(targetName) {
  const lowTarget = String(targetName || '').toLowerCase();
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
    const hit = entries.find((e) => String(e).toLowerCase() === lowTarget);
    if (hit) {
      const fullPath = path.join(dir, hit);
      const buf = getValidMediaBuffer(fullPath, 1024) || getValidMediaBuffer(fullPath, 1024, MAX_TST_VIDEO_BYTES);
      if (buf) return { buf, name: hit, folder: dir };
    }
  }
  return null;
}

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
      const buf = getValidMediaBuffer(item.filePath, 1024) || getValidMediaBuffer(item.filePath, 1024, MAX_TST_VIDEO_BYTES);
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

function pickTstVideoByIndexOrDefault(indexNum = null, chatId = null) {
  if (indexNum !== null) {
    const idx = Number(indexNum);
    if (!Number.isInteger(idx) || idx < 1 || idx > TST_VIDEO_NAMES.length) return null;
    return findTstFileByName(TST_VIDEO_NAMES[idx - 1]);
  }
  const pool = TST_PRIMARY_VIDEOS.map((n) => findTstFileByName(n)).filter(Boolean);
  if (!pool.length) return pickWeightedTstVideoBuffer(chatId);
  const lastFile = chatId ? lastSentByChat.get(chatId) : null;
  const filtered = pool.length > 1 && lastFile ? pool.filter((x) => x.name !== lastFile) : pool;
  const chosen = filtered[Math.floor(Math.random() * filtered.length)];
  if (chatId && chosen) lastSentByChat.set(chatId, chosen.name);
  return chosen || null;
}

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
  const map = {
    ar: 'العربية', en: 'الإنجليزية', ja: 'اليابانية', ko: 'الكورية',
    es: 'الإسبانية', fr: 'الفرنسية', tr: 'التركية', hi: 'الهندية',
    ru: 'الروسية', de: 'الألمانية', pt: 'البرتغالية', it: 'الإيطالية'
  };
  if (langCode && map[langCode]) return map[langCode];
  if (/[\u0600-\u06FF]/.test(sample)) return 'العربية';
  if (/[A-Za-z]/.test(sample)) return 'الإنجليزية';
  return langCode || 'غير معروف';
}

function cleanSongTitle(rawTitle, fallbackQuery) {
  return String(rawTitle || '').replace(/^\.اغنية\s*/i, '').trim() ||
    String(fallbackQuery || '').replace(/^\.اغنية\s*/i, '').trim() || 'غير معروف';
}

async function fetchSongDetails(query) {
  const cleanQuery = String(query || '').replace(/^\.اغنية\s*/i, '').trim();
  const stdout = await runCommand(
    'yt-dlp',
    ['ytsearch1:' + cleanQuery, '--flat-playlist', '--dump-json', '--no-warnings', '--no-playlist'],
    25000
  );
  const firstLine = stdout.trim().split('\n').find((l) => l.trim().startsWith('{'));
  if (!firstLine) throw new Error('no_result');
  const item = JSON.parse(firstLine);
  const videoId = item?.id ? String(item.id).trim() : null;
  const videoUrl = item?.webpage_url || item?.url || (videoId ? 'https://www.youtube.com/watch?v=' + videoId : null);
  if (!videoUrl) throw new Error('missing_url');
  return {
    videoUrl,
    title: cleanSongTitle(item?.title || cleanQuery, cleanQuery),
    singer: item?.uploader ? String(item.uploader).trim().replace(/\s*-\s*Topic$/i, '') : (item?.channel ? String(item.channel).trim() : 'غير معروف'),
    views: typeof item?.view_count === 'number' ? item.view_count.toLocaleString('en-US') : 'غير متاح',
    uploadDate: formatUploadDate(item?.upload_date),
    language: detectSongLanguage({ title: item?.title || cleanQuery, description: item?.description || '' }),
    thumbnail: videoId ? 'https://i.ytimg.com/vi/' + videoId + '/hqdefault.jpg' : null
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
  if (!songInfo?.videoUrl) throw new Error('missing_video_url');
  const stamp = Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  const commonArgs = [
    songInfo.videoUrl,
    '--extractor-args', 'youtube:player_client=android,ios,web',
    '--no-playlist', '--no-warnings', '--retries', '2', '--socket-timeout', '15'
  ];

  if (mode === '1') {
    const outMp3 = path.join(MEDIA_TEMP_DIR, stamp + '.mp3');
    try {
      await runCommand(
        'yt-dlp',
        [...commonArgs, '-f', 'bestaudio/best', '-x', '--audio-format', 'mp3', '--audio-quality', '128K', '-o', outMp3],
        55000
      );
    } catch (_) {
      const rawFile = path.join(MEDIA_TEMP_DIR, stamp + '_raw.mp4');
      await runCommand('yt-dlp', [...commonArgs, '-f', 'worst[ext=mp4]/best[height<=360]/best', '-o', rawFile], 50000);
      await runCommand('ffmpeg', ['-y', '-i', rawFile, '-vn', '-acodec', 'libmp3lame', '-ab', '128k', outMp3], 35000);
      try { fs.unlinkSync(rawFile); } catch (_) {}
    }
    if (!fs.existsSync(outMp3) || fs.statSync(outMp3).size < 1024) throw new Error('empty_audio');
    return { filePath: outMp3, type: 'audio', mimetype: 'audio/mpeg' };
  }

  const outMp4 = path.join(MEDIA_TEMP_DIR, stamp + '.mp4');
  await runCommand(
    'yt-dlp',
    [...commonArgs, '-f', 'best[height<=480][ext=mp4]/best[ext=mp4]/18/best', '--merge-output-format', 'mp4', '-o', outMp4],
    75000
  );
  if (!fs.existsSync(outMp4) || fs.statSync(outMp4).size < 1024) throw new Error('empty_video');
  return { filePath: outMp4, type: 'video', mimetype: 'video/mp4' };
}

async function fetchTopLunarImages(queryText, limit = 10) {
  const q = String(queryText || '').trim();
  if (!q) return [];
  const collected = [];
  const seen = new Set();
  const addUrl = (u) => {
    if (!u || typeof u !== 'string') return;
    const clean = u.trim().split('&amp;').join('&');
    if ((clean.startsWith('http://') || clean.startsWith('https://')) && !seen.has(clean)) {
      seen.add(clean);
      collected.push(clean);
    }
  };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const vqdRes = await fetch('https://duckduckgo.com/?q=' + encodeURIComponent(q) + '&iax=images&ia=images', {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0' }
    });
    const html = vqdRes.ok ? await vqdRes.text() : '';
    const vqdMatch = html.match(/vqd=["']?([^"'&]+)/i) || html.match(/vqd=([a-zA-Z0-9_-]+)/i);
    if (vqdMatch && vqdMatch[1]) {
      const imgRes = await fetch(
        'https://duckduckgo.com/i.js?l=wt-wt&o=json&q=' + encodeURIComponent(q) + '&vqd=' + encodeURIComponent(vqdMatch[1]) + '&f=,,,,,&p=1',
        { signal: controller.signal, headers: { 'User-Agent': 'Mozilla/5.0', 'Referer': 'https://duckduckgo.com/' } }
      );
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
  return collected.slice(0, limit);
}

async function handleLunarImagesCommand({ sock, chatId, msg, rawArgs, safeSend, reactWithEmoji }) {
  const isBasic = getStrictConfiguredMode(chatId) === 'basic';
  if (isBasic) await reactWithEmoji?.(sock, chatId, msg, '🖼');
  const query = String(rawArgs || '').trim();
  if (!query) {
    if (isBasic) await reactWithEmoji?.(sock, chatId, msg, '❌');
    await safeSend(sock, chatId, { text: '*🌙اكتب كلمة البحث بعد الأمر، مثال: .صور غوجو🌙*' }, msg);
    return true;
  }
  const urls = await fetchTopLunarImages(query, 10);
  if (!urls.length) {
    if (isBasic) await reactWithEmoji?.(sock, chatId, msg, '❌');
    await safeSend(sock, chatId, { text: '*🌙لم أتمكن من جلب صور لـ (' + query + ') حالياً، جرّب كلمة أخرى🌙*' }, msg);
    return true;
  }
  let sentCount = 0;
  await Promise.allSettled(urls.map(async (imgUrl) => {
    await safeSend(sock, chatId, { image: { url: imgUrl } }, msg);
    sentCount++;
  }));
  if (sentCount === 0) {
    if (isBasic) await reactWithEmoji?.(sock, chatId, msg, '❌');
    await safeSend(sock, chatId, { text: '*🌙تعذر إرسال الصور حالياً، أعد المحاولة🌙*' }, msg);
    return true;
  }
  if (isBasic) await reactWithEmoji?.(sock, chatId, msg, '✅');
  await safeSend(sock, chatId, { text: '*🌙LUNAR IMAGES🌙*' }, msg);
  return true;
}

async function transcribeAudioBufferToText(audioBuf, mimetype = 'audio/ogg') {
  if (!audioBuf || !Buffer.isBuffer(audioBuf) || audioBuf.length < 50) return null;
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (apiKey && apiKey.startsWith('AIza')) {
    try {
      const cleanMime = String(mimetype || 'audio/ogg').split(';')[0].trim() || 'audio/ogg';
      const res = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(apiKey),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              role: 'user',
              parts: [
                { text: 'فرّغ الكلام المنطوق في هذا المقطع الصوتي بدقة وأعد النص فقط.' },
                { inlineData: { mimeType: cleanMime, data: audioBuf.toString('base64') } }
              ]
            }]
          }),
          signal: AbortSignal.timeout(15000)
        }
      );
      if (res.ok) {
        const d = await res.json();
        const t = d?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
        if (t) return t;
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

module.exports = {
  getTstFolderCandidates,
  getStrictMoonBuffer,
  saveBotMoonImageBuffer,
  pickWeightedTstVideoBuffer,
  pickTstVideoByIndexOrDefault,
  fetchSongDetails,
  downloadImageBuffer,
  downloadSongMedia,
  fetchTopLunarImages,
  handleLunarImagesCommand,
  transcribeAudioBufferToText,
  synthesizeTextToSpeechBuffer
};
