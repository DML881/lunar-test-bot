const fs = require('fs');
const path = require('path');

const BASE_DIR = path.resolve(__dirname);
const DATA_FILE = path.join(BASE_DIR, 'bot_data.json');
const TEMP_DATA_FILE = path.join(BASE_DIR, 'bot_data.json.tmp');
const BACKUP_DATA_FILE = path.join(BASE_DIR, 'bot_data.backup.json');

const FOUNDER_IDENTIFIERS = new Set([
  '201002707721',
  '261761747910732'
]);
const PRIMARY_OWNER_KEY = '201002707721';

const heartEvents = new Map();

const HEART_SLOT_META = [
  { num: '①', color: '💛' }, { num: '②', color: '🧡' }, { num: '③', color: '💙' }, { num: '④', color: '🩵' },
  { num: '⑤', color: '💚' }, { num: '⑥', color: '🤍' }, { num: '⑦', color: '🩶' }, { num: '⑧', color: '🩷' },
  { num: '⑨', color: '🤎' }, { num: '⑩', color: '💜' }, { num: '⑪', color: '❤' }, { num: '⑫', color: '🩷' },
  { num: '⑬', color: '🖤' }, { num: '⑭', color: '💖' }, { num: '⑮', color: '💗' }, { num: '⑯', color: '💝' },
  { num: '⑰', color: '💓' }, { num: '⑱', color: '💘' }, { num: '⑲', color: '❤️‍🔥' }, { num: '⑳', color: '❤️‍🩹' }
];

const characters = [
  'لوفي', 'زورو', 'نامي', 'سابو', 'تشوبر', 'باغي', 'سانجي', 'اس', 'روجر', 'لاو',
  'يسوب', 'ساكورا', 'ناروتو', 'ايتاتشي', 'مادارا', 'كاكاشي', 'غوجو', 'سوكونا', 'يوجي', 'ميغومي',
  'هاكاري', 'ماكي', 'باندا', 'اينوماكي', 'توجي', 'غيتو', 'تودو', 'تانجيرو', 'نيزوكو', 'ميتسوري',
  'زينيتسو', 'اينوسكي', 'شينوبو', 'غيومي', 'غيو', 'توكيتو', 'سانيمي', 'رينجوكو', 'تينغن', 'اوباناي',
  'كاغايا', 'مايكل', 'إل', 'كيرا', 'ايساغي', 'رين', 'ناجي', 'باتشيرا', 'شيجيري', 'كونيجامي',
  'بارو', 'ريو', 'كاراسو', 'اوتويا', 'اريو', 'جاجامارو', 'ايكي', 'ايكو', 'كينيو', 'رانزي',
  'كورونا', 'شيدو', 'ايجو', 'ايجاراشي', 'ناروهايا', 'هيوري', 'نيجيرو', 'تسوروجي', 'كايزر', 'ساي',
  'نيس', 'لوكي', 'نويل', 'انيا', 'كيلوا', 'غون', 'غوكو', 'بيروس', 'فيجيتا', 'ايرين', 'ليفاي'
];

