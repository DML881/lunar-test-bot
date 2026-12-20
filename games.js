const {
  NEW_LUNAR_GAMES_LIST,
  WIN_MESSAGE,
  GAMES_BANNED_MESSAGE,
  MAX_GAME_ATTEMPTS
} = require('./config');
const {
  normalizeGameText,
  isInfinitySymbol,
  toBigIntSafe,
  getUserKey,
  isUserInfiniteMoney,
  getStrictConfiguredMode,
  getUserProfile,
  savePersistentData
} = require('./store');
const { getPrimarySenderJid, isAuthorizedMod } = require('./auth');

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
  { q: 'ما هو الشيء الذي له عين واحدة ولا يرى؟', a: ['الإبرة', 'الابرة', 'إبرة', 'ابرة'] },
  { q: 'ما هو الشيء الذي كلما أخذت منه كَبُر؟', a: ['الحفرة', 'حفرة'] },
  { q: 'ما هو الشيء الذي يصعد ولا ينزل أبدًا؟', a: ['العمر', 'عمر'] },
  { q: 'ما هو الشيء الذي له أسنان ولا يعض؟', a: ['المشط', 'مشط'] },
  { q: 'ما هو الشيء الذي يمشي بلا رجلين ويدخل الأذن؟', a: ['الصوت', 'صوت'] },
  { q: 'ما هو الشيء الذي أمامك دائمًا ولا تراه؟', a: ['أنفك', 'انفك', 'الأنف', 'الانف', 'أنفي', 'انفي'] },
  { q: 'ما هو الشيء الذي ينكسر بمجرد أن تنطق باسمه؟', a: ['الصمت', 'صمت'] },
  { q: 'ما هو الشيء الذي له أربع أرجل ولا يمشي؟', a: ['الكرسي', 'كرسي'] },
  { q: 'ما هو الشيء الذي في وسط السماء؟', a: ['حرف الميم', 'الميم', 'ميم'] },
  { q: 'ما هو الشيء الذي تستطيع أن تمسكه دون أن تلمسه؟', a: ['أنفاسك', 'انفاسك', 'النفس', 'نفسك', 'أنفاسي', 'انفاسي'] }
];

const LUNAR_QUOTES = [
  'لا تحكم على الكتاب من غلافه',
  'انا اعيش حياتي كما اريد وانتا راقب لعلك تستفيد',
  'نافق تجد الف مرافق قل الحقيقة ينقلبو عليك في دقيقة',
  'البعض يريد منك ولا يريدك انت والبعض يريدك انت ولا يريد منك',
  'اشخاص يحبونك وقت الفراغ واشخاص يتفرغون لحبك',
  'الابواب المغلقة امامك ولو علمت ما خلفها لشكرت ﷲ كثيرا على إغلاقها',
  'الوصول يحتاج الي ثبات  اكثر مما يحتاج السرعة'
];

const activeGames = new Map();
const activeMinigameRounds = new Map();

function formatSpaced(word) {
  return [...word].join(' ');
}

function awardLunarCoinsToWinner(winnerJid, amount = 5) {
  try {
    const prof = getUserProfile(winnerJid);
    if (!isUserInfiniteMoney(prof)) prof.money = (toBigIntSafe(prof.money) + BigInt(amount)).toString();
    if (!prof.infiniteWins && !isInfinitySymbol(prof.wins)) prof.wins = Number(prof.wins || 0) + 1;
    savePersistentData();
  } catch (_) {}
}

function buildGameWinMessage(winnerJid, answerText, gameLabel) {
  return [
    WIN_MESSAGE,
    '*🌙الفائز: @' + String(winnerJid || '').split('@')[0] + '🌙*',
    '*🌙الاجابة: ' + answerText + '🌙*',
    '*🌙اللعبة: ' + gameLabel + '🌙*',
    '*🌙ربحت: 5LC🌙*'
  ].join('\n');
}

function getUserAttemptKey(senderJid) {
  return getUserKey(senderJid) || String(senderJid || '').trim();
}

function recordWrongGameAttempt(round, senderJid) {
  if (!(round.attempts instanceof Map)) round.attempts = new Map();
  const key = getUserAttemptKey(senderJid);
  const used = Number(round.attempts.get(key) || 0) + 1;
  round.attempts.set(key, used);
  const left = Math.max(0, MAX_GAME_ATTEMPTS - used);
  return { left, exhausted: left === 0 };
}

