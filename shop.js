const { savePersistentData, toBigIntSafe, normalizeId, getUserProfile } = require('./store');

const LUNAR_SHOP_ITEMS = [
  { name: 'طلب ملصقات', price: 100, emoji: '✨' },
  { name: 'تغيير اللقب', price: 250, emoji: '🪪' },
  { name: 'محو انذار', price: 500, emoji: '🧼' },
  { name: 'درع الحماية', price: 450, emoji: '🛡️' },
  { name: 'مرسوم الانذار', price: 300, emoji: '⚠️' },
  { name: 'رتبة النجم', price: 5000, emoji: '🌟' },
  { name: 'مقابلة النخبة', price: 7500, emoji: '🎙️' },
  { name: 'رتبة التاج الملكي', price: 10000, emoji: '👑' },
  { name: 'صندوق الجوائز', price: 500, emoji: '🎁' },
  { name: 'بطاقة الحظ', price: 250, emoji: '🍀', maintenance: true }
];

const pendingShopActions = new Map();
const pendingLuckyChoices = new Map();

function getShopActionKey(chatId, senderJid) {
  return `${chatId}::${normalizeId(senderJid) || senderJid}`;
}

function addItemToUserBag(profile, itemName, qty = 1) {
  if (!profile.bag || typeof profile.bag !== 'object') profile.bag = {};
  profile.bag[itemName] = (Number(profile.bag[itemName]) || 0) + Number(qty || 1);
}

function consumeItemFromUserBag(profile, itemName, qty = 1) {
  if (!profile.bag || typeof profile.bag !== 'object') return false;
  const curr = Number(profile.bag[itemName]) || 0;
  if (curr < qty) return false;
  const next = curr - qty;
  if (next <= 0) delete profile.bag[itemName];
  else profile.bag[itemName] = next;
  return true;
}

function formatShopText() {
  const lines = ['*🌙🛒 LUNAR SHOP 🛒🌙*'];
  LUNAR_SHOP_ITEMS.forEach((it, i) => {
    const tag = it.maintenance ? ' (صيانة)' : '';
    lines.push(`*🌙${i + 1}. ${it.emoji} ${it.name} — ${it.price}${tag}🌙*`);
  });
  lines.push('*🌙للشراء اكتب: .شراء الاسم أو الرقم🌙*');
  return lines.join('\n');
}

function formatBagText(senderJid, profile) {
  const bag = profile.bag && typeof profile.bag === 'object' ? profile.bag : {};
  const entries = Object.entries(bag).filter(([, v]) => Number(v) > 0);
  const tag = normalizeId(senderJid) || String(senderJid || '').split('@')[0];
  if (!entries.length) return `*🌙🎒 حقيبة @${tag} فارغة 🎒🌙*`;
  return [
    `*🌙🎒 حقيبة @${tag} 🎒🌙*`,
    ...entries.map(([k, v]) => `*🌙• ${k}: ${v}🌙*`)
  ].join('\n');
}