const flagsList = [
  { flag: '🇪🇬', name: 'مصر' }, { flag: '🇯🇴', name: 'الاردن' }, { flag: '🇦🇪', name: 'الامارات' },
  { flag: '🇮🇶', name: 'العراق' }, { flag: '🇸🇦', name: 'السعودية' }, { flag: '🇾🇪', name: 'اليمن' },
  { flag: '🇱🇧', name: 'لبنان' }, { flag: '🇵🇸', name: 'فلسطين' }, { flag: '🇸🇩', name: 'السودان' },
  { flag: '🇸🇾', name: 'سوريا' }, { flag: '🇱🇾', name: 'ليبيا' }, { flag: '🇹🇳', name: 'تونس' },
  { flag: '🇰🇼', name: 'الكويت' }, { flag: '🇶🇦', name: 'قطر' }, { flag: '🇲🇦', name: 'المغرب' },
  { flag: '🇩🇿', name: 'الجزائر' }, { flag: '🇧🇭', name: 'البحرين' }, { flag: '🇦🇷', name: 'الارجنتين' },
  { flag: '🇧🇷', name: 'البرازيل' }, { flag: '🇳🇿', name: 'نيوزلندا' }, { flag: '🇨🇳', name: 'الصين' },
  { flag: '🇪🇸', name: 'اسبانيا' }, { flag: '🇫🇷', name: 'فرنسا' }, { flag: '🇺🇸', name: 'الولايات المتحدة' },
  { flag: '🇮🇷', name: 'ايران' }, { flag: '🇯🇵', name: 'اليابان' }, { flag: '🇮🇳', name: 'الهند' },
  { flag: '🇮🇹', name: 'ايطاليا' }, { flag: '🇵🇱', name: 'بولاندا' }, { flag: '🇳🇬', name: 'نيجيريا' },
  { flag: '🇵🇹', name: 'البرتغال' }, { flag: '🇵🇰', name: 'باكستان' }, { flag: '🇹🇷', name: 'تركيا' },
  { flag: '🇻🇳', name: 'فيتنام' }, { flag: '🇲🇽', name: 'المكسيك' }, { flag: '🇰🇷', name: 'كوريا' },
  { flag: '🇸🇴', name: 'الصومال' }
];

