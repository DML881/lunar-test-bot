
const pendingLuckyCards = new Map();

const CARD_PRICE = 250;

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

const BOOSTED_WEIGHTS = [
  20, 17, 14, 12, 10, 8, 6, 5, 3, 2, 3
];

const REWARD_TYPES = [
  { key: 'money', label: 'فلوس💵', max: 5000 },
  { key: 'wins', label: 'انتصارات🏆', max: 100 },
  { key: 'streak', label: 'ستريك🔥', max: 100 }
];

function randomInt(min, max) {
  // الأرقام الأكبر تكون أقل احتمالاً داخل نفس الندرة
  const random = Math.pow(Math.random(), 2.2);
  return min + Math.floor(random * (max - min + 1));
}

function pickWeighted(items, weights) {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let roll = Math.random() * total;

  for (let i = 0; i < items.length; i++) {
    roll -= weights[i];
    if (roll < 0) return items[i];
  }

  return items[items.length - 1];
}

function getChatUserKey(chatId, senderJid) {
  return `${chatId}:${senderJid}`;
}

async function reactLucky(sock, chatId, msg) {
  try {
    await sock.sendMessage(chatId, {
      react: {
        text: '🍀',
        key: msg.key
      }
    });
  } catch (_) {}
}

async function sendLucky(sock, chatId, text, msg, mentions = []) {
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
    console.log('[LUCKY CARD SEND ERROR]', error?.message || error);
  }
}

function getRewardField(profile, key) {
  if (key === 'money') return profile.money;
  if (key === 'wins') return profile.wins;
  if (key === 'streak') return profile.streak;
  return 0;
}

function addReward(profile, key, amount, toBigIntSafe) {
  if (key === 'money') {
    const current = String(profile.money ?? '0');

    if (current === '∞' || String(profile.infiniteMoney) === '∞') {
      return;
    }

    profile.money = (
      toBigIntSafe(current) + BigInt(amount)
    ).toString();

    return;
  }

  if (key === 'wins') {
    if (String(profile.infiniteWins) === '∞') return;

    profile.wins = Number(profile.wins || 0) + amount;
    return;
  }

  if (key === 'streak') {
    if (String(profile.infiniteStreak) === '∞') return;

    profile.streak = Number(profile.streak || 0) + amount;
  }
}

function getLuckWeights(profile) {
  return profile.luckyCardLuck
    ? BOOSTED_WEIGHTS
    : RARITIES.map(item => item.weight);
}