async function applyShopItemEffect({ sock, chatId, msg, senderJid, profile, item, safeSend, reactWithEmoji }) {
  const tag = normalizeId(senderJid) || String(senderJid || '').split('@')[0];

  if (item.name === 'تغيير اللقب') {
    pendingShopActions.set(getShopActionKey(chatId, senderJid), { type: 'title', createdAt: Date.now() });
    await safeSend(sock, chatId, { text: '*🌙اكتب اللقب الجديد الآن لحفظه🌙*' }, msg);
    return true;
  }

  if (item.name === 'محو انذار') {
    const warnings = Array.isArray(profile.warnings) ? profile.warnings : [];
    if (!warnings.length) {
      addItemToUserBag(profile, 'محو انذار', 1);
      savePersistentData();
      await reactWithEmoji?.(sock, chatId, msg, '⚠️');
      await safeSend(sock, chatId, {
        text: '*🌙لا يوجد لديك أي إنذارات لمحوها، تم إرجاع (محو انذار) إلى حقيبتك🌙*'
      }, msg);
      return true;
    }
    warnings.pop();
    profile.warnings = warnings;
    savePersistentData();
    await reactWithEmoji?.(sock, chatId, msg, '🧼');
    await safeSend(sock, chatId, {
      text: `*🌙تم محو إنذار واحد عن @${tag} (المتبقي: ${warnings.length})🌙*`,
      mentions: [senderJid]
    }, msg);
    return true;
  }

  if (item.name === 'رتبة النجم') {
    profile.rank = 'النجم 🌟';
    savePersistentData();
    await reactWithEmoji?.(sock, chatId, msg, '🌟');
    await safeSend(sock, chatId, {
      text: `*🌙🌟 مبروك @${tag}! تم ترقيتك إلى رتبة النجم 🌟🌙*`,
      mentions: [senderJid]
    }, msg);
    return true;
  }

  if (item.name === 'رتبة التاج الملكي') {
    profile.rank = 'التاج الملكي 👑';
    savePersistentData();
    await reactWithEmoji?.(sock, chatId, msg, '👑');
    await safeSend(sock, chatId, {
      text: `*🌙👑 مبروك @${tag}! تم منحك رتبة التاج الملكي 👑🌙*`,
      mentions: [senderJid]
    }, msg);
    return true;
  }

  if (item.name === 'مقابلة النخبة') {
    profile.eliteInterview = (Number(profile.eliteInterview) || 0) + 1;
    savePersistentData();
    await reactWithEmoji?.(sock, chatId, msg, '🎙️');
    await safeSend(sock, chatId, {
      text: `*🌙🎙️ تم حجز مقابلة النخبة لـ @${tag}! تواصل مع الإدارة لتحديد الموعد 🎙️🌙*`,
      mentions: [senderJid]
    }, msg);
    return true;
  }

  if (item.name === 'صندوق الجوائز') {
    const reward = BigInt(Math.floor(Math.random() * 1500) + 250);
    if (!profile.infiniteMoney) {
      profile.money = (toBigIntSafe(profile.money) + reward).toString();
    }
    savePersistentData();
    await reactWithEmoji?.(sock, chatId, msg, '🎁');
    await safeSend(sock, chatId, {
      text: `*🌙🎁 فتحت صندوق الجوائز وربحت ${reward.toString()} فلوس! 🎁🌙*`,
      mentions: [senderJid]
    }, msg);
    return true;
  }

  addItemToUserBag(profile, item.name, 1);
  savePersistentData();
  await reactWithEmoji?.(sock, chatId, msg, item.emoji || '✅');
  await safeSend(sock, chatId, {
    text: `*🌙تم إضافة (${item.name}) إلى حقيبتك🌙*`,
    mentions: [senderJid]
  }, msg);
  return true;
}

async function handlePendingShopReply({ sock, chatId, msg, senderJid, text, safeSend }) {
  const key = getShopActionKey(chatId, senderJid);
  const pending = pendingShopActions.get(key);
  if (!pending) return false;
  if (Date.now() - pending.createdAt > 5 * 60 * 1000) {
    pendingShopActions.delete(key);
    return false;
  }
  const clean = String(text || '').trim();
  if (!clean || clean.startsWith('.')) return false;
  if (pending.type === 'title') {
    const profile = getUserProfile(senderJid);
    profile.title = clean;
    savePersistentData();
    pendingShopActions.delete(key);
    await safeSend(sock, chatId, { text: `*🌙تم تحديث لقبك إلى: ${clean}🌙*` }, msg);
    return true;
  }
  return false;
}

async function handleLuckyCardCommand({ sock, chatId, msg, senderJid, text, safeSend, reactWithEmoji }) {
  if (text !== '.بطاقة الحظ' && text !== '.حظ') return false;
  const item = LUNAR_SHOP_ITEMS.find((x) => x.name === 'بطاقة الحظ');
  if (item?.maintenance) {
    await reactWithEmoji?.(sock, chatId, msg, '🛠️');
    await safeSend(sock, chatId, { text: '*🌙بطاقة الحظ تحت الصيانة حالياً🌙*' }, msg);
    return true;
  }
  pendingLuckyChoices.set(getShopActionKey(chatId, senderJid), Date.now());
  await safeSend(sock, chatId, { text: '*🌙اختر رقماً من 1 إلى 5 لبطاقة الحظ🌙*' }, msg);
  return true;
}

