const fs = require('fs');
const path = require('path');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { FOUNDER_ID, AVATARS_DIR } = require('./config');
const {
  isInfinitySymbol,
  toBigIntSafe,
  normalizeId,
  getUserKey,
  isUserInfiniteMoney,
  getUserProfile,
  savePersistentData
} = require('./store');
const { isFounderSender, unwrapMessage, getQuotedStanzaId, getMentionedJids } = require('./auth');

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
const pendingShopActions = new Map();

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
  if (next <= 0) delete profile.bag[itemName];
  else profile.bag[itemName] = next;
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

async function handlePendingShopReply({ sock, chatId, msg, senderJid, text, safeSend }) {
  const actionKey = getShopActionKey(chatId, senderJid);
  const pending = pendingShopActions.get(actionKey);
  if (!pending) return false;
  const quotedId = getQuotedStanzaId(msg);
  const mentioned = getMentionedJids(msg);
  const unwrapped = unwrapMessage(msg?.message);
  const hasImage = Boolean(unwrapped?.imageMessage);

  if (pending.type === 'sticker_request' && quotedId === pending.botMsgId && text) {
    pendingShopActions.delete(actionKey);
    await safeSend(sock, chatId, {
      text: `*🌙تفاصيل طلب الملصقات🌙*\n*🌙الطلب: ${text}🌙*\n*🌙@${FOUNDER_ID}🌙*`,
      mentions: [`${FOUNDER_ID}@s.whatsapp.net`, senderJid]
    }, msg);
    return true;
  }

  if (pending.type === 'change_nickname') {
    const profile = getUserProfile(senderJid);
    if (!pending.nicknameSaved && text && !text.startsWith('.')) {
      profile.title = text;
      savePersistentData();
      pending.nicknameSaved = true;
      await safeSend(sock, chatId, { text: `*🌙تم حفظ اللقب ${text}🌙*` }, msg);
      if (pending.avatarSaved) pendingShopActions.delete(actionKey);
      return true;
    }
    if (!pending.avatarSaved && hasImage) {
      const stream = await downloadContentFromMessage(unwrapped.imageMessage, 'image');
      const chunks = [];
      for await (const c of stream) chunks.push(c);
      const filePath = path.join(AVATARS_DIR, `${normalizeId(senderJid) || 'user'}.jpg`);
      fs.writeFileSync(filePath, Buffer.concat(chunks));
      profile.avatarPath = filePath;
      savePersistentData();
      pending.avatarSaved = true;
      await safeSend(sock, chatId, { text: '*🌙تم حفظ الصورة🌙*' }, msg);
      if (pending.nicknameSaved) pendingShopActions.delete(actionKey);
      return true;
    }
  }

  if (pending.type === 'warning_decree' && quotedId === pending.botMsgId && mentioned.length > 0) {
    const targetJid = mentioned[0];
    pendingShopActions.delete(actionKey);
    const targetProfile = getUserProfile(targetJid);
    if (targetProfile.shield) {
      targetProfile.shield = false;
      savePersistentData();
      await safeSend(sock, chatId, { text: '*🌙تم حمايتك من الانذار🌙*', mentions: [targetJid] }, msg);
      return true;
    }
    targetProfile.warnings.push(Date.now());
    savePersistentData();
    await safeSend(sock, chatId, { text: `*🌙تم اعطاء انذار ل @${normalizeId(targetJid)}🌙*`, mentions: [targetJid] }, msg);
    return true;
  }

  return false;
}

async function handleLuckyCardCommand({ sock, chatId, msg, senderJid, text, safeSend, reactWithEmoji }) {
  if (text === '.حظ' || text.startsWith('.حظ ')) {
    if (!isFounderSender(sock, msg)) return false;
    const mentioned = getMentionedJids(msg);
    const targetJid = mentioned[0] || senderJid;
    const targetProfile = getUserProfile(targetJid);
    targetProfile.luckyBoostUntil = Date.now() + 24 * 60 * 60 * 1000;
    savePersistentData();
    await reactWithEmoji?.(sock, chatId, msg, '🍀');
    await safeSend(sock, chatId, { text: `*🌙🍀تم ارفاع حظ @${normalizeId(targetJid)}🍀🌙*`, mentions: [targetJid] }, msg);
    return true;
  }
  return false;
}

