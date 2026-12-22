
const pendingLuckyCards = new Map();
const luckyCardListeners = new WeakMap();

const CARD_PRICE = 250;
const CHOICE_TIMEOUT = 2 * 60 * 1000;
const CARD_NAME = 'بطاقة الحظ';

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
  const random = Math.pow(Math.random(), 2.2);
  return min + Math.floor(random * (max - min + 1));
}

function weightedRandom(items, weights) {
  const total = weights.reduce((sum, value) => sum + value, 0);
  let random = Math.random() * total;

  for (let i = 0; i < items.length; i++) {
    random -= weights[i];
    if (random < 0) return items[i];
  }

  return items[items.length - 1];
}

function getUserKey(chatId, senderJid) {
  return `${chatId}:${senderJid}`;
}

function getSenderCandidates(msg) {
  const key = msg?.key || {};

  return [
    key.participant,
    key.participantAlt,
    key.remoteJid
  ].filter(Boolean);
}

function getMentions(msg) {
  const content = unwrapMessage(msg);

  const context =
    content.extendedTextMessage?.contextInfo ||
    content.imageMessage?.contextInfo ||
    content.videoMessage?.contextInfo;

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
    return await sock.sendMessage(
      chatId,
      {
        text,
        ...(mentions.length ? { mentions } : {})
      },
      { quoted: msg }
    );
  } catch (error) {
    console.log('[LUCKY SEND ERROR]', error?.message || error);
    return null;
  }
}

// ================= BAG HELPERS =================

function ensureBag(profile) {
  if (!profile.bag || typeof profile.bag !== 'object') {
    profile.bag = {};
  }

  return profile.bag;
}

function getLuckyCardCount(profile) {
  const bag = ensureBag(profile);

  const bagCount = Math.max(
    0,
    Number(bag[CARD_NAME] || 0)
  );

  const oldCount = Math.max(
    0,
    Number(profile.luckyCards || 0)
  );

  const count = bag[CARD_NAME] !== undefined
    ? bagCount
    : oldCount;

  bag[CARD_NAME] = count;
  profile.luckyCards = count;

  return count;
}

function setLuckyCardCount(profile, count) {
  const bag = ensureBag(profile);
  const safeCount = Math.max(0, Number(count) || 0);

  profile.luckyCards = safeCount;

  if (safeCount > 0) {
    bag[CARD_NAME] = safeCount;
  } else {
    delete bag[CARD_NAME];
  }
}

// ================= REWARDS =================

