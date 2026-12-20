const fs = require('fs');
const path = require('path');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const {
  BASE_DIR,
  DELETED_LOG_FILE,
  SECRET_COMMANDS_LIST,
  FOUNDER_ONLY_MESSAGE
} = require('./config');
const {
  db,
  normalizeGameText,
  isInfinitySymbol,
  normalizeId,
  getUserProfile,
  savePersistentData
} = require('./store');
const {
  getPrimarySenderJid,
  isFounderSender,
  unwrapMessage,
  getQuotedAudioMessage,
  getQuotedTextFromMessage,
  getMentionedJids
} = require('./auth');
const { transcribeAudioBufferToText, synthesizeTextToSpeechBuffer } = require('./media');

const DEFAULT_SECRET_QUESTIONS = [
  { q: 'من هو افضل شخص في حياتك', answers: ['عبير'] },
  { q: 'من هو افضل صديق في حياتك', answers: ['عبدالرحمن', 'عبد الرحمن'] },
  { q: 'ما هي بلد صديقك المفضل', answers: ['مصر'] },
  { q: 'ما هي بلد افضل شخص بحياتك', answers: ['المغرب', 'مغرب'] },
  { q: 'ما البلد الذي تريد ان تسافرها', answers: ['المغرب', 'مغرب'] },
  { q: 'ما تاريخ ميلادك', answers: ['2014/5/23', '2014-5-23', '2014/05/23', '23/5/2014'] },
  { q: 'ما اسم اول نقابة دخلتها', answers: ['هينوكامي'] },
  { q: 'ما لونك المفضل', answers: ['الاسود', 'الأسود', 'اسود', 'أسود'] },
  { q: 'كم مره ركبت طائرة', answers: ['0', 'صفر', 'ولا مره', 'ولا مرة'] },
  { q: 'ما هو اكتر شي ندمت عليه', answers: ['حب اشخاص لم يستحقو حبي', 'حب أشخاص لم يستحقوا حبي'] },
  { q: 'ما هو اكتر كائن تخشاه', answers: ['العنكبوت', 'عنكبوت'] },
  { q: 'كم عدد اخوتك', answers: ['3', 'ثلاثة', 'ثلاث', 'تلاتة', 'تلات'] },
  { q: 'ما اغنيتك المفضلة', answers: ['Moonlight', 'moonlight'] },
  { q: 'من افضل مغني اجنبي لك', answers: ['XXXTENTACION', 'xxxtentacion'] },
  { q: 'من افضل مغني عربي لك', answers: ['توليت', 'توليت '] },
  { q: 'من اول صديق عرفته', answers: ['فارس'] },
  { q: 'ما افضل نوع كيك طبخته', answers: ['كيك اوريو', 'كيك أوريو', 'اوريو', 'أوريو'] }
];

const activeSecretSessions = new Map();
const globalWinLockedChats = new Map();
const antiLinkChats = new Map();
const messageHistoryStore = new Map();
const deletedMessagesStore = new Map();

function loadDeletedMessagesFromDisk() {
  try {
    if (!fs.existsSync(DELETED_LOG_FILE)) return;
    const raw = fs.readFileSync(DELETED_LOG_FILE, 'utf8');
    if (!raw || !raw.trim()) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      for (const [chatId, list] of Object.entries(parsed)) {
        if (Array.isArray(list)) deletedMessagesStore.set(chatId, list.slice(-100));
      }
    }
  } catch (_) {}
}

function saveDeletedMessagesToDisk() {
  try {
    const obj = {};
    for (const [chatId, list] of deletedMessagesStore.entries()) {
      obj[chatId] = Array.isArray(list) ? list.slice(-100) : [];
    }
    fs.writeFileSync(DELETED_LOG_FILE, JSON.stringify(obj, null, 2), 'utf8');
  } catch (_) {}
}

loadDeletedMessagesFromDisk();

function isGlobalWinLocked(chatId) { return Boolean(globalWinLockedChats.get(chatId)); }
function setGlobalWinLocked(chatId, locked) { globalWinLockedChats.set(chatId, Boolean(locked)); }
function isAntiLinkEnabled(chatId) { return Boolean(antiLinkChats.get(chatId)); }
function setAntiLinkEnabled(chatId, enabled) { antiLinkChats.set(chatId, Boolean(enabled)); }

