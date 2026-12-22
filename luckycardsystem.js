
const pendingLuckyCards = new Map();

const CARD_PRICE = 250;
const CHOICE_TIMEOUT = 2 * 60 * 1000;

// ================= RARITIES =================

const RARITIES = [
  { name: 'مائية🌊', min: 1, max: 250, weight: 30 },
  { name: 'ثلجية❄', min: 251, max: 400, weight: 20 },
  { name: 'اعصارية🌪', min: 401, max: 750, weight: 15 },
  { name: 'سحابية☁', min: 751, max: 1000, weight: 10 },
  { name: 'رعضية⚡', min: 1001, max: 2200, weight: 8 },
  { name: 'رينبو🌈', min: 2201, max: 2750, weight: 6 },
  { name: 'نجمية🌟', min: 2751, max: 3200, weight: 4 },
  { name: 'نيزكية☄️', min: 3201, max: 3750, weight: 3 },
  { name: 'شمسية☀', min: 3751, max: 4200, weight: 2 },
  { name: 'قمرية🌑', min: 4201, max: 4500, weight: 1 },
  { name: 'هلالية🌙', min: 4501, max: 5000, weight: 1 }
];

// عند رفع الحظ تزيد فرصة الندرات العالية
const BOOSTED_WEIGHTS = [
  20, 17, 14, 12, 10, 8, 6, 5, 3, 2, 3
];

const WIN_STREAK_RANGES = [
  [1, 3],
  [4, 6],
  [7, 9],
  [10, 14],
  [15, 20],
  [21, 25],
  [26, 30],
  [31, 45],
  [46, 75],
  [76, 82],
  [83, 100]
];

const REWARDS = [
  { key: 'money', label: 'فلوس💵' },
  { key: 'wins', label: 'انتصارات🏆' },
  { key: 'streak', label: 'ستريك🔥' }
];

// ================= HELPERS =================

function randomInt(min, max) {
  // القيم الكبيرة أقل ظهوراً
  const random = Math.pow(Math.random(), 2.2);
  return min + Math.floor(random * (max - min + 1));
}

function weightedRandom(items, weights) {
  const total = weights.reduce((sum, value) => sum + value, 0);
  let random = Math.random() * total;

  for (let i = 0; i < items.length; i++) {
    random -= weights[i];

    if (random < 0) {
      return items[i];
    }
  }

  return items[items.length - 1];
}

function getUserKey(chatId, senderJid) {
  return `${chatId}:${senderJid}`;
}

function getMentions(msg) {
  const context =
    msg?.message?.extendedTextMessage?.contextInfo ||
    msg?.message?.imageMessage?.contextInfo ||
    msg?.message?.videoMessage?.contextInfo;

  return Array.isArray(context?.mentionedJid)
    ? context.mentionedJid
    : [];
}

function getMoney(profile) {
  const value = String(profile.money ?? '0').trim();

  if (value === '∞' || value.toLowerCase() === 'infinity') {
    return null;
  }

  try {
    return BigInt(value);
  } catch (_) {
    return 0n;
  }
}

async function saveData(savePersistentData) {
  if (typeof savePersistentData === 'function') {
    await savePersistentData();
  }
}

async function react(sock, chatId, msg) {
  try {
    await sock.sendMessage(chatId, {
      react: {
        text: '🍀',
        key: msg.key
      }
    });
  } catch (error) {
    console.log('[LUCKY REACTION ERROR]', error?.message || error);
  }
}

async function sendText(sock, chatId, msg, text, mentions = []) {
  try {
    await sock.sendMessage(
      chatId,
      {
        text,
        ...(mentions.length ? { mentions } : {})
      },
      { quoted: msg }
    );
  } catch (error) {
    console.log('[LUCKY SEND ERROR]', error?.message || error);
  }
}

function addReward(profile, type, amount) {
  if (type === 'money') {
    const current = getMoney(profile);

    // المال غير المحدود لا يحتاج إلى زيادة
    if (current === null) return;

    profile.money = (current + BigInt(amount)).toString();
    return;
  }

  if (type === 'wins') {
    profile.wins = Number(profile.wins || 0) + amount;
    return;
  }

  if (type === 'streak') {
    profile.streak = Number(profile.streak || 0) + amount;
  }
}

function getRarity(profile) {
  const weights = profile.luckyCardLuck
    ? BOOSTED_WEIGHTS
    : RARITIES.map(item => item.weight);

  return weightedRandom(RARITIES, weights);
}

// ================= MAIN SYSTEM =================

