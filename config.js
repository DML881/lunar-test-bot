const path = require('path');

const FOUNDER_ID = '201002707721';

const FOUNDER_IDENTIFIERS = new Set([
  '201002707721',
  '261761747910732'
]);

const STRICT_ADMIN_NUMBERS = new Set([
  '201002707721',
  '261761747910732',
  '201063533764',
  '23755564838934',
  '201126599973',
  '73169834647680'
]);

const OWNER_IDS = new Set([
  '201002707721',
  '261761747910732'
]);

const ADMIN_NUMBERS = new Set([
  '201002707721',
  '261761747910732',
  '201063533764',
  '23755564838934',
  '201126599973',
  '73169834647680'
]);

const KICK_EXEMPT_NUMBERS = new Set([
  '201002707721',
  '261761747910732',
  '201063533764',
  '23755564838934',
  '201126599973',
  '73169834647680'
]);

const PRIMARY_OWNER_KEY = '201002707721';

const BASE_DIR = path.resolve(__dirname);
const DATA_FILE = path.join(BASE_DIR, 'bot_data.json');
const TEMP_DATA_FILE = path.join(BASE_DIR, 'bot_data.json.tmp');
const BACKUP_DATA_FILE = path.join(BASE_DIR, 'bot_data.backup.json');
const AVATARS_DIR = path.join(BASE_DIR, 'avatars');
const MEDIA_TEMP_DIR = path.join(BASE_DIR, 'temp_songs');
const DELETED_LOG_FILE = path.join(BASE_DIR, 'deleted_messages.json');

const PRIMARY_VIDEO_NAMES = new Set(['ss.mp4', 'ss2.mp4', 'ss3.mp4']);
const TST_PRIMARY_VIDEOS = ['ss.mp4', 'ss2.mp4', 'ss3.mp4'];
const BLOCKED_VIDEO_NAMES = new Set(['test_circle.mp4']);
const MAX_TST_VIDEO_BYTES = 8 * 1024 * 1024;

const TST_VIDEO_NAMES = [
  'AB.mp4', 'AK.mp4', 'AK2.mp4', 'AS.mp4', 'B1.mp4', 'B2.mp4', 'B3.mp4',
  'BAKA.mp4', 'bllk.mp4', 'bllk2.mp4', 'bllk3.mp4', 'CNE.mp4', 'DM.mp4', 'DMC.mp4',
  'DMDMS.mp4', 'DMK.mp4', 'dmslayer.mp4', 'DMTJ.mp4', 'Fairy.mp4', 'GF.mp4',
  'GJ.mp4', 'GJ2.mp4', 'GJ9.mp4', 'gjjk.mp4', 'GJO.mp4', 'GK.mp4', 'GS.mp4',
  'GS2.mp4', 'Hcats.mp4', 'HJ.mp4', 'JDAS.mp4', 'JG.mp4', 'JG2.mp4', 'JJ4.mp4',
  'jjk.mp4', 'jjk2.mp4', 'jjk3.mp4', 'JP.mp4', 'KK.mp4', 'KLYN.mp4', 'LV.mp4',
  'MG.mp4', 'MGE.mp4', 'ML.mp4', 'mn.mp4', 'NBE.mp4', 'NEW.mp4', 'NFGJ.mp4',
  'NFGJ2.mp4', 'NN.mp4', 'OB.mp4', 'RT.mp4', 'SBMW.mp4', 'SE.mp4', 'SG.mp4',
  'SK.mp4', 'SKJ.mp4', 'SKK.mp4', 'SKKK.mp4', 'SKKKK.mp4', 'SKKKKK.mp4',
  'SMN.mp4', 'SN.mp4', 'Ss.mp4', 'Ss2.mp4', 'Ss3.mp4', 'Sukunaedit.mp4',
  'Sukunaedit2.mp4', 'TJ.mp4', 'tokitoslayer.mp4', 'TYJJK.mp4', 'YA.mp4',
  'YE.mp4', 'YOGJ.mp4', 'ZN.mp4', 'TML.mp4'
];

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const GROUP_META_CACHE_TTL_MS = 30 * 1000;
const MAX_GAME_ATTEMPTS = 3;

const WIN_MESSAGE = '*🌙مبروك لقد فزت🌙*';
const ADMIN_ONLY_MESSAGE = '*🌙هذا الأمر للأدمن فقط🌙*';
const FOUNDER_ONLY_MESSAGE = '*⚠️هذا الامر للمؤسس فقط⚠️*';
const GAMES_BANNED_MESSAGE = '*🌙الالعاب مقفولة حاليا🌙*';