function containsLinkInText(rawText) {
  const s = String(rawText || '');
  return /(?:https?:\/\/|www\.|chat\.whatsapp\.com\/|whatsapp\.com\/channel\/|t\.me\/|telegram\.me\/|discord\.gg\/|youtu\.be\/|youtube\.com\/|instagram\.com\/|tiktok\.com\/|facebook\.com\/|fb\.watch\/|x\.com\/|twitter\.com\/)/i.test(s);
}

function recordIncomingMessageForDeleteLog(chatId, msg, text) {
  if (!chatId || !msg?.key?.id) return;
  const cleanText = String(text || '').trim();
  if (!cleanText) return;
  if (!messageHistoryStore.has(chatId)) messageHistoryStore.set(chatId, new Map());
  const chatMap = messageHistoryStore.get(chatId);
  chatMap.set(msg.key.id, { id: msg.key.id, text: cleanText, sender: getPrimarySenderJid(msg), ts: Date.now() });
  if (chatMap.size > 400) chatMap.delete(chatMap.keys().next().value);
}

function recordDeletedMessage(chatId, targetMsgId, fallbackText = null) {
  if (!chatId) return;
  const chatMap = messageHistoryStore.get(chatId);
  const found = targetMsgId && chatMap ? chatMap.get(targetMsgId) : null;
  const finalText = String(found?.text || fallbackText || '').trim();
  if (!finalText) return;
  if (!deletedMessagesStore.has(chatId)) deletedMessagesStore.set(chatId, []);
  const list = deletedMessagesStore.get(chatId);
  list.push({ text: finalText, ts: Date.now() });
  if (list.length > 100) deletedMessagesStore.set(chatId, list.slice(-100));
  saveDeletedMessagesToDisk();
}

function extractMentionedOrSenderTarget(msg, fallbackSenderJid) {
  const mentioned = getMentionedJids(msg);
  if (mentioned && mentioned.length > 0) return mentioned[0];
  return fallbackSenderJid;
}

function extractCommandArgsWithoutMentions(fullText, commandPrefix) {
  return fullText.slice(commandPrefix.length).replace(/@[0-9]+/g, '').trim();
}

