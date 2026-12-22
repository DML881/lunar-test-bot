const MENU_RESPONSES = {
  founder: {
    title: "👑اوامر المؤسس👑",
    description: "عرض أوامر المؤسس",
    reaction: "👑",
    response: `*🌙👑اوامر المؤسس👑🌙*

*🌙تحكم الملفات—قايمة اوامر الملفات🌙*
*🌙قفل فوز—قفل احتساب الفوز للكل🌙*
*🌙فتح فوز—فتح احتساب الفوز للكل🌙*
*🌙اضافة فوز—اعطاء فوز لشخص🌙*
*🌙خصم فوز—خصم فوز شخص🌙*
*🌙اضافة ستريك—اعطاء ستريك🌙*
*🌙خصم ستريك—خصم ستريك شخص🌙*
*🌙تفعيل مانع روابط—مانع روابط🌙*
*🌙ايقاف مانع الروابط—ايقاف مانع🌙*
*🌙المحذوفات—اخر رسايل محذوفة🌙*
*🌙تحويل—تحويل نص لصوت والعكس🌙*`
  },

  admin: {
    title: "🛡اوامر الادمن🛡",
    description: "عرض أوامر الأدمن",
    reaction: "🛡",
    response: `*🌙🛡اوامر الأدمن🛡🌙*

*🌙تست—تأكيد ان البوت شغال🌙*
*🌙فلوس رقم—اضافة للادمن🌙*
*🌙خصم رقم—خصم من الادمن🌙*
*🌙حظر @شخص—حظر شخص🌙*
*🌙فك @شخص—فك حظر🌙*
*🌙حظر—حظر الكل من الالعاب🌙*
*🌙فك—فك حظر الكل من الالعاب🌙*
*🌙اشراف @شخص—اشراف حد🌙*
*🌙تنزيل @شخص—تنزيل حد🌙*
*🌙ايقاف—ايقاف البوت🌙*
*🌙تشغيل—تشغيل البوت🌙*
*🌙صورة بوت—حفظ صورة البوت🌙*
*🌙صورة @شخص—حفظ صورة🌙*
*🌙صورة—حفظ صورة للادمن🌙*
*🌙لقب @شخص اسم—حفظ لقب🌙*
*🌙لقب اسم—حفظ لقب للادمن🌙*
*🌙فلوس رقم شخص—فلوس لشخص🌙*
*🌙خصم رقم @شخص—خصم لشخص🌙*
*🌙انذار @شخص—اعطاء انذار🌙*
*🌙خصم انذار @شخص—خصم انذار🌙*
*🌙طرد @شخص—طرد شخص🌙*
*🌙طرد @الكل—طرد الكل🌙*
*🌙رتبة @شخص اسم—حفظ رتبة🌙*
*🌙رتبة اسم—حفظ رتبة للادمن🌙*
*🌙بروفايل @شخص—بروفايل شخص🌙*
*🌙القاب—منشن الكل مع القابهم🌙*
*🌙فتح—فتح الشات للكل🌙*
*🌙قفل—قفل الشات للاعضاء🌙*
*🌙منشن—منشن الكل🌙*
*🌙اغنية اسم—معلومات اغنية🌙*
*🌙صور اسم—عشر صور للطلب🌙*
*🌙سويتش—فتح مود الAI🌙*`
  },

  games: {
    title: "🎮اوامر الالعاب🎮",
    description: "عرض أوامر الألعاب",
    reaction: "🎮",
    response: `*🌙🎮اوامر الالعاب🎮🌙*

*🌙تفكيك—تفكيك اسم شخصية🌙*
*🌙تركيب—تركيب اسم شخصية🌙*
*🌙اعلام—علم دولة عشوائي🌙*
*🌙سؤال—فزورة عشوائية🌙*
*🌙كتابة—حكمة عشوائية🌙*
*🌙العاب—قايمة الالعاب🌙*
*🌙شرح—شرح الالعاب🌙*`
  },

  everyone: {
    title: "🧢اوامر الكل🧢",
    description: "عرض أوامر الكل",
    reaction: "🧢",
    response: `*🌙🧢اوامر للكل🧢🌙*

*🌙اوامر—معرفة الاوامر🌙*
*🌙بروفايل—فتح بروفايلك🌙*
*🌙منح @شخص—منح شخص🌙*
*🌙متجر—عرض متجر البوت🌙*
*🌙حقيبة—عرض حقيبتك🌙*`
  }
};

function getMessageText(message) {
  const msg = message?.message;
  if (!msg) return "";

  return (
    msg.conversation ||
    msg.extendedTextMessage?.text ||
    msg.imageMessage?.caption ||
    msg.videoMessage?.caption ||
    msg.documentMessage?.caption ||
    ""
  ).trim();
}

async function handleAutoMenus(sock, message) {
  try {
    if (!message?.key || !message.message) return false;

    const text = getMessageText(message);
    if (!text) return false;

    const lines = text
      .split(/\r?\n/)
      .map(line => line.trim());

    if (lines.length !== 2) return false;

    const menu = Object.values(MENU_RESPONSES).find(item =>
      lines[0] === item.title &&
      lines[1] === item.description
    );

    if (!menu) return false;

    const chatId = message.key.remoteJid;

    await sock.sendMessage(chatId, {
      react: {
        text: menu.reaction,
        key: message.key
      }
    });

    await sock.sendMessage(
      chatId,
      { text: menu.response },
      { quoted: message }
    );

    return true;

  } catch (error) {
    console.error("خطأ في نظام القوائم التلقائية:", error);
    return false;
  }
}

module.exports = { handleAutoMenus };
