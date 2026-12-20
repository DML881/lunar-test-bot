const fs = require('fs');
const path = require('path');

const HEARTS_FILE = path.join(path.resolve(__dirname), 'hearts_events.json');
const DEFAULT_HEARTS = 3;

function loadHeartsStore() {
  try {
    if (!fs.existsSync(HEARTS_FILE)) return {};
    const parsed = JSON.parse(fs.readFileSync(HEARTS_FILE, 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_) {
    return {};
  }
}

function saveHeartsStore(store) {
  try {
    fs.writeFileSync(HEARTS_FILE, JSON.stringify(store, null, 2), 'utf8');
  } catch (_) {}
}

function normalizeUserId(jid) {
  return String(jid || '').split(':')[0].split('@')[0].replace(/[^0-9]/g, '');
}

function formatPlayersList(eventObj) {
  const entries = Object.entries(eventObj.players || {});
  if (!entries.length) return '*🌙لا يوجد مشاركون بعد🌙*';
  return entries
    .map(([id, p], i) => `*🌙${i + 1}. @${id} — ${'❤️'.repeat(Math.max(0, p.hearts))} (${p.hearts})🌙*`)
    .join('\n');
}

function getMentionsFromPlayers(eventObj) {
  return Object.values(eventObj.players || {}).map((p) => p.jid).filter(Boolean);
}

async function handleHeartsEventCommand({
  sock, chatId, msg, text, senderJid, isAdmin,
  mentionedJids = [], safeSend, reactWithEmoji,
  adminOnlyMessage = '*🌙هذا الأمر للأدمن فقط🌙*'
}) {
  const t = String(text || '').trim();
  const store = loadHeartsStore();
  const current = store[chatId] || null;
  const senderId = normalizeUserId(senderJid);

  if (t === '.فعالية القلوب') {
    if (!isAdmin) {
      await reactWithEmoji?.(sock, chatId, msg, '⚠️');
      await safeSend(sock, chatId, { text: adminOnlyMessage }, msg);
      return true;
    }
    store[chatId] = { status: 'open', createdBy: senderId, createdAt: Date.now(), players: {} };
    saveHeartsStore(store);
    await reactWithEmoji?.(sock, chatId, msg, '💖');
    await safeSend(sock, chatId, {
      text: '*🌙💖تم فتح فعالية القلوب💖🌙*\n*🌙للمشاركة: .مشاركة🌙*\n*🌙للبدء (أدمن): .بدء الفعالية🌙*'
    }, msg);
    return true;
  }

  if (t === '.مشاركة' || t.startsWith('.مشاركة ')) {
    if (!current || current.status === 'cancelled') {
      await safeSend(sock, chatId, { text: '*🌙لا توجد فعالية قلوب مفتوحة حالياً🌙*' }, msg);
      return true;
    }
    const hasMention = Array.isArray(mentionedJids) && mentionedJids.length > 0;
    if (hasMention && !isAdmin) {
      await safeSend(sock, chatId, { text: adminOnlyMessage }, msg);
      return true;
    }
    const targetJid = hasMention ? mentionedJids[0] : senderJid;
    const targetId = normalizeUserId(targetJid);
    if (!targetId) return true;

    if (!current.players[targetId]) {
      current.players[targetId] = { jid: targetJid, hearts: DEFAULT_HEARTS };
      saveHeartsStore(store);
      await reactWithEmoji?.(sock, chatId, msg, '❤️');
      await safeSend(sock, chatId, {
        text: `*🌙تم تسجيل @${targetId} في فعالية القلوب (${DEFAULT_HEARTS} قلوب)🌙*`,
        mentions: [targetJid]
      }, msg);
    } else {
      await safeSend(sock, chatId, {
        text: `*🌙@${targetId} مسجل بالفعل في الفعالية🌙*`,
        mentions: [targetJid]
      }, msg);
    }
    return true;
  }

  if (t === '.بدء الفعالية') {
    if (!isAdmin) {
      await reactWithEmoji?.(sock, chatId, msg, '⚠️');
      await safeSend(sock, chatId, { text: adminOnlyMessage }, msg);
      return true;
    }
    if (!current || current.status !== 'open') {
      await safeSend(sock, chatId, { text: '*🌙افتح الفعالية أولاً بالأمر .فعالية القلوب🌙*' }, msg);
      return true;
    }
    if (Object.keys(current.players || {}).length < 2) {
      await safeSend(sock, chatId, { text: '*🌙يجب تسجيل مشاركين اثنين على الأقل لبدء الفعالية🌙*' }, msg);
      return true;
    }
    current.status = 'started';
    current.startedAt = Date.now();
    saveHeartsStore(store);
    await reactWithEmoji?.(sock, chatId, msg, '🔥');
    await safeSend(sock, chatId, {
      text: `*🌙🔥بدأت فعالية القلوب🔥🌙*\n${formatPlayersList(current)}`,
      mentions: getMentionsFromPlayers(current)
    }, msg);
    return true;
  }

  if (t === '.خصم قلب' || t.startsWith('.خصم قلب ')) {
    if (!isAdmin) {
      await reactWithEmoji?.(sock, chatId, msg, '⚠️');
      await safeSend(sock, chatId, { text: adminOnlyMessage }, msg);
      return true;
    }
    const targetJid = mentionedJids?.[0];
    const targetId = normalizeUserId(targetJid);
    if (!current || !targetId || !current.players?.[targetId]) {
      await safeSend(sock, chatId, { text: '*🌙منشن مشاركاً مسجلاً في الفعالية لخصم قلب🌙*' }, msg);
      return true;
    }
    current.players[targetId].hearts = Math.max(0, Number(current.players[targetId].hearts || 0) - 1);
    const remaining = current.players[targetId].hearts;
    if (remaining === 0) delete current.players[targetId];
    saveHeartsStore(store);
    await reactWithEmoji?.(sock, chatId, msg, '💔');

    const alive = Object.entries(current.players || {});
    if (current.status === 'started' && alive.length === 1) {
      const [winnerId, winnerData] = alive[0];
      delete store[chatId];
      saveHeartsStore(store);
      await safeSend(sock, chatId, {
        text: [
          remaining === 0 ? `*🌙خرج @${targetId} بعد انتهاء قلوبه🌙*` : `*🌙تم خصم قلب من @${targetId}🌙*`,
          '*🌙🏆مبروك الفوز في فعالية القلوب🏆🌙*',
          `*🌙الفائز: @${winnerId}🌙*`
        ].join('\n'),
        mentions: [targetJid, winnerData.jid].filter(Boolean)
      }, msg);
      return true;
    }

    await safeSend(sock, chatId, {
      text: remaining === 0
        ? `*🌙تم خصم آخر قلب وخرج @${targetId} من الفعالية🌙*`
        : `*🌙تم خصم قلب من @${targetId} (المتبقي: ${remaining})🌙*`,
      mentions: [targetJid]
    }, msg);
    return true;
  }

  if (t === '.خروج') {
    if (!current || !current.players?.[senderId]) {
      await safeSend(sock, chatId, { text: '*🌙أنت غير مسجل في فعالية القلوب الحالية🌙*' }, msg);
      return true;
    }
    delete current.players[senderId];
    saveHeartsStore(store);
    await reactWithEmoji?.(sock, chatId, msg, '🚪');
    await safeSend(sock, chatId, { text: `*🌙خرج @${senderId} من فعالية القلوب🌙*`, mentions: [senderJid] }, msg);
    return true;
  }

  if (t === '.الغاء الفعالية') {
    if (!isAdmin) {
      await reactWithEmoji?.(sock, chatId, msg, '⚠️');
      await safeSend(sock, chatId, { text: adminOnlyMessage }, msg);
      return true;
    }
    if (!current) {
      await safeSend(sock, chatId, { text: '*🌙لا توجد فعالية قلوب لإلغائها🌙*' }, msg);
      return true;
    }
    delete store[chatId];
    saveHeartsStore(store);
    await reactWithEmoji?.(sock, chatId, msg, '🛑');
    await safeSend(sock, chatId, { text: '*🌙تم إلغاء فعالية القلوب🌙*' }, msg);
    return true;
  }

  return false;
}

module.exports = { handleHeartsEventCommand, loadHeartsStore, saveHeartsStore };