const LUNAR_RIDDLES = [
  { q: "ما هو الشيء الذي له عين واحدة ولا يرى؟", a: ["الإبرة", "الابرة", "إبرة", "ابرة"] },
  { q: "ما هو الشيء الذي كلما أخذت منه كَبُر؟", a: ["الحفرة", "حفرة"] },
  { q: "ما هو الشيء الذي يصعد ولا ينزل أبدًا؟", a: ["العمر", "عمر"] },
  { q: "ما هو الشيء الذي له أسنان ولا يعض؟", a: ["المشط", "مشط"] },
  { q: "ما هو الشيء الذي يمشي بلا رجلين ويدخل الأذن؟", a: ["الصوت", "صوت"] },
  { q: "ما هو الشيء الذي أمامك دائمًا ولا تراه؟", a: ["أنفك", "انفك", "الأنف", "الانف", "أنفي", "انفي"] },
  { q: "ما هو الشيء الذي ينكسر بمجرد أن تنطق باسمه؟", a: ["الصمت", "صمت"] },
  { q: "ما هو الشيء الذي له أربع أرجل ولا يمشي؟", a: ["الكرسي", "كرسي"] },
  { q: "ما هو الشيء الذي في وسط السماء؟", a: ["حرف الميم", "الميم", "ميم"] },
  { q: "ما هو الشيء الذي تستطيع أن تمسكه دون أن تلمسه؟", a: ["أنفاسك", "انفاسك", "النفس", "نفسك", "أنفاسي", "انفاسي"] },
  { q: "ما هو الشيء الذي يتكلم جميع اللغات دون أن يتعلم؟", a: ["الصدى", "صدى"] },
  { q: "ما هو الشيء الذي يمشي وهو واقف؟", a: ["الساعة", "ساعة"] },
  { q: "ما هو الشيء الذي له قلب ولا يشعر؟", a: ["الخس", "خس"] },
  { q: "ما هو الشيء الذي يصعد إلى الأعلى دون أن يتحرك؟", a: ["السلم", "سلم", "الدرج", "درج"] },
  { q: "ما هو الشيء الذي يملأ الغرفة دون أن يشغل مكانًا؟", a: ["الضوء", "ضوء", "النور", "نور"] },
  { q: "ما هو الشيء الذي له رقبة بلا رأس؟", a: ["الزجاجة", "زجاجة", "القارورة", "قارورة"] },
  { q: "ما هو البيت الذي ليس له باب ولا نافذة؟", a: ["البيضة", "بيضة"] },
  { q: "ما هو الشيء الذي يخترق الزجاج دون أن يكسره؟", a: ["الضوء", "ضوء", "النور", "نور"] },
  { q: "ما هو الشيء الذي إذا وضعته في الثلاجة لا يبرد؟", a: ["الفلفل الحار", "فلفل حار", "الشطة", "شطة"] },
  { q: "ما هو الشيء الذي يمشي على الماء دون أن يبتل؟", a: ["الظل", "ظل"] },
  { q: "ما هو الشيء الذي له أوراق وليس شجرة؟", a: ["الكتاب", "كتاب", "الدفتر", "دفتر"] },
  { q: "ما هو الشيء الذي تراه في الليل ثلاث مرات وفي النهار مرة واحدة؟", a: ["حرف اللام", "اللام", "لام"] },
  { q: "ما هو الشيء الذي كلما أخذت منه زاد؟", a: ["العلم", "علم", "المعرفة", "معرفة"] },
  { q: "ما هو الشيء الذي له لسان ولا يتكلم؟", a: ["الحذاء", "حذاء"] },
  { q: "ما هو الشيء الذي يبكي بلا عيون؟", a: ["السحاب", "سحاب", "الغيم", "غيم", "الغيمة", "غيمة"] },
  { q: "ما هو الشيء الذي يصعد وينزل ولا يتحرك؟", a: ["المصعد", "مصعد", "الاسانسير", "أسانسير", "اسانسير"] },
  { q: "ما هو الشيء الذي يوجد في كل مكان ولا يراه أحد؟", a: ["الهواء", "هواء"] },
  { q: "ما هو الشيء الذي له وجهان ولا يضحك؟", a: ["العملة", "عملة", "النقود", "نقود"] },
  { q: "ما هو الشيء الذي يأكل ولا يشبع؟", a: ["النار", "نار"] },
  { q: "ما هو الشيء الذي يجري ولا يمشي؟", a: ["النهر", "نهر"] },
  { q: "ما هو الشيء الذي يكون أمامك وخلفك في نفس الوقت؟", a: ["الطريق", "طريق"] },
  { q: "ما هو الشيء الذي لا يدخل إلا إذا ضربته على رأسه؟", a: ["المسمار", "مسمار"] },
  { q: "ما هو الشيء الذي له عينان ولا يرى؟", a: ["المقص", "مقص"] },
  { q: "ما هو الشيء الذي يمشي بلا رجلين ويبكي بلا عينين؟", a: ["السحاب", "سحاب", "الغيم", "غيم"] },
  { q: "ما هو الشيء الذي إذا وضعته في الماء مات؟", a: ["النار", "نار"] },
  { q: "ما هو الشيء الذي يوجد في الشتاء خمس مرات وفي الصيف ثلاث مرات؟", a: ["النقاط", "نقاط", "النقط", "نقط"] },
  { q: "ما هو الشيء الذي يطير بلا أجنحة؟", a: ["الوقت", "وقت", "الزمن", "زمن"] },
  { q: "ما هو الشيء الذي له رأس ولا يفكر؟", a: ["المسمار", "مسمار"] },
  { q: "ما هو الشيء الذي يقرأ بلا لسان؟", a: ["الكتاب", "كتاب"] },
  { q: "ما هو الشيء الذي يصعد إلى السماء ولا يعود؟", a: ["الدخان", "دخان"] },
  { q: "ما هو الشيء الذي يمشي على أربع في الصباح واثنتين في الظهر وثلاث في المساء؟", a: ["الإنسان", "الانسان", "إنسان", "انسان"] },
  { q: "ما هو الشيء الذي يملك مدينة بلا بيوت ونهرًا بلا ماء؟", a: ["الخريطة", "خريطة", "الخارطة", "خارطة"] },
  { q: "ما هو الشيء الذي يرى كل شيء ولا يملك عيونًا؟", a: ["المرآة", "المراة", "مرآة", "مراة"] },
  { q: "ما هو الشيء الذي يخاف من الشمس؟", a: ["الثلج", "ثلج", "الجليد", "جليد"] },
  { q: "ما هو الشيء الذي يدخل الماء ولا يبتل؟", a: ["الضوء", "ضوء", "النور", "نور"] },
  { q: "ما هو الشيء الذي يكون في يدك دائمًا؟", a: ["خطوط يدك", "خطوط اليد", "بصماتك", "بصمات اليد"] },
  { q: "ما هو الشيء الذي يمشي بلا توقف ولا يتعب؟", a: ["الزمن", "زمن", "الوقت", "وقت"] },
  { q: "ما هو الشيء الذي يفتح بلا مفتاح؟", a: ["البيضة", "بيضة"] },
  { q: "ما هو الشيء الذي له باب واحد ويخرج منه ألف شخص؟", a: ["الكتاب", "كتاب"] },
  { q: "ما هو الشيء الذي له جناحان ولا يطير؟", a: ["الباب", "باب"] }
];

