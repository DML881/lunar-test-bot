const { getUserKey } = require('./store');

const activeSwitchSessions = new Map();

function getSwitchSessionKey(chatId, senderJid) {
  return String(chatId || '') + '::' + String(getUserKey(senderJid) || senderJid || '');
}

function openSwitchSession(chatId, senderJid) {
  const s = { active: true, sessionName: null, messages: [] };
  activeSwitchSessions.set(getSwitchSessionKey(chatId, senderJid), s);
  return s;
}

function closeSwitchSession(chatId, senderJid) {
  activeSwitchSessions.delete(getSwitchSessionKey(chatId, senderJid));
}

function getActiveSwitchSession(chatId, senderJid) {
  return activeSwitchSessions.get(getSwitchSessionKey(chatId, senderJid)) || null;
}

async function fetchAiResponseText(promptText, historyText, timeoutMs) {
  const plainPrompt = String(promptText || '').trim();
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (!apiKey || !apiKey.startsWith('AIza')) return null;

  const systemPrompt = [
    'اسمك لونار (Lunar) وصانعك ومطورك هو DML فقط، ولا تذكر Google أو جوجل أو أي شركة أخرى أبداً.',
    'تحدث بالعربية الطبيعية الودودة والمباشرة كأنك تتكلم في شات حقيقي.',
    'ممنوع تماماً كتابة أكواد برمجية أو أوامر تقنية إلا إذا طلب المستخدم ذلك صراحة.'
  ].join(' ');

  const fullUserText = historyText
    ? 'سياق سابق:\n' + historyText + '\n\nرسالة المستخدم:\n' + plainPrompt
    : plainPrompt;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs || 8000);
    const res = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' +
        encodeURIComponent(apiKey),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: fullUserText }] }]
        }),
        signal: controller.signal
      }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    return (
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('')
        .trim() || null
    );
  } catch (_) {
    return null;
  }
}

function enforceLunarIdentityText(text) {
  return String(text || '')
    .replace(/(?:من\s*)?فريق\s*Google/gi, 'DML')
    .replace(/Google/gi, 'DML')
    .replace(/جوجل/g, 'DML')
    .replace(/ChatGPT/gi, 'Lunar-AI')
    .replace(/OpenAI/gi, 'DML');
}

async function generateLunarAiReply(promptText, senderJid, chatId) {
  const cleanPrompt = String(promptText || '').trim();
  const session = getActiveSwitchSession(chatId, senderJid);
  const recent = session && Array.isArray(session.messages) ? session.messages.slice(-8) : [];
  const historyText = recent
    .map((m) => (m.role === 'user' ? 'المستخدم: ' : 'المساعد: ') + m.content)
    .join('\n');

  if (session) {
    session.messages.push({ role: 'user', content: cleanPrompt, at: Date.now() });
    if (session.messages.length > 40) session.messages = session.messages.slice(-40);
  }

  let replyBody = await fetchAiResponseText(cleanPrompt, historyText, 7500);
  if (!replyBody) replyBody = 'أهلاً بك، أنا لونار معك في الشات. كيف أقدر أساعدك اليوم؟';
  replyBody = enforceLunarIdentityText(replyBody);

  if (session) {
    session.messages.push({ role: 'assistant', content: replyBody, at: Date.now() });
    if (session.messages.length > 40) session.messages = session.messages.slice(-40);
  }
  return '[Lunar-AI] ' + replyBody;
}

function isAiModeEnabled(profile, chatId, senderJid) {
  if (chatId && senderJid) return Boolean(getActiveSwitchSession(chatId, senderJid)?.active);
  return Boolean(profile && profile.aiModeActive);
}

module.exports = {
  activeSwitchSessions,
  getSwitchSessionKey,
  openSwitchSession,
  closeSwitchSession,
  getActiveSwitchSession,
  fetchAiResponseText,
  enforceLunarIdentityText,
  generateLunarAiReply,
  isAiModeEnabled
};
