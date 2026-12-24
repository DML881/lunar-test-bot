const fs = require('fs');
const path = require('path');
const https = require('https');

const BASE_DIR = __dirname;

function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return 'غير معروف';
  if (bytes < 1024) return `${bytes} B`;

  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes / 1024;
  let i = 0;

  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i++;
  }

  return `${value.toFixed(2)} ${units[i]}`;
}

function walkDirectory(dir, callback) {
  let entries;

  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (_) {
    return;
  }

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isSymbolicLink()) continue;

    if (entry.isDirectory()) {
      walkDirectory(fullPath, callback);
    } else if (entry.isFile()) {
      try {
        callback(fullPath, fs.statSync(fullPath).size);
      } catch (_) {}
    }
  }
}

function getStorageReport() {
  const projectFiles = [];
  const libraries = [];

  let projectTotal = 0;
  let librariesTotal = 0;

  const ignored = new Set([
    '.git',
    'node_modules',
    '.npm',
    '.cache'
  ]);

  let entries = [];

  try {
    entries = fs.readdirSync(BASE_DIR, { withFileTypes: true });
  } catch (_) {}

  for (const entry of entries) {
    if (ignored.has(entry.name) || entry.isSymbolicLink()) continue;

    const fullPath = path.join(BASE_DIR, entry.name);

    if (entry.isFile()) {
      try {
        const size = fs.statSync(fullPath).size;
        projectFiles.push({ name: entry.name, size });
        projectTotal += size;
      } catch (_) {}
    } else if (entry.isDirectory()) {
      walkDirectory(fullPath, (file, size) => {
        projectFiles.push({
          name: path.relative(BASE_DIR, file),
          size
        });
        projectTotal += size;
      });
    }
  }

  const modulesPath = path.join(BASE_DIR, 'node_modules');

  if (fs.existsSync(modulesPath)) {
    let packages = [];

    try {
      packages = fs.readdirSync(modulesPath, {
        withFileTypes: true
      });
    } catch (_) {}

    for (const pkg of packages) {
      if (!pkg.isDirectory()) continue;

      let size = 0;

      walkDirectory(
        path.join(modulesPath, pkg.name),
        (_, bytes) => {
          size += bytes;
        }
      );

      libraries.push({
        name: pkg.name,
        size
      });

      librariesTotal += size;
    }
  }

  return {
    projectFiles,
    libraries,
    projectTotal,
    librariesTotal,
    total: projectTotal + librariesTotal
  };
}

function measureInternetLatency() {
  return new Promise(resolve => {
    const started = Date.now();
    let finished = false;

    const finish = value => {
      if (finished) return;
      finished = true;
      resolve(value);
    };

    const req = https.request({
      hostname: 'www.google.com',
      path: '/',
      method: 'HEAD',
      timeout: 5000
    }, res => {
      res.resume();
      finish(Date.now() - started);
    });

    req.on('timeout', () => {
      req.destroy();
      finish(null);
    });

    req.on('error', () => finish(null));
    req.end();
  });
}

function getMoonImage() {
  const candidates = [
    path.join(BASE_DIR, 'moon.jpg'),
    path.join(BASE_DIR, 'media', 'moon.jpg')
  ];

  for (const file of candidates) {
    try {
      if (!fs.existsSync(file)) continue;

      const stat = fs.statSync(file);

      if (!stat.isFile() || stat.size < 100) continue;

      return fs.readFileSync(file);
    } catch (_) {}
  }

  return null;
}