function hasExhaustedAttempts(round, senderJid) {
  return Number(round?.attempts?.get(getUserAttemptKey(senderJid)) || 0) >= MAX_GAME_ATTEMPTS;
}

async function checkAndHandleGameWinner({
  sock, chatId, msg, senderJid, rawText, isFromMe = false,
  canPlayGamesInChat, shouldCountWinForSender, safeSend, reactWithEmoji
}) {
  const round = activeMinigameRounds.get(chatId);
  if (!round) return false;
  const cleanMsg = String(rawText || '').trim();
  if (!cleanMsg || cleanMsg.startsWith('.') || !canPlayGamesInChat(chatId, msg, isFromMe, sock)) return false;
  if (hasExhaustedAttempts(round, senderJid)) return false;

  let isMatch = false;
  let displayAnswer = '';
  let gameLabel = '';
  if (round.type === 'typing') {
    isMatch = cleanMsg === round.target || normalizeGameText(cleanMsg) === normalizeGameText(round.target);
    displayAnswer = round.target;
    gameLabel = 'كتابة';
  } else if (round.type === 'riddle') {
    const m = round.answers.find(
      (a) => normalizeGameText(cleanMsg) === normalizeGameText(a) || normalizeGameText(cleanMsg).includes(normalizeGameText(a))
    );
    if (m) {
      isMatch = true;
      displayAnswer = round.displayAnswer || m;
      gameLabel = 'سؤال';
    }
  }

  if (!isMatch) {
    await reactWithEmoji?.(sock, chatId, msg, '❌');
    const { left, exhausted } = recordWrongGameAttempt(round, senderJid);
    await safeSend(sock, chatId, { text: exhausted ? '*🌙لقد خسرت وانتهت فرصك🌙*' : `*🌙فاضل لك ${left} فرصة🌙*` }, msg);
    return true;
  }

  await reactWithEmoji?.(sock, chatId, msg, '✅');
  activeMinigameRounds.delete(chatId);
  if (shouldCountWinForSender(chatId, msg, isFromMe, sock)) {
    awardLunarCoinsToWinner(senderJid, 5);
    await safeSend(sock, chatId, { text: buildGameWinMessage(senderJid, displayAnswer, gameLabel), mentions: [senderJid] }, msg);
  } else {
    await safeSend(sock, chatId, { text: `${WIN_MESSAGE}\n*🌙الإجابة: ${displayAnswer}🌙*` }, msg);
  }
  return true;
}

async function handleLunarExtraGameCommands({
  sock, chatId, msg, text, isFromMe = false,
  canPlayGamesInChat, safeSend, reactWithEmoji
}) {
  const isGuild = getStrictConfiguredMode(chatId) === 'guild';
  if (text === '.العاب' || text === '.ألعاب') {
    if (isGuild) await reactWithEmoji?.(sock, chatId, msg, '🎮');
    await safeSend(sock, chatId, { text: NEW_LUNAR_GAMES_LIST }, msg);
    return true;
  }
  if (text === '.شرح' || text.startsWith('.شرح ')) {
    if (isGuild) await reactWithEmoji?.(sock, chatId, msg, '📖');
    await safeSend(sock, chatId, { text: '*🌙شرح الالعاب: تفكيك، تركيب، اعلام، سؤال، كتابة🌙*' }, msg);
    return true;
  }
  if (text === '.كتابة') {
    if (isGuild) await reactWithEmoji?.(sock, chatId, msg, '⌨️');
    if (!canPlayGamesInChat(chatId, msg, isFromMe, sock)) {
      await safeSend(sock, chatId, { text: GAMES_BANNED_MESSAGE }, msg);
      return true;
    }
    const quote = LUNAR_QUOTES[Math.floor(Math.random() * LUNAR_QUOTES.length)];
    activeMinigameRounds.set(chatId, { type: 'typing', target: quote, attempts: new Map(), startedAt: Date.now() });
    await safeSend(sock, chatId, { text: '*🌙اكتب الجملة🌙*\n*🌙' + quote + '🌙*' }, msg);
    return true;
  }
  if (text === '.سؤال') {
    if (isGuild) await reactWithEmoji?.(sock, chatId, msg, '❓');
    if (!canPlayGamesInChat(chatId, msg, isFromMe, sock)) {
      await safeSend(sock, chatId, { text: GAMES_BANNED_MESSAGE }, msg);
      return true;
    }
    const riddle = LUNAR_RIDDLES[Math.floor(Math.random() * LUNAR_RIDDLES.length)];
    activeMinigameRounds.set(chatId, { type: 'riddle', answers: riddle.a, displayAnswer: riddle.a[0], attempts: new Map(), startedAt: Date.now() });
    await safeSend(sock, chatId, { text: '*🌙ما هي الاجابة🌙*\n*🌙' + riddle.q + '🌙*' }, msg);
    return true;
  }
  return false;
}