const NEW_LUNAR_MENU = [
  "*🌙👑اوامر المؤسس👑🌙*",
  "*🌙سكريت🌙*",
  "*🌙تعيين باس🌙*",
  "*🌙ازالة الباس🌙*",
  "*🌙تعيين سؤال🌙*",
  "*🌙ازالة سؤال🌙*",
  "*🌙تعيين اجابة🌙*",
  "*🌙🛡اوامر الأدمن🛡🌙*",
  "*🌙تست—تأكيد ان البوت شغال🌙*",
  "*🌙فلوس رقم—اضافة للادمن🌙*",
  "*🌙خصم رقم—خصم من الادمن🌙*",
  "*🌙حظر @شخص—حظر شخص🌙*",
  "*🌙فك @شخص—فك حظر🌙*",
  "*🌙حظر—حظر الكل من الالعاب🌙*",
  "*🌙فك—فك حظر الكل من الالعاب🌙*",
  "*🌙اشراف @شخص—اشراف حد🌙*",
  "*🌙تنزيل @شخص—تنزيل حد🌙*",
  "*🌙ايقاف—ايقاف البوت🌙*",
  "*🌙تشغيل—تشغيل البوت🌙*",
  "*🌙صورة بوت—حفظ صورة البوت🌙*",
  "*🌙صورة @شخص—حفظ صورة🌙*",
  "*🌙صورة—حفظ صورة للادمن🌙*",
  "*🌙لقب @شخص اسم—حفظ لقب🌙*",
  "*🌙لقب اسم—حفظ لقب للادمن🌙*",
  "*🌙فلوس رقم شخص—فلوس لشخص🌙*",
  "*🌙خصم رقم @شخص—خصم لشخص🌙*",
  "*🌙انذار @شخص—اعطاء انذار🌙*",
  "*🌙خصم انذار @شخص—خصم انذار🌙*",
  "*🌙طرد @شخص—طرد شخص🌙*",
  "*🌙طرد @الكل—طرد الكل🌙*",
  "*🌙رتبة @شخص اسم—حفظ رتبة🌙*",
  "*🌙رتبة اسم—حفظ رتبة للادمن🌙*",
  "*🌙بروفايل @شخص—بروفايل شخص🌙*",
  "*🌙القاب—منشن الكل مع القابهم🌙*",
  "*🌙فتح—فتح الشات للكل🌙*",
  "*🌙قفل—قفل الشات للاعضاء🌙*",
  "*🌙منشن—منشن الكل🌙*",
  "*🌙اغنية اسم—معلومات اغنية🌙*",
  "*🌙صور اسم—عشر صور للطلب🌙*",
  "*🌙سويتش—فتح مود الAI🌙*",
  "*🌙فعالية القلوب—فتح فعالية القلوب🌙*",
  "*🌙بدء الفعالية—بدء فعالية القلوب🌙*",
  "*🌙مشاركة @شخص—تسجيل لشخص🌙*",
  "*🌙الغاء الفعالية—الغاء فعالية القلوب🌙*",
  "*🌙🎮اوامر الالعاب🎮🌙*",
  "*🌙تفكيك—تفكيك اسم شخصية🌙*",
  "*🌙تركيب—تركيب اسم شخصية🌙*",
  "*🌙اعلام—علم دولة عشوائي🌙*",
  "*🌙سؤال—فزورة عشوائية🌙*",
  "*🌙كتابة—حكمة عشوائية🌙*",
  "*🌙شرح—شرح اي لعبة🌙*",
  "*🌙🧢اوامر للكل🧢🌙*",
  "*🌙اوامر—معرفة الاوامر🌙*",
  "*🌙بروفايل—فتح بروفايلك🌙*",
  "*🌙منح @شخص—منح شخص🌙*",
  "*🌙متجر—فتح قائمة المتجر🌙*",
  "*🌙حقيبة—فتح حقيبتك لمعرفة ما فيها🌙*",
  "*🌙مشاركة—مشاركة فالفعالية🌙*",
  "*🌙خصم قلب—خصم قلب من شخص🌙*",
  "*🌙خروج—خروج من الفعالية🌙*"
].join("\n");

const NEW_LUNAR_GAMES_LIST = [
  "_*🌙LUNAR MINIGAMES🌙*_",
  "_*🌙اعلام🌙*_",
  "_*🌙كتابة🌙*_",
  "_*🌙تفكيك🌙*_",
  "_*🌙تركيب🌙*_",
  "_*🌙سؤال🌙*_",
  "_*🌙.شرح لشرح الالعاب🌙*_",
  "_*🌙LUNAR MINIGAMES🌙*_"
].join("\n");

const SECRET_COMMANDS_LIST = [
  "*⚠️قفل فوز⚠️*", "*⚠️فتح فوز⚠️*", "*⚠️اضافة فوز⚠️*", "*⚠️خصم فوز⚠️*",
  "*⚠️اضافة ستريك⚠️*", "*⚠️خصم ستريك⚠️*", "*⚠️تفعيل مانع روابط⚠️*", "*⚠️ايقاف مانع الروابط⚠️*",
  "*⚠️المحذوفات⚠️*", "*⚠️تحويل⚠️*", "*⚠️ملف⚠️*", "*⚠️اضافة ملف⚠️*", "*⚠️ازالة ملف⚠️*", "*⚠️تعديل ملف⚠️*"
].join("\n");

module.exports = {
  FOUNDER_ID,
  FOUNDER_IDENTIFIERS,
  STRICT_ADMIN_NUMBERS,
  OWNER_IDS,
  ADMIN_NUMBERS,
  KICK_EXEMPT_NUMBERS,
  PRIMARY_OWNER_KEY,
  BASE_DIR,
  DATA_FILE,
  TEMP_DATA_FILE,
  BACKUP_DATA_FILE,
  AVATARS_DIR,
  MEDIA_TEMP_DIR,
  DELETED_LOG_FILE,
  PRIMARY_VIDEO_NAMES,
  TST_PRIMARY_VIDEOS,
  BLOCKED_VIDEO_NAMES,
  MAX_TST_VIDEO_BYTES,
  TST_VIDEO_NAMES,
  THREE_DAYS_MS,
  ONE_DAY_MS,
  GROUP_META_CACHE_TTL_MS,
  MAX_GAME_ATTEMPTS,
  WIN_MESSAGE,
  ADMIN_ONLY_MESSAGE,
  FOUNDER_ONLY_MESSAGE,
  GAMES_BANNED_MESSAGE,
  NEW_LUNAR_MENU,
  NEW_LUNAR_GAMES_LIST,
  SECRET_COMMANDS_LIST
};