const LUNAR_QUOTES = [
  "لا تحكم على الكتاب من غلافه",
  "انا اعيش حياتي كما اريد وانتا راقب لعلك تستفيد",
  "نافق تجد الف مرافق قل الحقيقة ينقلبو عليك في دقيقة",
  "البعض يريد منك ولا يريدك انت والبعض يريدك انت ولا يريد منك",
  "اشخاص يحبونك وقت الفراغ واشخاص يتفرغون لحبك",
  "الابواب المغلقة امامك ولو علمت ما خلفها لشكرت ﷲ كثيرا على إغلاقها",
  "الوصول يحتاج الي ثبات  اكثر مما يحتاج السرعة"
];

function isInfinitySymbol(raw) {
  if (!raw) return false;
  const s = String(raw).trim();
  return s === '∞' || s === '♾' || s === '♾️';
}

function normalizeDigits(str) {
  if (!str) return '';
  const arabicMap = {
    '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
    '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
    '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
    '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9'
  };
  return String(str).replace(/[٠-٩۰-۹]/g, (d) => arabicMap[d] || d).replace(/[^0-9]/g, '');
}

function toBigIntSafe(val) {
  if (isInfinitySymbol(val)) return 0n;
  if (typeof val === 'bigint') return val >= 0n ? val : 0n;
  const cleaned = normalizeDigits(val ?? '0');
  if (!cleaned) return 0n;
  try {
    const n = BigInt(cleaned);
    return n >= 0n ? n : 0n;
  } catch (_) { return 0n; }
}

function isUserInfiniteMoney(profile) {
  return Boolean(profile?.infiniteMoney) || isInfinitySymbol(profile?.money);
}

function normalizeId(jid) {
  if (!jid) return '';
  return String(jid).split(':')[0].split('@')[0].replace(/[^0-9]/g, '');
}

function getUserKey(jid) {
  const rawNum = normalizeId(jid);
  if (FOUNDER_IDENTIFIERS.has(rawNum)) return PRIMARY_OWNER_KEY;
  if (rawNum === '201063533764' || rawNum === '23755564838934') return '201063533764';
  if (rawNum === '201126599973' || rawNum === '73169834647680') return '201126599973';
  if (rawNum) return rawNum;
  return String(jid || '').trim();
}

function normalizeGameText(s) {
  return String(s || '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function formatSpaced(word) {
  return [...word].join(' ');
}

function tryReadJsonFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    if (!raw || !raw.trim()) return null;
    return JSON.parse(raw);
  } catch (_) { return null; }
}

function loadStoreDb() {
  const primary = tryReadJsonFile(DATA_FILE);
  const backup = tryReadJsonFile(BACKUP_DATA_FILE);
  const src = primary || backup || {};
  return {
    ...src,
    users: src.users && typeof src.users === 'object' ? src.users : {}
  };
}

function saveStoreDb(db) {
  try {
    const payload = JSON.stringify(db, null, 2);
    fs.writeFileSync(TEMP_DATA_FILE, payload, 'utf8');
    fs.renameSync(TEMP_DATA_FILE, DATA_FILE);
    fs.writeFileSync(BACKUP_DATA_FILE, payload, 'utf8');
  } catch (_) {}
}

function getUserProfileFromDb(db, jid) {
  const key = getUserKey(jid);
  if (!db.users[key]) {
    db.users[key] = {
      title: null, rank: null, money: '0', infiniteMoney: false,
      streak: 0, infiniteStreak: false, dailyMsgs: 0, streakWindowStart: Date.now(),
      warnings: [], infiniteWarnings: false, wins: 0, infiniteWins: false,
      avatarPath: null, bag: {}, shield: false
    };
  }
  return db.users[key];
}