function addReward(profile, type, amount) {
  if (type === 'money') {
    const current = getMoney(profile);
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

// ================= MESSAGE HELPERS =================

function unwrapMessage(message) {
  let current = message?.message || message;

  while (current) {
    if (current.ephemeralMessage?.message) {
      current = current.ephemeralMessage.message;
      continue;
    }

    if (current.viewOnceMessage?.message) {
      current = current.viewOnceMessage.message;
      continue;
    }

    if (current.viewOnceMessageV2?.message) {
      current = current.viewOnceMessageV2.message;
      continue;
    }

    if (current.documentWithCaptionMessage?.message) {
      current = current.documentWithCaptionMessage.message;
      continue;
    }

    break;
  }

  return current || {};
}

function getIncomingText(message) {
  const content = unwrapMessage(message);

  return String(
    content.conversation ||
    content.extendedTextMessage?.text ||
    content.imageMessage?.caption ||
    content.videoMessage?.caption ||
    content.documentMessage?.caption ||
    ''
  ).trim();
}

function getReplyId(message) {
  const content = unwrapMessage(message);

  return (
    content.extendedTextMessage?.contextInfo?.stanzaId ||
    content.imageMessage?.contextInfo?.stanzaId ||
    content.videoMessage?.contextInfo?.stanzaId ||
    content.documentMessage?.contextInfo?.stanzaId ||
    null
  );
}

// ================= REWARD PROCESS =================

async function finishLuckyChoice({
  sock,
  msg,
  chatId,
  senderJid,
  command,
  getUserProfile,
  savePersistentData
}) {
  const userKey = getUserKey(chatId, senderJid);
  const session = pendingLuckyCards.get(userKey);

  if (!session) return false;

  if (Date.now() - session.createdAt >= CHOICE_TIMEOUT) {
    pendingLuckyCards.delete(userKey);

    await sendText(
      sock,
      chatId,
      msg,
      '*🌙🍀انتهى وقت اختيار بطاقة الحظ🍀🌙*'
    );

    return true;
  }

  const repliedMessageId = getReplyId(msg);

  if (
    !repliedMessageId ||
    repliedMessageId !== session.promptMessageId
  ) {
    return false;
  }

  const profile = getUserProfile(senderJid);

  if (!profile) {
    pendingLuckyCards.delete(userKey);
    return true;
  }

  const cardCount = getLuckyCardCount(profile);

  if (cardCount < 1) {
    pendingLuckyCards.delete(userKey);

    await sendText(
      sock,
      chatId,
      msg,
      '*🌙🍀لا توجد بطاقة متاحة🍀🌙*'
    );

    return true;
  }

  pendingLuckyCards.delete(userKey);
  setLuckyCardCount(profile, cardCount - 1);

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

// ================= AUTO MESSAGE LISTENER =================

function installLuckyCardListener(sock, getUserProfile, savePersistentData) {
  if (!sock?.ev || typeof sock.ev.on !== 'function') {
    console.log('[LUCKY ERROR] Socket event listener unavailable');
    return;
  }

  const current = {
    getUserProfile,
    savePersistentData
  };

  if (luckyCardListeners.has(sock)) {
    luckyCardListeners.set(sock, current);
    return;
  }

  luckyCardListeners.set(sock, current);

  sock.ev.on('messages.upsert', async ({ messages }) => {
    if (!Array.isArray(messages)) return;

    const handlers = luckyCardListeners.get(sock);
    if (!handlers) return;

    for (const incomingMsg of messages) {
      try {
        if (!incomingMsg?.key || incomingMsg.key.fromMe) continue;

        const chatId = incomingMsg.key.remoteJid;
        if (!chatId) continue;

        const command = getIncomingText(incomingMsg);

        if (!['1', '2', '3'].includes(command)) continue;

        const repliedMessageId = getReplyId(incomingMsg);
        if (!repliedMessageId) continue;

        const candidates = getSenderCandidates(incomingMsg);

        let matchedSession = null;

        for (const session of pendingLuckyCards.values()) {
          if (session.chatId !== chatId) continue;
          if (session.promptMessageId !== repliedMessageId) continue;
          if (!candidates.includes(session.senderJid)) continue;

          matchedSession = session;
          break;
        }

        if (!matchedSession) {
          console.log('[LUCKY] No matching session:', {
            chatId,
            command,
            repliedMessageId,
            candidates
          });
          continue;
        }

        const senderJid = matchedSession.senderJid;

        const handled = await finishLuckyChoice({
          sock,
          msg: incomingMsg,
          chatId,
          senderJid,
          command,
          getUserProfile: handlers.getUserProfile,
          savePersistentData: handlers.savePersistentData
        });

        if (handled) {
          console.log('[LUCKY] Choice processed:', command);
        }

      } catch (error) {
        console.log('[LUCKY LISTENER ERROR]', error?.stack || error);
      }
    }
  });

  console.log('[LUCKY] Number listener installed successfully');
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

  installLuckyCardListener(
    sock,
    getUserProfile,
    savePersistentData
  );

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

    const currentCards = getLuckyCardCount(profile);
    setLuckyCardCount(profile, currentCards + 1);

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

    const cardCount = getLuckyCardCount(profile);

    if (cardCount < 1) {
      await sendText(
        sock,
        chatId,
        msg,
        '*🌙🍀ليس لديك بطاقة حظ🍀🌙*'
      );

      return true;
    }

    const oldSession = pendingLuckyCards.get(userKey);

    if (
      oldSession &&
      Date.now() - oldSession.createdAt < CHOICE_TIMEOUT
    ) {
      await sendText(
        sock,
        chatId,
        msg,
        '*🌙🍀لديك بطاقة مفتوحة بالفعل، اختر رقمك🍀🌙*'
      );

      return true;
    }

    pendingLuckyCards.delete(userKey);

    await react(sock, chatId, msg);

    const promptMsg = await sendText(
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

    if (!promptMsg?.key?.id) {
      console.log('[LUCKY ERROR] Prompt message ID missing');
      return true;
    }

    pendingLuckyCards.set(userKey, {
      createdAt: Date.now(),
      promptMessageId: promptMsg.key.id,
      senderJid,
      chatId
    });

    console.log('[LUCKY] Session created:', {
      chatId,
      senderJid,
      promptMessageId: promptMsg.key.id
    });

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
