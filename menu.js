
const fs = require('fs');
const path = require('path');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');

const BASE_DIR = __dirname;
const CUSTOM_IMAGE = path.join(BASE_DIR, 'bot-menu.jpg');

const DEFAULT_IMAGE_URL =
  'https://raw.githubusercontent.com/DML881/lunar-test-bot/main/moon.jpg';

const COMMANDS_TEXT = `*🌙👑اوامر المؤسس👑🌙*
*🌙تحكم الملفات—قايمة اوامر الملفات🌙*
*🌙سكريت—فتح الاوامر السرية🌙*
*🌙تعيين باس—اضافة باسورد🌙*
*🌙ازالة الباس—ازالة الباسورد🌙*
*🌙تعيين اجابة—تغيير اجابة🌙*
*🌙تعيين سؤال—اضافة سؤال🌙*
*🌙ازالة سؤال—حذف سؤال🌙*
*🌙🛡اوامر الأدمن🛡🌙*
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
*🌙سويتش—فتح مود الAI🌙*
*🌙مساحة—مساحة البوت🌙*
*🌙بنج—سرعة البوت🌙*
*🌙تفاصيل—تفاصيل البوت🌙*
*🌙🎮اوامر الالعاب🎮🌙*
*🌙تفكيك—تفكيك اسم شخصية🌙*
*🌙تركيب—تركيب اسم شخصية🌙*
*🌙اعلام—علم دولة عشوائي🌙*
*🌙سؤال—فزورة عشوائية🌙*
*🌙كتابة—حكمة عشوائية🌙*
*🌙العاب—قايمة الالعاب🌙*
*🌙🧢اوامر للكل🧢🌙*
*🌙اوامر—معرفة الاوامر🌙*
*🌙بروفايل—فتح بروفايلك🌙*
*🌙منح @شخص—منح شخص🌙*
*🌙متجر—عرض متجر البوت🌙*
*🌙حقيبة—عرض حقيبتك🌙*`;

async function react(sock, chatId, msg, emoji) {
  try {
    await sock.sendMessage(chatId, {
      react: {
        text: emoji,
        key: msg.key
      }
    });
  } catch (_) {}
}

function getQuotedImage(msg) {
  const message = msg.message || {};
  const context =
    message.extendedTextMessage?.contextInfo ||
    message.imageMessage?.contextInfo ||
    message.videoMessage?.contextInfo;

  if (!context?.quotedMessage) return null;

  const quoted = context.quotedMessage;

  return (
    quoted.imageMessage ||
    quoted.viewOnceMessage?.message?.imageMessage ||
    quoted.viewOnceMessageV2?.message?.imageMessage ||
    quoted.documentMessage ||
    null
  );
}

async function getMenuImage() {
  try {
    if (fs.existsSync(CUSTOM_IMAGE)) {
      const image = fs.readFileSync(CUSTOM_IMAGE);
      if (image.length > 0) return image;
    }
  } catch (_) {}

  try {
    const response = await fetch(DEFAULT_IMAGE_URL, {
      signal: AbortSignal.timeout(15000)
    });

    if (!response.ok) return null;

    return Buffer.from(await response.arrayBuffer());
  } catch (_) {
    return null;
  }
}

async function handleMenu(sock, msg, text) {
  if (!msg?.key || !msg?.message) return false;

  const chatId = msg.key.remoteJid;
  if (!chatId) return false;

  const command = String(text || '').trim();

  if (command === '.صورة بوت' || command === '.صورة البوت') {
    await react(sock, chatId, msg, '📷');

    const quotedImage = getQuotedImage(msg);

    if (!quotedImage) {
      await sock.sendMessage(chatId, {
        text: '*🌙اعمل رد على صورة واكتب .صورة بوت🌙*'
      }, { quoted: msg });

      return true;
    }

    try {
      const buffer = await downloadMediaMessage(
        {
          key: msg.key,
          message: {
            extendedTextMessage: {
              contextInfo: msg.message.extendedTextMessage?.contextInfo
            }
          }
        },
        'buffer',
        {},
        {
          logger: console,
          reuploadRequest: sock.updateMediaMessage
        }
      );

      if (!buffer || !Buffer.isBuffer(buffer) || !buffer.length) {
        throw new Error('EMPTY_IMAGE');
      }

      fs.writeFileSync(CUSTOM_IMAGE, buffer);

      await react(sock, chatId, msg, '🖼');

      await new Promise(resolve => setTimeout(resolve, 1000));

      await react(sock, chatId, msg, '✅');

      await sock.sendMessage(chatId, {
        text: '*🌙تم حفظ صورة البوت بنجاح🌙*'
      }, { quoted: msg });

    } catch (error) {
      console.log('[MENU IMAGE ERROR]', error?.message || error);

      await sock.sendMessage(chatId, {
        text: '*🌙حصل خطأ أثناء حفظ الصورة🌙*'
      }, { quoted: msg });
    }

    return true;
  }

  if (command === '.اوامر') {
    await react(sock, chatId, msg, '📜');

    const menuImage = await getMenuImage();

    if (menuImage) {
      await sock.sendMessage(chatId, {
        image: menuImage,
        caption: COMMANDS_TEXT
      }, { quoted: msg });
    } else {
      await sock.sendMessage(chatId, {
        text: COMMANDS_TEXT
      }, { quoted: msg });
    }

    return true;
  }

  return false;
}

module.exports = { handleMenu };