async function handleSystemInfo({
  sock,
  chatId,
  msg,
  text,
  isStrictAdmin,
  safeSend,
  reactWithEmoji
}) {
  if (!['.مساحة', '.بنج', '.تفاصيل'].includes(text)) {
    return false;
  }

  if (!isStrictAdmin) {
    await safeSend(sock, chatId, {
      text: '*🌙 هذا الأمر للأدمن فقط 🌙*'
    }, msg);

    return true;
  }

  
if (text.trim() === '.مساحة') {
  await reactWithEmoji(sock, chatId, msg, '💾');

  try {
    const report = getStorageReport();

    const fileLines = (report.projectFiles || []).map(
      f => `🌙${f.name}: ${formatBytes(f.size)}🌙`
    );

    const libraryLines = (report.libraries || []).map(
      f => `🌙${f.name}: ${formatBytes(f.size)}🌙`
    );

    const output = [
      '*🌙𝐿𝑢𝑛𝑎𝑟 𝐵𝑜𝑡 𝑆𝑡𝑜𝑟𝑎𝑔𝑒🌙*',
      '*🌙🗃مساحة الملفات🗃🌙*',
      ...(fileLines.length ? fileLines : ['🌙لا توجد ملفات🌙']),
      `*🌙المجموع: ${formatBytes(report.projectTotal || 0)}🌙*`,
      '*🌙📋المكتبات📋🌙*',
      ...(libraryLines.length ? libraryLines : ['🌙لا توجد مكتبات🌙']),
      `*🌙المجموع: ${formatBytes(report.librariesTotal || 0)}🌙*`,
      '*🌙🤖مساحة البوت🤖🌙*',
      `*🌙المجموع: ${formatBytes(report.total || 0)}🌙*`,
      '*🌙𝐿𝑢𝑛𝑎𝑟 𝐵𝑜𝑡 𝑆𝑡𝑜𝑟𝑎𝑔𝑒🌙*'
    ];

    const message = output.join('\n');

    await safeSend(sock, chatId, {
      text: message
    }, msg);

    return true;

  } catch (error) {
    console.error('[SPACE COMMAND ERROR]', error);

    await safeSend(sock, chatId, {
      text: '*🌙حدث خطأ أثناء حساب مساحة البوت🌙*'
    }, msg);

    return true;
  }
}

  if (text === '.بنج') {
    await reactWithEmoji(sock, chatId, msg, '🛜');

    const started = Date.now();
    const internet = await measureInternetLatency();
    const botTime = Date.now() - started;

    await safeSend(sock, chatId, {
      text: [
        '*🌙𝐿𝑢𝑛𝑎𝑟 𝑃𝑖𝑛𝑔🌙*',
        `*🌙سرعة النت: ${internet === null ? 'غير متاح' : internet + 'ms'}🌙*`,
        `*🌙سرعة البوت: ${botTime}ms🌙*`,
        `*🌙البنج: ${botTime}ms🌙*`,
        '*🌙𝐿𝑢𝑛𝑎𝑟 𝑃𝑖𝑛𝑔🌙*'
      ].join('\n')
    }, msg);

    return true;
  }

  if (text === '.تفاصيل') {
    await reactWithEmoji(sock, chatId, msg, '📋');

    const image = getMoonImage();

    const details = [
      '*🌙𝐿𝑢𝑛𝑎𝑟 𝐵𝑜𝑡 𝐷𝑒𝑡𝑎𝑖𝑙𝑠🌙*',
      '*🌙اسم البوت: Lunar🌙*',
      '*🌙صانع البوت: DML🌙*',
      '*🌙تاريخ اخر تحديث:🌙*',
      '*🌙2026/12/24🌙*',
      '*🌙اخر تحديث: ثلاث اوامر جديدة🌙*',
      '*🌙المشغل: 𝑇𝑒𝑟𝑚𝑢𝑥🌙*',
      '*🌙الموقع: 𝐺𝑖𝑡ℎ𝑢𝑏🌙*',
      '*🌙صانع البوت:🌙*',
      '*🌙201002707721🌙*',
      '*🌙المؤسس:🌙*',
      '*🌙201002707721🌙*',
      '*🌙الادمن:🌙*',
      '*🌙201002707721🌙*',
      '*🌙201063533764🌙*',
      '*🌙201126599973🌙*',
      '*🌙212653038845🌙*',
      '*🌙للاوامر اكتب:🌙*',
      '*🌙.اوامر🌙*',
      '*🌙متصل/𝐶𝑂𝑁𝑁𝐸𝐶𝑇𝐸𝐷🌙*',
      '*🌙𝐿𝑢𝑛𝑎𝑟 𝐵𝑜𝑡 𝐷𝑒𝑡𝑎𝑖𝑙𝑠🌙*'
    ].join('\n');

    if (image) {
      await safeSend(sock, chatId, {
        image,
        caption: details
      }, msg);
    } else {
      await safeSend(sock, chatId, {
        text: details
      }, msg);
    }

    return true;
  }

  return false;
}

module.exports = {
  handleSystemInfo,
  getStorageReport,
  formatBytes
};