async function handleBasicGameCommands({
  sock, chatId, msg, text, isFromMe = false, isStrictAdmin,
  canPlayGamesInChat, shouldCountWinForSender, safeSend, reactWithEmoji
}) {
  if (activeGames.has(chatId)) {
    const game = activeGames.get(chatId);
    const senderJid = getPrimarySenderJid(msg) || sock.user?.id || '';
    if (canPlayGamesInChat(chatId, msg, isFromMe, sock) && (!game.onlyAdmin || isStrictAdmin)) {
      if (hasExhaustedAttempts(game, senderJid)) return true;
      if (text === game.answer || normalizeGameText(text) === normalizeGameText(game.answer)) {
        await reactWithEmoji?.(sock, chatId, msg, '✅');
        activeGames.delete(chatId);
        if (shouldCountWinForSender(chatId, msg, isFromMe, sock)) {
          awardLunarCoinsToWinner(senderJid, 5);
          await safeSend(sock, chatId, { text: buildGameWinMessage(senderJid, game.answer, game.label || 'لعبة'), mentions: [senderJid] }, msg);
        } else {
          await safeSend(sock, chatId, { text: `${WIN_MESSAGE}\n*🌙الإجابة: ${game.answer}🌙*` }, msg);
        }
        return true;
      }
      await reactWithEmoji?.(sock, chatId, msg, '❌');
      const { left, exhausted } = recordWrongGameAttempt(game, senderJid);
      await safeSend(sock, chatId, { text: exhausted ? '*🌙لقد خسرت وانتهت فرصك🌙*' : `*🌙فاضل لك ${left} فرصة🌙*` }, msg);
      return true;
    }
  }

  if (text === '.تفكيك') {
    if (!canPlayGamesInChat(chatId, msg, isFromMe, sock)) {
      await safeSend(sock, chatId, { text: GAMES_BANNED_MESSAGE }, msg);
      return true;
    }
    const chosen = characters[Math.floor(Math.random() * characters.length)];
    activeGames.set(chatId, { type: 'tafkik', label: 'تفكيك', answer: formatSpaced(chosen), attempts: new Map(), onlyAdmin: false });
    await safeSend(sock, chatId, { text: `*🌙فكك الكلمة🌙*\n*🌙${chosen}🌙*` }, msg);
    return true;
  }

  if (text === '.تركيب') {
    if (!canPlayGamesInChat(chatId, msg, isFromMe, sock)) {
      await safeSend(sock, chatId, { text: GAMES_BANNED_MESSAGE }, msg);
      return true;
    }
    const chosen = characters[Math.floor(Math.random() * characters.length)];
    activeGames.set(chatId, { type: 'tarkib', label: 'تركيب', answer: chosen, attempts: new Map(), onlyAdmin: false });
    await safeSend(sock, chatId, { text: `*🌙ركب الكلمة🌙*\n*🌙${formatSpaced(chosen)}🌙*` }, msg);
    return true;
  }

  if (text === '.اعلام') {
    if (!canPlayGamesInChat(chatId, msg, isFromMe, sock)) {
      await safeSend(sock, chatId, { text: GAMES_BANNED_MESSAGE }, msg);
      return true;
    }
    const chosenFlag = flagsList[Math.floor(Math.random() * flagsList.length)];
    activeGames.set(chatId, { type: 'flag', label: 'اعلام', answer: chosenFlag.name, attempts: new Map(), onlyAdmin: false });
    await safeSend(sock, chatId, { text: `*🌙ما هو هذا العلم🌙*\n*🌙${chosenFlag.flag}🌙*` }, msg);
    return true;
  }

  return false;
}

module.exports = {
  characters,
  flagsList,
  LUNAR_RIDDLES,
  LUNAR_QUOTES,
  activeGames,
  activeMinigameRounds,
  formatSpaced,
  awardLunarCoinsToWinner,
  buildGameWinMessage,
  recordWrongGameAttempt,
  hasExhaustedAttempts,
  checkAndHandleGameWinner,
  handleLunarExtraGameCommands,
  handleBasicGameCommands
};