async function handleLuckyCard({
  sock,
  msg,
  text,
  senderJid,
  getUserProfile,
  savePersistentData,
  isFounder
}) {
  if (!sock || !msg?.key || !senderJid) return false;

  const chatId = msg.key.remoteJid;
  const command = String(text || '').trim();

  if (!chatId || typeof getUserProfile !== 'function') {
    return false;
  }

  const userKey = getUserKey(chatId, senderJid);

  // ================= BUY CARD =================

  if (command === '.شراء بطاقة الحظ') {
    const profile = getUserProfile(senderJid);

    if (!profile) return true;

    const money = getMoney(profile);

    if (money !== null && money < BigInt(CARD_PRICE)) {
      await sendText(
        sock,
        chatId,
        msg,
        '*🌙🍀رصيدك لا يكفي لشراء بطاقة الحظ🍀🌙*'
      );

      return true;
    }

    if (money !== null) {
      profile.money = (money - BigInt(CARD_PRICE)).toString();
    }

    profile.luckyCards =
      Math.max(0, Number(profile.luckyCards || 0)) + 1;

    await saveData(savePersistentData);

    await react(sock, chatId, msg);

    await sendText(
      sock,
      chatId,
      msg,
      '*🌙🍀تم شراء بطاقة الحظ🍀🌙*'
    );

    return true;
  }

  // ================= USE CARD =================

  if (command === '.استعمال بطاقة الحظ') {
    const profile = getUserProfile(senderJid);

    if (!profile) return true;

    if (Number(profile.luckyCards || 0) < 1) {
      await sendText(
        sock,
        chatId,
        msg,
        '*🌙🍀ليس لديك بطاقة حظ🍀🌙*'
      );

      return true;
    }

    const oldSession = pendingLuckyCards.get(userKey);

    if (oldSession && Date.now() - oldSession.createdAt < CHOICE_TIMEOUT) {
      await sendText(
        sock,
        chatId,
        msg,
        '*🌙🍀لديك بطاقة مفتوحة بالفعل، اختر رقمك🍀🌙*'
      );

      return true;
    }

    pendingLuckyCards.set(userKey, {
      createdAt: Date.now()
    });

    await react(sock, chatId, msg);

    await sendText(
      sock,
      chatId,
      msg,
      `*🌙🍀𝐿𝑈𝐶𝐾𝑌 𝐶𝐴𝑅𝐷🍀🌙*
*🌙🍀اختر رقم🍀🌙*
*🌙🍀1🍀🌙*
*🌙🍀2🍀🌙*
*🌙🍀3🍀🌙*
*🌙🍀𝐿𝑈𝐶𝐾𝑌 𝐶𝐴𝑅𝐷🍀🌙*`
    );

    return true;
  }

  // ================= CHOOSE NUMBER =================

  const session = pendingLuckyCards.get(userKey);

  if (session && Date.now() - session.createdAt >= CHOICE_TIMEOUT) {
    pendingLuckyCards.delete(userKey);
  }

  if (
    pendingLuckyCards.has(userKey) &&
    ['1', '2', '3'].includes(command)
  ) {
    const profile = getUserProfile(senderJid);

    if (!profile || Number(profile.luckyCards || 0) < 1) {
      pendingLuckyCards.delete(userKey);

      await sendText(
        sock,
        chatId,
        msg,
        '*🌙🍀لا توجد بطاقة متاحة🍀🌙*'
      );

      return true;
    }

    // استهلاك البطاقة بعد اختيار الرقم
    pendingLuckyCards.delete(userKey);

    profile.luckyCards = Math.max(
      0,
      Number(profile.luckyCards || 0) - 1
    );

    const reward = weightedRandom(REWARDS, [1, 1, 1]);
    const rarity = getRarity(profile);
    const rarityIndex = RARITIES.indexOf(rarity);

    const [min, max] = reward.key === 'money'
      ? [rarity.min, rarity.max]
      : WIN_STREAK_RANGES[rarityIndex];

    const amount = randomInt(min, max);

    addReward(profile, reward.key, amount);

    await saveData(savePersistentData);

    const result = `*🌙🍀LUCKY CARD🍀🌙*
*🌙🍀الجائزة: ${reward.label}🍀🌙*
*🌙🍀الندرة: ${rarity.name}🍀🌙*
*🌙🍀العدد: ${amount}🍀🌙*
*🌙🍀الرقم المختار: ${command}🍀🌙*
*🌙🍀سعر البطاقة: 250LC🍀🌙*
*🌙🍀نتمنى لك حظاً موفقاً🍀🌙*
*🌙🍀𝐿𝑈𝐶𝐾𝑌 𝐶𝐴𝑅𝐷🍀🌙*`;

    await react(sock, chatId, msg);
    await sendText(sock, chatId, msg, result);

    return true;
  }

  // ================= RAISE LUCK =================

  if (command === '.حظ') {
    const founder = typeof isFounder === 'function'
      ? await isFounder(sock, chatId, msg, senderJid)
      : false;

    if (!founder) {
      await sendText(
        sock,
        chatId,
        msg,
        '*⚠️هذا الامر للمؤسس فقط⚠️*'
      );

      return true;
    }

    const mentions = getMentions(msg);
    const targetJid = mentions[0] || senderJid;

    const profile = getUserProfile(targetJid);

    if (!profile) return true;

    profile.luckyCardLuck = true;

    await saveData(savePersistentData);
    await react(sock, chatId, msg);

    const number = targetJid.split('@')[0];

    await sendText(
      sock,
      chatId,
      msg,
      `*🌙🍀حظ @${number} اصبح مرتفع🍀🌙*`,
      [targetJid]
    );

    return true;
  }

  // ================= LOWER LUCK =================

  if (command === '.تنزيل حظ') {
    const founder = typeof isFounder === 'function'
      ? await isFounder(sock, chatId, msg, senderJid)
      : false;

    if (!founder) {
      await sendText(
        sock,
        chatId,
        msg,
        '*⚠️هذا الامر للمؤسس فقط⚠️*'
      );

      return true;
    }

    const mentions = getMentions(msg);
    const targetJid = mentions[0] || senderJid;

    const profile = getUserProfile(targetJid);

    if (!profile) return true;

    profile.luckyCardLuck = false;

    await saveData(savePersistentData);
    await react(sock, chatId, msg);

    const number = targetJid.split('@')[0];

    await sendText(
      sock,
      chatId,
      msg,
      `*🌙🍀تم تنزيل حظ @${number}🍀🌙*`,
      [targetJid]
    );

    return true;
  }

  return false;
}

module.exports = {
  handleLuckyCard
};