async function handleLuckyNumberChoice({ sock, chatId, msg, senderJid, text, safeSend, reactWithEmoji }) {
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
    if (!isUserInfiniteMoney(profile)) profile.money = (toBigIntSafe(profile.money) + BigInt(amount)).toString();
  } else if (rewardType === 'wins') {
    emoji = '🏆';
    label = 'انتصارات🏆';
    if (!profile.infiniteWins && !isInfinitySymbol(profile.wins)) profile.wins = Number(profile.wins || 0) + amount;
  } else {
    emoji = '🔥';
    label = 'ستريك🔥';
    if (!profile.infiniteStreak && !isInfinitySymbol(profile.streak)) profile.streak = Number(profile.streak || 0) + amount;
  }
  savePersistentData();
  session.slots = shuffleLuckySlots();
  activeLuckyCardSessions.delete(key);
  await reactWithEmoji?.(sock, chatId, msg, emoji);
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

async function handleLunarShopCommands({ sock, chatId, msg, senderJid, text, safeSend, reactWithEmoji }) {
  if (text === '.متجر') {
    await reactWithEmoji?.(sock, chatId, msg, '🏪');
    await safeSend(sock, chatId, { text: LUNAR_SHOP_MENU_TEXT }, msg);
    return true;
  }
  if (text === '.حقيبة') {
    await reactWithEmoji?.(sock, chatId, msg, '💼');
    const profile = getUserProfile(senderJid);
    const entries = Object.entries(profile.bag || {}).filter(([, qty]) => Number(qty) > 0);
    const lines = entries.length ? entries.map(([n, q]) => `_*🌙${n} ${q}🌙*_`) : ['_*🌙حقيبتك فارغة🌙*_'];
    await safeSend(sock, chatId, {
      text: ['_*🌙LUNAR BAG🌙*_', ...lines, '_*🌙لاستعمال منتج اكتب🌙*_', '_*🌙.استعمال اسم المنتج🌙*_', '_*🌙LUNAR BAG🌙*_'].join('\n')
    }, msg);
    return true;
  }
  if (text === '.شراء' || text.startsWith('.شراء ')) {
    const itemName = text.slice('.شراء'.length).trim();
    const item = LUNAR_SHOP_ITEMS.find((i) => i.name === itemName);
    if (!item) {
      await reactWithEmoji?.(sock, chatId, msg, '❌');
      await safeSend(sock, chatId, { text: '*🌙هذا المنتج غير موجود🌙*' }, msg);
      return true;
    }
    const profile = getUserProfile(senderJid);
    const isInf = isUserInfiniteMoney(profile);
    const bal = toBigIntSafe(profile.money);
    if (!isInf && bal < BigInt(item.price)) {
      await reactWithEmoji?.(sock, chatId, msg, '❌');
      await safeSend(sock, chatId, { text: '*🌙ليس معك مال كافي🌙*' }, msg);
      return true;
    }
    if (!isInf) profile.money = (bal - BigInt(item.price)).toString();
    addItemToUserBag(profile, item.name, 1);
    savePersistentData();
    if (item.name === LUCKY_CARD_ITEM_NAME) {
      await reactWithEmoji?.(sock, chatId, msg, '🍀');
      await safeSend(sock, chatId, { text: '*🌙تم شراء بطاقة الحظ🌙*' }, msg);
      return true;
    }
    await reactWithEmoji?.(sock, chatId, msg, '💸');
    await safeSend(sock, chatId, { text: `*🌙تم شراء ${item.name}🌙*` }, msg);
    return true;
  }
  if (text === '.استعمال' || text.startsWith('.استعمال ')) {
    const itemName = text.slice('.استعمال'.length).trim();
    if (!itemName) {
      await reactWithEmoji?.(sock, chatId, msg, '❌');
      await safeSend(sock, chatId, { text: '*🌙اكتب اسم المنتج بعد الأمر، مثال: .استعمال بطاقة الحظ🌙*' }, msg);
      return true;
    }
    const profile = getUserProfile(senderJid);
    if (!profile.bag || !profile.bag[itemName] || Number(profile.bag[itemName]) <= 0) {
      await reactWithEmoji?.(sock, chatId, msg, '❌');
      await safeSend(sock, chatId, { text: '*🌙هذا المنتج غير موجود معك🌙*' }, msg);
      return true;
    }
    removeItemFromUserBag(profile, itemName, 1);
    savePersistentData();
    if (itemName === LUCKY_CARD_ITEM_NAME) {
      const key = `${chatId}::${getUserKey(senderJid) || senderJid}`;
      activeLuckyCardSessions.set(key, { slots: shuffleLuckySlots(), createdAt: Date.now() });
      await reactWithEmoji?.(sock, chatId, msg, '🍀');
      await safeSend(sock, chatId, {
        text: ['*🌙🍀𝐿𝑈𝐶𝐾𝑌 𝐶𝐴𝑅𝐷🍀🌙*', '*🌙🍀اختر رقم🍀🌙*', '*🌙🍀1🍀🌙*', '*🌙🍀2🍀🌙*', '*🌙🍀3🍀🌙*', '*🌙🍀𝐿𝑈𝐶𝐾𝑌 𝐶𝐴𝑅𝐷🍀🌙*'].join('\n')
      }, msg);
      return true;
    }
    const actionKey = getShopActionKey(chatId, senderJid);
    if (itemName === 'طلب ملصقات') {
      await reactWithEmoji?.(sock, chatId, msg, '✨');
      const s = await safeSend(sock, chatId, { text: '*🌙تم استعمال طلب ملصقات🌙*\n*🌙اكتب اسم الطلب بالرد على هذه الرسالة🌙*' }, msg);
      pendingShopActions.set(actionKey, { type: 'sticker_request', botMsgId: s?.key?.id || null });
      return true;
    }
    if (itemName === 'تغيير اللقب') {
      await reactWithEmoji?.(sock, chatId, msg, '🪪');
      const s = await safeSend(sock, chatId, { text: '*🌙تم استعمال تغيير اللقب🌙*\n*🌙اختر لقب وارسل صورة🌙*' }, msg);
      pendingShopActions.set(actionKey, { type: 'change_nickname', botMsgId: s?.key?.id || null, nicknameSaved: false, avatarSaved: false });
      return true;
    }
    if (itemName === 'محو انذار') {
      await reactWithEmoji?.(sock, chatId, msg, '📛');
      if (profile.warnings.length) {
        profile.warnings.pop();
        savePersistentData();
        await safeSend(sock, chatId, { text: '*🌙تم محو انذار من انذاراتك🌙*' }, msg);
      }
      return true;
    }
    if (itemName === 'درع الحماية') {
      await reactWithEmoji?.(sock, chatId, msg, '🛡');
      profile.shield = true;
      savePersistentData();
      await safeSend(sock, chatId, { text: '*🌙سيتم حمايتك من 1 انذار🌙*' }, msg);
      return true;
    }
    if (itemName === 'مرسوم الانذار') {
      await reactWithEmoji?.(sock, chatId, msg, '⚠️');
      const s = await safeSend(sock, chatId, { text: '*🌙منشن شخص ليأخذ انذار🌙*' }, msg);
      pendingShopActions.set(actionKey, { type: 'warning_decree', botMsgId: s?.key?.id || null });
      return true;
    }
    if (itemName === 'صندوق الجوائز') {
      await reactWithEmoji?.(sock, chatId, msg, '🎁');
      const prize = drawWeightedShopPrize();
      addItemToUserBag(profile, prize.name, 1);
      savePersistentData();
      await safeSend(sock, chatId, { text: `*🌙ربحت: ${prize.name} من المتجر🌙*` }, msg);
      return true;
    }
    await reactWithEmoji?.(sock, chatId, msg, '✅');
    await safeSend(sock, chatId, { text: `*🌙تم استعمال ${itemName}🌙*` }, msg);
    return true;
  }
  return false;
}

module.exports = {
  LUNAR_SHOP_MENU_TEXT,
  LUNAR_SHOP_ITEMS,
  activeLuckyCardSessions,
  pendingShopActions,
  handlePendingShopReply,
  handleLuckyCardCommand,
  handleLuckyNumberChoice,
  handleLunarShopCommands
};