function getHostDisplayName(senderJid) {
  const db = loadStoreDb();
  const prof = getUserProfileFromDb(db, senderJid);
  if (prof?.title && String(prof.title).trim()) return String(prof.title).trim();
  const num = normalizeId(senderJid);
  return num || 'المؤسس';
}

function createEmptyHeartSlots() {
  return HEART_SLOT_META.map((meta, idx) => ({
    index: idx, num: meta.num, color: meta.color,
    title: '…لقب…', jid: null, hearts: 3, eliminated: false
  }));
}

function buildHeartEventBoardText(ev) {
  const lines = [
    '*🌙💛فعالية قلوب مملكة 𝐿𝑢𝑛𝑎𝑟💛🌙*',
    `*🌙الـمـقـ👤ـدم: 〔 ${ev.hostName} 〕🌙*`,
    '*🌙💛اسـمـاء الـمـشـاركـيـن💛🌙*'
  ];
  for (const slot of ev.slots) {
    const label = slot.jid ? `…${slot.title}…` : '…لقب…';
    const heartsCount = slot.jid ? Math.max(0, Number(slot.hearts) || 0) : 3;
    const heartsStr = heartsCount > 0 ? slot.color.repeat(heartsCount) : '💔';
    lines.push(`*🌙${slot.num}〔 ${label} 〕${heartsStr}🌙*`);
  }
  lines.push('*🌙تــوقـ✍︎ـيــع🌙*', '*🌙𝑳𝒖𝒏𝒂𝒓 𝑲𝒊𝒏𝒈𝒅𝒐𝒎🌙*');
  return lines.join('\n');
}

function awardLunarCoinsOnly(jid, amount) {
  if (!jid) return;
  const db = loadStoreDb();
  const prof = getUserProfileFromDb(db, jid);
  if (!isUserInfiniteMoney(prof)) {
    prof.money = (toBigIntSafe(prof.money) + BigInt(amount)).toString();
  }
  saveStoreDb(db);
}

function getAliveHeartParticipants(ev) {
  return (ev?.slots || []).filter((s) => s.jid && (Number(s.hearts) || 0) > 0);
}

function getAllHeartParticipants(ev) {
  return (ev?.slots || []).filter((s) => s.jid);
}

async function defaultSafeSend(sock, jid, content, quoted) {
  try {
    return await sock.sendMessage(jid, content, quoted ? { quoted } : undefined);
  } catch (_) {
    return null;
  }
}

async function startRandomHeartEventRound(sock, chatId, quotedMsg, { activeGames, activeMinigameRounds, safeSend = defaultSafeSend } = {}) {
  const ev = heartEvents.get(chatId);
  if (!ev || !ev.started || ev.finished) return;
  const gameTypes = ['tafkik', 'tarkib', 'flag', 'riddle', 'typing'];
  const pick = gameTypes[Math.floor(Math.random() * gameTypes.length)];

  if (pick === 'tafkik') {
    const chosen = characters[Math.floor(Math.random() * characters.length)];
    activeGames?.set(chatId, { type: 'tafkik', label: 'تفكيك', answer: formatSpaced(chosen), attempts: new Map(), onlyAdmin: false, isHeartEventRound: true });
    await safeSend(sock, chatId, { text: `*🌙فكك الكلمة🌙*\n*🌙${chosen}🌙*` }, quotedMsg);
    return;
  }
  if (pick === 'tarkib') {
    const chosen = characters[Math.floor(Math.random() * characters.length)];
    activeGames?.set(chatId, { type: 'tarkib', label: 'تركيب', answer: chosen, attempts: new Map(), onlyAdmin: false, isHeartEventRound: true });
    await safeSend(sock, chatId, { text: `*🌙ركب الكلمة🌙*\n*🌙${formatSpaced(chosen)}🌙*` }, quotedMsg);
    return;
  }
  if (pick === 'flag') {
    const chosenFlag = flagsList[Math.floor(Math.random() * flagsList.length)];
    activeGames?.set(chatId, { type: 'flag', label: 'اعلام', answer: chosenFlag.name, attempts: new Map(), onlyAdmin: false, isHeartEventRound: true });
    await safeSend(sock, chatId, { text: `*🌙ما هو هذا العلم🌙*\n*🌙${chosenFlag.flag}🌙*` }, quotedMsg);
    return;
  }
  if (pick === 'riddle') {
    const riddle = LUNAR_RIDDLES[Math.floor(Math.random() * LUNAR_RIDDLES.length)];
    activeMinigameRounds?.set(chatId, { type: 'riddle', answers: riddle.a, displayAnswer: riddle.a[0], attempts: new Map(), startedAt: Date.now(), isHeartEventRound: true });
    await safeSend(sock, chatId, { text: `*🌙ما هي الاجابة🌙*\n*🌙${riddle.q}🌙*` }, quotedMsg);
    return;
  }
  const quote = LUNAR_QUOTES[Math.floor(Math.random() * LUNAR_QUOTES.length)];
  activeMinigameRounds?.set(chatId, { type: 'typing', target: quote, attempts: new Map(), startedAt: Date.now(), isHeartEventRound: true });
  await safeSend(sock, chatId, { text: `*🌙اكتب الجملة🌙*\n*🌙${quote}🌙*` }, quotedMsg);
}