async function handleLuckyCard({
  sock,
  msg,
  text,
  senderJid,
  getUserProfile,
  toBigIntSafe,
  savePersistentData,
  isPrimaryAdmin,
  getMentionedJids
}) {
  if (!msg?.key || !senderJid) return false;

  const chatId = msg.key.remoteJid;
  const command = String(text || '').trim();

  if (!chatId) return false;

  const userKey = getChatUserKey(chatId, senderJid);

  // ================= شراء بطاقة الحظ =================

  if (command === '.شراء بطاقة الحظ') {
    const profile = getUserProfile(senderJid);

    const money = String(profile.money ?? '0');
    const hasInfiniteMoney =
      money === '∞' || String(profile.infiniteMoney) === '∞';

    if (!hasInfiniteMoney && toBigIntSafe(money) < BigInt(CARD_PRICE)) {
      await sendLucky(
        sock,
        chatId,
        '*🌙🍀رصيدك لا يكفي لشراء بطاقة الحظ🍀🌙*',
        msg
      );
      return true;
    }

    if (!hasInfiniteMoney) {
      profile.money = (
        toBigIntSafe(money) - BigInt(CARD_PRICE)
      ).toString();
    }

    profile.luckyCards = Math.max(
      0,
      Number(profile.luckyCards || 0)
    ) + 1;

    await savePersistentData();

    await reactLucky(sock, chatId, msg);

    await sendLucky(
      sock,
      chatId,
      '*🌙🍀تم شراء بطاقة الحظ🍀🌙*',
      msg
    );

    return true;
  }

  // ================= استعمال بطاقة الحظ =================

  if (command === '.استعمال بطاقة الحظ') {
    const profile = getUserProfile(senderJid);

    if (Number(profile.luckyCards || 0) < 1) {
      await sendLucky(
        sock,
        chatId,
        '*🌙🍀ليس لديك بطاقة حظ🍀🌙*',
        msg
      );
      return true;
    }

    if (pendingLuckyCards.has(userKey)) {
      await sendLucky(
        sock,
        chatId,
        '*🌙🍀اختر رقمك أولاً من البطاقة الحالية🍀🌙*',
        msg
      );
      return true;
    }

    pendingLuckyCards.set(userKey, {
      createdAt: Date.now()
    });

    await reactLucky(sock, chatId, msg);

    await sendLucky(
      sock,
      chatId,
      `*🌙🍀𝐿𝑈𝐶𝐾𝑌 𝐶𝐴𝑅𝐷🍀🌙*
*🌙🍀اختر رقم🍀🌙*
*🌙🍀1🍀🌙*
*🌙🍀2🍀🌙*
*🌙🍀3🍀🌙*
*🌙🍀𝐿𝑈𝐶𝐾𝑌 𝐶𝐴𝑅𝐷🍀🌙*`,
      msg
    );

    return true;
  }

  // ================= اختيار الرقم =================

  if (
    pendingLuckyCards.has(userKey) &&
    ['1', '2', '3'].includes(command)
  ) {
    const profile = getUserProfile(senderJid);

    if (Number(profile.luckyCards || 0) < 1) {
      pendingLuckyCards.delete(userKey);

      await sendLucky(
        sock,
        chatId,
        '*🌙🍀لم تعد تملك بطاقة حظ🍀🌙*',
        msg
      );

      return true;
    }

    pendingLuckyCards.delete(userKey);

    profile.luckyCards = Math.max(
      0,
      Number(profile.luckyCards || 0) - 1
    );

    const reward = pickWeighted(
      REWARD_TYPES,
      [1, 1, 1]
    );

    const rarityWeights = getLuckWeights(profile);

    const rarity = pickWeighted(
      RARITIES,
      rarityWeights
    );

    const amount = randomInt(
      rarity.min,
      rarity.max
    );

    addReward(
      profile,
      reward.key,
      amount,
      toBigIntSafe
    );

    await savePersistentData();

    const resultText = `*🌙🍀LUCKY CARD🍀🌙*
*🌙🍀الجائزة: ${reward.label}🍀🌙*
*🌙🍀الندرة: ${rarity.name}🍀🌙*
*🌙🍀العدد: ${amount}🍀🌙*
*🌙🍀الرقم المختار: ${command}🍀🌙*
*🌙🍀سعر البطاقة: 250LC🍀🌙*
*🌙🍀نتمنى لك حظاً موفقاً🍀🌙*
*🌙🍀𝐿𝑈𝐶𝐾𝑌 𝐶𝐴𝑅𝐷🍀🌙*`;

    await reactLucky(sock, chatId, msg);

    await sendLucky(
      sock,
      chatId,
      resultText,
      msg
    );

    return true;
  }

  // ================= رفع الحظ =================

  if (command === '.حظ') {
    const founder = await isPrimaryAdmin(msg, sock);

    if (!founder) {
      await sendLucky(
        sock,
        chatId,
        '*⚠️هذا الامر للمؤسس فقط⚠️*',
        msg
      );
      return true;
    }

    const mentioned = getMentionedJids(msg);
    const targetJid = mentioned[0] || senderJid;

    const targetProfile = getUserProfile(targetJid);
    targetProfile.luckyCardLuck = true;

    await savePersistentData();

    await reactLucky(sock, chatId, msg);

    const targetNumber = targetJid.split('@')[0];

    await sendLucky(
      sock,
      chatId,
      `*🌙🍀حظ @${targetNumber} اصبح مرتفع🍀🌙*`,
      msg,
      [targetJid]
    );

    return true;
  }

  // ================= تنزيل الحظ =================

  if (command === '.تنزيل حظ') {
    const founder = await isPrimaryAdmin(msg, sock);

    if (!founder) {
      await sendLucky(
        sock,
        chatId,
        '*⚠️هذا الامر للمؤسس فقط⚠️*',
        msg
      );
      return true;
    }

    const mentioned = getMentionedJids(msg);
    const targetJid = mentioned[0] || senderJid;

    const targetProfile = getUserProfile(targetJid);
    targetProfile.luckyCardLuck = false;

    await savePersistentData();

    await reactLucky(sock, chatId, msg);

    const targetNumber = targetJid.split('@')[0];

    await sendLucky(
      sock,
      chatId,
      `*🌙🍀تم تنزيل حظ @${targetNumber}🍀🌙*`,
      msg,
      [targetJid]
    );

    return true;
  }

  return false;
}

module.exports = {
  handleLuckyCard
};