function extractNumberBeforeMention(rawText, prefix) {
  const withoutCmd = String(rawText || '').slice(prefix.length);
  const withoutMentions = withoutCmd.replace(/@[0-9]+/g, ' ').trim();
  const match = withoutMentions.match(/\d+/);
  if (!match) return null;
  const n = Number(match[0]);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function resolveSecretRepoFilePath(requestedName) {
  const clean = String(requestedName || '').trim().replace(/^["']|["']$/g, '');
  if (!clean) return null;
  const resolved = path.resolve(BASE_DIR, clean);
  return (resolved.startsWith(BASE_DIR + path.sep) || resolved === BASE_DIR) ? resolved : null;
}

function getSecretSessionKey(chatId, senderJid) {
  return `${chatId}::${normalizeId(senderJid) || senderJid}`;
}

function getAllSecretQuestions() {
  const overrides = db.secretConfig?.overrides || {};
  const list = DEFAULT_SECRET_QUESTIONS.map((item) => {
    const key = normalizeGameText(item.q);
    return overrides[key]?.answers?.length ? { q: item.q, answers: overrides[key].answers } : item;
  });
  for (const cq of (db.secretConfig?.customQuestions || [])) {
    if (cq?.q && cq?.answers?.length) list.push(cq);
  }
  return list;
}

function expandAnswerVariants(rawAns) {
  const s = String(rawAns || '').trim();
  const numMap = { '0': ['0', 'صفر'], '1': ['1', 'واحد'], '2': ['2', 'اثنين', 'اتنين'], '3': ['3', 'ثلاثة', 'ثلاث', 'تلاتة', 'تلات'] };
  return [...new Set([s, ...(numMap[s] || [])])];
}

function isSecretAnswerCorrect(userGuess, expectedAnswers) {
  const g = normalizeGameText(userGuess);
  if (!g) return false;
  return (expectedAnswers || []).some((ans) => expandAnswerVariants(ans).some((v) => g === normalizeGameText(v)));
}

function getSavedSecretPassword() {
  const p = db?.secretConfig?.password;
  return typeof p === 'string' && p.trim() ? p.trim() : null;
}

function buildSecretQuestionSteps() {
  const steps = [];
  const p = getSavedSecretPassword();
  if (p) steps.push({ kind: 'password', prompt: '*⚠️ما هي كلمة السر⚠️*', answers: [p] });
  else for (const item of getAllSecretQuestions()) steps.push({ kind: 'question', prompt: `*⚠️${item.q}⚠️*`, answers: item.answers });
  steps.push({ kind: 'confirm_secret', prompt: '*⚠️هل انت متأكد هذا سري⚠️*', answers: ['نعم', 'لا'] });
  return steps;
}

async function sendSecretCommandsList(sock, chatId, msg, safeSend) {
  return await safeSend(sock, chatId, { text: SECRET_COMMANDS_LIST }, msg);
}

function isSecretSuiteCommand(text) {
  const t = String(text || '').trim();
  return (
    t === '.قفل الفوز' || t === '.فتح الفوز' ||
    t === '.اضافة فوز' || t.startsWith('.اضافة فوز ') ||
    t === '.خصم فوز' || t.startsWith('.خصم فوز ') ||
    t === '.اضافة ستريك' || t.startsWith('.اضافة ستريك ') ||
    t === '.خصم ستريك' || t.startsWith('.خصم ستريك ') ||
    t === '.تفعيل مانع روابط' || t === '.ايقاف مانع الروابط' ||
    t === '.المحذوفات' || t === '.تحويل' || t.startsWith('.تحويل ') ||
    t === '.ملف' || t.startsWith('.ملف ') ||
    t === '.اضافة ملف' || t.startsWith('.اضافة ملف ') ||
    t === '.ازالة ملف' || t.startsWith('.ازالة ملف ') ||
    t === '.تعديل ملف' || t.startsWith('.تعديل ملف ')
  );
}

async function executeSecretSuiteAction({ sock, chatId, msg, text, safeSend, reactWithEmoji, setAdminWinEnabled }) {
  const t = String(text || '').trim();
  if (!isSecretSuiteCommand(t)) return false;
  if (!isFounderSender(sock, msg)) {
    await reactWithEmoji?.(sock, chatId, msg, '⚠️');
    await safeSend(sock, chatId, { text: FOUNDER_ONLY_MESSAGE }, msg);
    return true;
  }
  const senderJid = getPrimarySenderJid(msg) || sock.user?.id || '';

  if (t === '.قفل الفوز') {
    await reactWithEmoji?.(sock, chatId, msg, '🔒');
    setGlobalWinLocked(chatId, true);
    setAdminWinEnabled?.(chatId, false);
    await safeSend(sock, chatId, { text: '*🌙تم قفل احتساب الفوز للكل🌙*' }, msg);
    return true;
  }
  if (t === '.فتح الفوز') {
    await reactWithEmoji?.(sock, chatId, msg, '🔓');
    setGlobalWinLocked(chatId, false);
    setAdminWinEnabled?.(chatId, true);
    await safeSend(sock, chatId, { text: '*🌙تم فتح احتساب الفوز للكل🌙*' }, msg);
    return true;
  }
  if (t === '.اضافة فوز' || t.startsWith('.اضافة فوز ')) {
    await reactWithEmoji?.(sock, chatId, msg, '🏆');
    const mentioned = getMentionedJids(msg);
    const rawArg = extractCommandArgsWithoutMentions(t, '.اضافة فوز');
    const targetJid = extractMentionedOrSenderTarget(msg, senderJid);
    const targetTag = normalizeId(targetJid) || String(targetJid || '').split('@')[0];
    const prof = getUserProfile(targetJid);
    if (isInfinitySymbol(rawArg)) {
      prof.infiniteWins = true; prof.wins = '∞'; savePersistentData();
      await safeSend(sock, chatId, { text: mentioned.length ? `*🌙تم اضافة ∞ فوز ل @${targetTag}🌙*` : '*🌙تم اضافة ∞ فوز لك🌙*', mentions: mentioned.length ? [targetJid] : [] }, msg);
      return true;
    }
    const amount = extractNumberBeforeMention(t, '.اضافة فوز') ?? 1;
    prof.infiniteWins = false; prof.wins = (isInfinitySymbol(prof.wins) ? 0 : Number(prof.wins || 0)) + amount; savePersistentData();
    await safeSend(sock, chatId, { text: mentioned.length ? `*🌙تم اضافة ${amount} فوز ل @${targetTag}🌙*` : `*🌙تم اضافة ${amount} فوز لك🌙*`, mentions: mentioned.length ? [targetJid] : [] }, msg);
    return true;
  }
  if (t === '.خصم فوز' || t.startsWith('.خصم فوز ')) {
    await reactWithEmoji?.(sock, chatId, msg, '🏆');
    const mentioned = getMentionedJids(msg);
    const rawArg = extractCommandArgsWithoutMentions(t, '.خصم فوز');
    const targetJid = extractMentionedOrSenderTarget(msg, senderJid);
    const targetTag = normalizeId(targetJid) || String(targetJid || '').split('@')[0];
    const prof = getUserProfile(targetJid);
    if (isInfinitySymbol(rawArg)) {
      prof.infiniteWins = false; prof.wins = 0; savePersistentData();
      await safeSend(sock, chatId, { text: mentioned.length ? `*🌙تم تصفير فوز @${targetTag}🌙*` : '*🌙تم تصفير فوزك🌙*', mentions: mentioned.length ? [targetJid] : [] }, msg);
      return true;
    }
    const amount = extractNumberBeforeMention(t, '.خصم فوز') ?? 1;
    prof.infiniteWins = false; prof.wins = Math.max(0, (isInfinitySymbol(prof.wins) ? 0 : Number(prof.wins || 0)) - amount); savePersistentData();
    await safeSend(sock, chatId, { text: mentioned.length ? `*🌙تم خصم ${amount} فوز من @${targetTag}🌙*` : `*🌙تم خصم ${amount} فوز منك🌙*`, mentions: mentioned.length ? [targetJid] : [] }, msg);
    return true;
  }
  if (t === '.اضافة ستريك' || t.startsWith('.اضافة ستريك ')) {
    await reactWithEmoji?.(sock, chatId, msg, '🔥');
    const mentioned = getMentionedJids(msg);
    const rawArg = extractCommandArgsWithoutMentions(t, '.اضافة ستريك');
    const targetJid = extractMentionedOrSenderTarget(msg, senderJid);
    const targetTag = normalizeId(targetJid) || String(targetJid || '').split('@')[0];
    const prof = getUserProfile(targetJid);
    if (isInfinitySymbol(rawArg)) {
      prof.infiniteStreak = true; prof.streak = '∞'; savePersistentData();
      await safeSend(sock, chatId, { text: mentioned.length ? `*🌙تم اضافة ∞ ستريك ل @${targetTag}🌙*` : '*🌙تم اضافة ∞ ستريك لك🌙*', mentions: mentioned.length ? [targetJid] : [] }, msg);
      return true;
    }
    const amount = extractNumberBeforeMention(t, '.اضافة ستريك') ?? 1;
    prof.infiniteStreak = false; prof.streak = (isInfinitySymbol(prof.streak) ? 0 : Number(prof.streak || 0)) + amount; savePersistentData();
    await safeSend(sock, chatId, { text: mentioned.length ? `*🌙تم اضافة ${amount} ستريك ل @${targetTag}🌙*` : `*🌙تم اضافة ${amount} ستريك لك🌙*`, mentions: mentioned.length ? [targetJid] : [] }, msg);
    return true;
  }
  if (t === '.خصم ستريك' || t.startsWith('.خصم ستريك ')) {
    await reactWithEmoji?.(sock, chatId, msg, '🔥');
    const mentioned = getMentionedJids(msg);
    const rawArg = extractCommandArgsWithoutMentions(t, '.خصم ستريك');
    const targetJid = extractMentionedOrSenderTarget(msg, senderJid);
    const targetTag = normalizeId(targetJid) || String(targetJid || '').split('@')[0];
    const prof = getUserProfile(targetJid);
    if (isInfinitySymbol(rawArg)) {
      prof.infiniteStreak = false; prof.streak = 0; savePersistentData();
      await safeSend(sock, chatId, { text: mentioned.length ? `*🌙تم تصفير ستريك @${targetTag}🌙*` : '*🌙تم تصفير ستريكك🌙*', mentions: mentioned.length ? [targetJid] : [] }, msg);
      return true;
    }
    const amount = extractNumberBeforeMention(t, '.خصم ستريك') ?? 1;
    prof.infiniteStreak = false; prof.streak = Math.max(0, (isInfinitySymbol(prof.streak) ? 0 : Number(prof.streak || 0)) - amount); savePersistentData();
    await safeSend(sock, chatId, { text: mentioned.length ? `*🌙تم خصم ${amount} ستريك من @${targetTag}🌙*` : `*🌙تم خصم ${amount} ستريك منك🌙*`, mentions: mentioned.length ? [targetJid] : [] }, msg);
    return true;
  }
  if (t === '.تفعيل مانع روابط') {
    await reactWithEmoji?.(sock, chatId, msg, '⛓️');
    setAntiLinkEnabled(chatId, true);
    await safeSend(sock, chatId, { text: '*🌙تم تفعيل مانع الروابط🌙*' }, msg);
    return true;
  }
  if (t === '.ايقاف مانع الروابط') {
    await reactWithEmoji?.(sock, chatId, msg, '⛓️‍💥');
    setAntiLinkEnabled(chatId, false);
    await safeSend(sock, chatId, { text: '*🌙تم ايقاف مانع الروابط🌙*' }, msg);
    return true;
  }
  if (t === '.المحذوفات') {
    await reactWithEmoji?.(sock, chatId, msg, '🗑');
    const list = Array.isArray(deletedMessagesStore.get(chatId)) ? deletedMessagesStore.get(chatId).slice(-100) : [];
    await safeSend(sock, chatId, {
      text: ['*🌙Lunar Deleted🌙*', ...(list.length ? list.map((i) => `*🌙${String(i?.text || '').replace(/\*/g, '')}🌙*`) : ['*🌙لا توجد رسائل محذوفة مسجلة بعد🌙*']), '*🌙Lunar Deleted🌙*'].join('\n')
    }, msg);
    return true;
  }
  if (t === '.تحويل' || t.startsWith('.تحويل ')) {
    await reactWithEmoji?.(sock, chatId, msg, '🔄');
    const arg = t.slice('.تحويل'.length).trim();
    const quotedAudio = getQuotedAudioMessage(msg);
    const quotedTxt = getQuotedTextFromMessage(msg);
    if (quotedAudio || arg === 'صوت' || arg.startsWith('صوت')) {
      const audioObj = quotedAudio || (unwrapMessage(msg?.message)?.audioMessage || null);
      if (!audioObj) { await safeSend(sock, chatId, { text: '*🌙قم بالرد على رسالة صوتية لتحويلها إلى نص🌙*' }, msg); return true; }
      const stream = await downloadContentFromMessage(audioObj, 'audio');
      const chunks = [];
      for await (const c of stream) chunks.push(c);
      const transcript = await transcribeAudioBufferToText(Buffer.concat(chunks), audioObj.mimetype);
      await safeSend(sock, chatId, { text: transcript ? `*🌙${transcript}🌙*` : '*🌙تعذر تفريغ الصوت إلى نص حالياً🌙*' }, msg);
      return true;
    }
    const textToConvert = (arg && arg !== 'نص' ? arg.replace(/^نص\s*/i, '').trim() : '') || quotedTxt;
    if (!textToConvert) { await safeSend(sock, chatId, { text: '*🌙اكتب النص بعد .تحويل أو رد على نص🌙*' }, msg); return true; }
    const tts = await synthesizeTextToSpeechBuffer(textToConvert);
    if (tts?.buf) await safeSend(sock, chatId, { audio: tts.buf, mimetype: tts.mimetype, ptt: true }, msg);
    return true;
  }
  if (t === '.ملف' || t.startsWith('.ملف ')) {
    const fileName = t.slice('.ملف'.length).trim();
    const targetPath = resolveSecretRepoFilePath(fileName);
    if (!fileName || !targetPath || !fs.existsSync(targetPath)) {
      await reactWithEmoji?.(sock, chatId, msg, '❌');
      await safeSend(sock, chatId, { text: '*🌙هذا الملف غير موجود🌙*' }, msg);
      return true;
    }
    await reactWithEmoji?.(sock, chatId, msg, '⚠️');
    const fileBuf = fs.readFileSync(targetPath);
    if (fileBuf.length > 15000) await safeSend(sock, chatId, { document: fileBuf, fileName: path.basename(targetPath), mimetype: 'text/javascript' }, msg);
    else await safeSend(sock, chatId, { text: fileBuf.toString('utf8') }, msg);
    return true;
  }
  return false;
}

async function handleFounderSecretCommands({ sock, chatId, msg, text, safeSend, reactWithEmoji, setAdminWinEnabled }) {
  if (await executeSecretSuiteAction({ sock, chatId, msg, text, safeSend, reactWithEmoji, setAdminWinEnabled })) return true;
  const isSecretCmd = (
    text === '.سيكرت' || text === '.سكريت' ||
    text.startsWith('.تعيين باس') || text === '.ازالة الباس' ||
    text.startsWith('.تعيين اجابة') || text.startsWith('.تعيين سؤال') ||
    text.startsWith('.ازالة سؤال') || text.startsWith('.إزالة سؤال')
  );
  if (!isSecretCmd) return false;
  if (!isFounderSender(sock, msg)) {
    await reactWithEmoji?.(sock, chatId, msg, '⚠️');
    await safeSend(sock, chatId, { text: FOUNDER_ONLY_MESSAGE }, msg);
    return true;
  }
  await reactWithEmoji?.(sock, chatId, msg, '⚠️');
  if (text.startsWith('.تعيين باس')) {
    const newPass = text.slice('.تعيين باس'.length).trim();
    if (!newPass) { await safeSend(sock, chatId, { text: '*⚠️اكتب الباس بعد الأمر⚠️*' }, msg); return true; }
    db.secretConfig.password = newPass; savePersistentData();
    await safeSend(sock, chatId, { text: `*⚠️تم حفظ الباس: ${newPass}⚠️*` }, msg);
    return true;
  }
  if (text === '.ازالة الباس') {
    db.secretConfig.password = null; savePersistentData();
    await safeSend(sock, chatId, { text: '*⚠️تم حذف الباسورد⚠️*' }, msg);
    return true;
  }
  const sessionKey = getSecretSessionKey(chatId, getPrimarySenderJid(msg));
  const promptMsg = await safeSend(sock, chatId, { text: '*⚠️هل انت متأكد من فتح الاوامر⚠️*\n*⚠️الاوامر هذه اخطر اوامر موجودة⚠️*' }, msg);
  activeSecretSessions.set(sessionKey, {
    stage: 'confirm_open',
    stepIndex: 0,
    steps: [],
    lastPromptId: promptMsg?.key?.id || null,
    startedAt: Date.now()
  });
  return true;
}

async function handleActiveSecretSessionReply({ sock, chatId, msg, text, safeSend, reactWithEmoji }) {
  const sessionKey = getSecretSessionKey(chatId, getPrimarySenderJid(msg));
  const session = activeSecretSessions.get(sessionKey);
  if (!session || !isFounderSender(sock, msg)) return false;
  const trimmed = String(text || '').trim();
  if (!trimmed || trimmed.startsWith('.')) return false;

  if (session.stage === 'confirm_open') {
    if (trimmed === 'نعم') {
      await reactWithEmoji?.(sock, chatId, msg, '✅');
      const steps = buildSecretQuestionSteps();
      session.stage = 'questions'; session.steps = steps; session.stepIndex = 0;
      await safeSend(sock, chatId, { text: steps[0].prompt }, msg);
      return true;
    }
    await reactWithEmoji?.(sock, chatId, msg, '❌');
    activeSecretSessions.delete(sessionKey);
    return true;
  }

  if (session.stage === 'questions') {
    const currentStep = session.steps[session.stepIndex];
    if (!currentStep) { activeSecretSessions.delete(sessionKey); return true; }
    if (currentStep.kind === 'confirm_secret') {
      if (trimmed === 'نعم') {
        await reactWithEmoji?.(sock, chatId, msg, '✅');
        activeSecretSessions.delete(sessionKey);
        await sendSecretCommandsList(sock, chatId, msg, safeSend);
        return true;
      }
      await reactWithEmoji?.(sock, chatId, msg, '❌');
      activeSecretSessions.delete(sessionKey);
      return true;
    }
    const ok = currentStep.kind === 'password' ? trimmed === currentStep.answers[0] : isSecretAnswerCorrect(trimmed, currentStep.answers);
    if (!ok) {
      await reactWithEmoji?.(sock, chatId, msg, '❌');
      activeSecretSessions.delete(sessionKey);
      return true;
    }
    await reactWithEmoji?.(sock, chatId, msg, '✅');
    session.stepIndex += 1;
    if (session.stepIndex >= session.steps.length) {
      activeSecretSessions.delete(sessionKey);
      await sendSecretCommandsList(sock, chatId, msg, safeSend);
      return true;
    }
    await safeSend(sock, chatId, { text: session.steps[session.stepIndex].prompt }, msg);
    return true;
  }
  return false;
}

module.exports = {
  activeSecretSessions,
  isGlobalWinLocked,
  setGlobalWinLocked,
  isAntiLinkEnabled,
  setAntiLinkEnabled,
  containsLinkInText,
  recordIncomingMessageForDeleteLog,
  recordDeletedMessage,
  executeSecretSuiteAction,
  handleFounderSecretCommands,
  handleActiveSecretSessionReply
};