async function handleLuckyNumberChoice({ sock, chatId, msg, senderJid, text, safeSend, reactWithEmoji }) {
  const key = getShopActionKey(chatId, senderJid);
  if (!pendingLuckyChoices.has(key)) return false;
  if (!/^[1-5]$/.test(String(text || '').trim())) return false;
  pendingLuckyChoices.delete(key);
  const win = Math.random() < 0.5;
  const profile = getUserProfile(senderJid);
  if (win && !profile.infiniteMoney) {
    profile.money = (toBigIntSafe(profile.money) + 500n).toString();
    savePersistentData();
  }
  await reactWithEmoji?.(sock, chatId, msg, win ? '🍀' : '💔');
  await safeSend(sock, chatId, {
    text: win ? '*🌙🍀 حظك حلو! ربحت 500 فلوس 🍀🌙*' : '*🌙حظ أوفر في المرة القادمة🌙*'
  }, msg);
  return true;
}

async function handleLunarShopCommands({ sock, chatId, msg, senderJid, text, safeSend, reactWithEmoji }) {
  const t = String(text || '').trim();
  const profile = getUserProfile(senderJid);

  if (t === '.متجر') {
    await reactWithEmoji?.(sock, chatId, msg, '🛒');
    await safeSend(sock, chatId, { text: formatShopText() }, msg);
    return true;
  }

  if (t === '.حقيبة') {
    await reactWithEmoji?.(sock, chatId, msg, '🎒');
    await safeSend(sock, chatId, { text: formatBagText(senderJid, profile), mentions: [senderJid] }, msg);
    return true;
  }

  if (t.startsWith('.شراء')) {
    const query = t.slice('.شراء').trim();
    let item = null;
    if (/^\d+$/.test(query)) {
      item = LUNAR_SHOP_ITEMS[Number(query) - 1] || null;
    } else if (query) {
      item = LUNAR_SHOP_ITEMS.find((it) => it.name === query || it.name.includes(query)) || null;
    }
    if (!item) {
      await safeSend(sock, chatId, { text: '*🌙اكتب اسم العنصر أو رقمه بعد .شراء🌙*' }, msg);
      return true;
    }
    if (item.maintenance) {
      await reactWithEmoji?.(sock, chatId, msg, '🛠️');
      await safeSend(sock, chatId, { text: `*🌙(${item.name}) تحت الصيانة حالياً🌙*` }, msg);
      return true;
    }
    const price = BigInt(item.price);
    const bal = toBigIntSafe(profile.money);
    if (!profile.infiniteMoney && bal < price) {
      await reactWithEmoji?.(sock, chatId, msg, '❌');
      await safeSend(sock, chatId, { text: '*🌙رصيدك غير كافٍ لإتمام الشراء🌙*' }, msg);
      return true;
    }
    if (!profile.infiniteMoney) {
      profile.money = (bal - price).toString();
    }
    await applyShopItemEffect({ sock, chatId, msg, senderJid, profile, item, safeSend, reactWithEmoji });
    return true;
  }

  if (t.startsWith('.استخدام')) {
    const query = t.slice('.استخدام').trim();
    const item = LUNAR_SHOP_ITEMS.find((it) => it.name === query || it.name.includes(query));
    if (!item) {
      await safeSend(sock, chatId, { text: '*🌙اكتب اسم العنصر بعد .استخدام🌙*' }, msg);
      return true;
    }
    if (!consumeItemFromUserBag(profile, item.name, 1)) {
      await reactWithEmoji?.(sock, chatId, msg, '❌');
      await safeSend(sock, chatId, { text: `*🌙لا تملك (${item.name}) في حقيبتك🌙*` }, msg);
      return true;
    }
    await applyShopItemEffect({ sock, chatId, msg, senderJid, profile, item, safeSend, reactWithEmoji });
    return true;
  }

  return false;
}

module.exports = {
  LUNAR_SHOP_ITEMS,
  handlePendingShopReply,
  handleLuckyCardCommand,
  handleLuckyNumberChoice,
  handleLunarShopCommands
};