async function finishHeartEventIfNeeded(sock, chatId, quotedMsg, { activeGames, activeMinigameRounds, safeSend = defaultSafeSend } = {}) {
  const ev = heartEvents.get(chatId);
  if (!ev || !ev.started || ev.finished) return false;
  const alive = getAliveHeartParticipants(ev);
  if (alive.length > 1) return false;

  ev.finished = true;
  ev.started = false;
  activeGames?.delete(chatId);
  activeMinigameRounds?.delete(chatId);

  const winner = alive[0] || getAllHeartParticipants(ev)[0];
  const allParticipants = getAllHeartParticipants(ev);
  const others = winner ? allParticipants.filter((p) => p.index !== winner.index) : [];

  if (winner?.jid) awardLunarCoinsOnly(winner.jid, 500);
  for (const p of others) { if (p?.jid) awardLunarCoinsOnly(p.jid, 100); }

  const lines = [
    '*🌙💛فائز فعالية القلوب💛🌙*',
    `*🌙💛الفائز: ${winner ? winner.title : 'لا يوجد'}💛🌙*`,
    '*🌙💛الجائزة: 500LC💛🌙*',
    '*🌙💛باقي المشاركين💛🌙*',
    ...(others.length > 0 ? others.map((p) => `*🌙💛${p.title}💛🌙*`) : ['*🌙💛لا يوجد🌙💛*']),
    '*🌙💛جائزتهم: 100LC💛🌙*'
  ];
  await safeSend(sock, chatId, { text: lines.join('\n') }, quotedMsg);
  return true;
}

function isHeartEventActive(chatId) {
  const ev = heartEvents.get(chatId);
  return Boolean(ev && ev.started && !ev.finished);
}

async function handleHeartsEventCommand({
  sock,
  chatId,
  msg,
  text,
  senderJid,
  isAdmin,
  safeSend = defaultSafeSend,
  reactWithEmoji,
  adminOnlyMessage = '*⚠️هذا الامر للمؤسس فقط⚠️*',
  activeGames,
  activeMinigameRounds
}) {
  const t = String(text || '').trim();

  if (t === '.فعالية القلوب') {
    if (!isAdmin) {
      await safeSend(sock, chatId, { text: adminOnlyMessage }, msg);
      return true;
    }
    await reactWithEmoji?.(sock, chatId, msg, '💛');
    const ev = {
      hostName: getHostDisplayName(senderJid),
      hostJid: senderJid,
      slots: createEmptyHeartSlots(),
      started: false,
      finished: false
    };
    heartEvents.set(chatId, ev);
    activeGames?.delete(chatId);
    activeMinigameRounds?.delete(chatId);
    await safeSend(sock, chatId, { text: buildHeartEventBoardText(ev) }, msg);
    return true;
  }

  if (t === '.مشاركة' || t.startsWith('.مشاركة ')) {
    await reactWithEmoji?.(sock, chatId, msg, '🎟');
    const ev = heartEvents.get(chatId);
    if (!ev || ev.finished) {
      await safeSend(sock, chatId, { text: '*🌙لا توجد فعالية قلوب مفتوحة حالياً🌙*' }, msg);
      return true;
    }
    const db = loadStoreDb();
    const chosenTitle = t.slice('.مشاركة'.length).trim()
      || getUserProfileFromDb(db, senderJid)?.title
      || (normalizeId(senderJid) || 'مشارك');
    const existing = ev.slots.find((s) => s.jid && getUserKey(s.jid) === getUserKey(senderJid));
    if (existing) {
      existing.title = chosenTitle;
    } else {
      const emptySlot = ev.slots.find((s) => !s.jid);
      if (!emptySlot) {
        await reactWithEmoji?.(sock, chatId, msg, '❌');
        await safeSend(sock, chatId, { text: '*🌙اكتمل عدد المشاركين (20/20)🌙*' }, msg);
        return true;
      }
      emptySlot.jid = senderJid;
      emptySlot.title = chosenTitle;
      emptySlot.hearts = 3;
      emptySlot.eliminated = false;
    }
    await safeSend(sock, chatId, { text: buildHeartEventBoardText(ev) }, msg);
    return true;
  }

  if (t.startsWith('.خصم قلب ') || t.startsWith('.خصم لقب ')) {
    if (!isAdmin) {
      await safeSend(sock, chatId, { text: adminOnlyMessage }, msg);
      return true;
    }
    const ev = heartEvents.get(chatId);
    const qNorm = normalizeGameText(t.replace(/^\.(?:خصم قلب|خصم لقب)\s+/i, '').trim());
    const targetSlot = ev
      ? (ev.slots.find((s) => s.jid && normalizeGameText(s.title) === qNorm)
        || ev.slots.find((s) => s.jid && normalizeGameText(s.title).includes(qNorm)))
      : null;
    if (!targetSlot) {
      await reactWithEmoji?.(sock, chatId, msg, '❌');
      await safeSend(sock, chatId, { text: '*🌙هذا اللقب غير مشارك او غير موجود🌙*\n*🌙جرب مره اخرى بلقب اخر🌙*' }, msg);
      return true;
    }
    await reactWithEmoji?.(sock, chatId, msg, '💔');
    targetSlot.hearts = Math.max(0, (Number(targetSlot.hearts) || 0) - 1);
    if (targetSlot.hearts === 0) targetSlot.eliminated = true;
    await safeSend(sock, chatId, { text: buildHeartEventBoardText(ev) }, msg);
    if (ev.started && !ev.finished) {
      const ended = await finishHeartEventIfNeeded(sock, chatId, msg, { activeGames, activeMinigameRounds, safeSend });
      if (!ended) await startRandomHeartEventRound(sock, chatId, msg, { activeGames, activeMinigameRounds, safeSend });
    }
    return true;
  }

  if (t === '.بدء الفعالية') {
    if (!isAdmin) {
      await safeSend(sock, chatId, { text: adminOnlyMessage }, msg);
      return true;
    }
    const ev = heartEvents.get(chatId);
    if (!ev || getAliveHeartParticipants(ev).length < 2) {
      await reactWithEmoji?.(sock, chatId, msg, '❌');
      await safeSend(sock, chatId, { text: '*🌙يجب وجود مشاركين على الأقل لبدء الفعالية🌙*' }, msg);
      return true;
    }
    await reactWithEmoji?.(sock, chatId, msg, '🔥');
    ev.started = true;
    ev.finished = false;
    await startRandomHeartEventRound(sock, chatId, msg, { activeGames, activeMinigameRounds, safeSend });
    return true;
  }

  return false;
}

module.exports = {
  heartEvents,
  handleHeartsEventCommand,
  isHeartEventActive,
  buildHeartEventBoardText,
  finishHeartEventIfNeeded,
  startRandomHeartEventRound
};
