hereconst fs = require("fs");
const path = require("path");

let baileysButtons = null;
try {
  baileysButtons = require("baileys-buttons");
} catch {
  baileysButtons = null;
}

const DATA_FILE = path.join(__dirname, "marid_memory.json");
const SESSION_TTL_MS = 15 * 60 * 1000;
const MAX_QUESTIONS = 60;

const sessions = new Map();
const pendingCorrections = new Map();

const QUESTIONS = [
  // 1-12: النوع والهوية الأساسية
  { key: "isReal", text: "هل الشخصية حقيقية (موجودة في الواقع)؟" },
  { key: "isMale", text: "هل الشخصية ذكر؟" },
  { key: "isAnime", text: "هل الشخصية من الأنمي أو المانغا؟" },
  { key: "isGame", text: "هل الشخصية من ألعاب الفيديو؟" },
  { key: "isMovie", text: "هل الشخصية من فيلم سينمائي؟" },
  { key: "isSeries", text: "هل الشخصية من مسلسل أو دراما؟" },
  { key: "isCartoon", text: "هل الشخصية من كرتون أو رسوم متحركة؟" },
  { key: "isComic", text: "هل الشخصية من كوميكس (مارفل / دي سي)؟" },
  { key: "isBookOrNovel", text: "هل الشخصية من كتاب أو رواية أو مانوا؟" },
  { key: "isYouTuberOrStreamer", text: "هل الشخصية صانع محتوى أو يوتيوبر أو ستريمر؟" },
  { key: "isMythOrLegend", text: "هل الشخصية أسطورية أو خرافية أو ميثولوجية؟" },
  { key: "isFamousArab", text: "هل الشخصية مشهورة في العالم العربي؟" },

  // 13-24: العمر والمظهر والجسد
  { key: "isAdult", text: "هل الشخصية بالغة أو راشدة؟" },
  { key: "isChildOrTeen", text: "هل الشخصية طفل أو مراهق؟" },
  { key: "isHuman", text: "هل الشخصية بشرية؟" },
  { key: "isAnimalOrMonster", text: "هل الشخصية حيوان أو وحش أو كائن فضائي؟" },
  { key: "wearsMaskOrGlasses", text: "هل ترتدي الشخصية قناعاً أو نظارات؟" },
  { key: "wearsHatOrCrown", text: "هل ترتدي الشخصية قبعة أو تاجاً أو غطاء رأس؟" },
  { key: "isWhiteOrLightHair", text: "هل شعر الشخصية أبيض أو فضي أو أشقر؟" },
  { key: "isDarkHair", text: "هل شعر الشخصية أسود أو بني غامق؟" },
  { key: "isBald", text: "هل الشخصية صلعاء؟" },
  { key: "hasFacialHair", text: "هل لدى الشخصية لحية أو شارب؟" },
  { key: "isTallOrMuscular", text: "هل الشخصية طويلة أو ذات بنية عضلية؟" },
  { key: "hasScarsOrTattoos", text: "هل لدى الشخصية ندوب أو وشم مميز؟" },

  // 25-36: الدور والقدرات والقتال
  { key: "isVillain", text: "هل الشخصية شريرة أو خصم رئيسي؟" },
  { key: "isHero", text: "هل الشخصية بطل أو منقذ؟" },
  { key: "isAntiHero", text: "هل الشخصية مضادة للبطولة (رمادية)؟" },
  { key: "hasPowers", text: "هل تمتلك الشخصية قوى خارقة أو قدرات خاصة؟" },
  { key: "usesMagic", text: "هل تستخدم الشخصية السحر أو اللعنات أو الطاقة الروحية؟" },
  { key: "isSwordOrWeapon", text: "هل تستخدم الشخصية سيفاً أو سلاحاً معروفاً؟" },
  { key: "usesGunsOrTech", text: "هل تعتمد الشخصية على الأسلحة النارية أو التكنولوجيا؟" },
  { key: "isLeaderOrCaptain", text: "هل الشخصية قائد أو كابتن أو زعيم؟" },
  { key: "isFighterOrMartial", text: "هل الشخصية مقاتلة أو خبيرة فنون قتالية؟" },
  { key: "isRoyalOrNoble", text: "هل الشخصية من العائلة المالكة أو النبلاء؟" },
  { key: "isGodOrImmortal", text: "هل الشخصية إله أو كائن خالد؟" },
  { key: "isSidekickOrCompanion", text: "هل الشخصية مساعد أو رفيق للبطل؟" },

  // 37-48: الخلفية والعمل والمكانة
  { key: "isAlive", text: "هل الشخصية لا تزال على قيد الحياة (أو لم تمت في القصة)؟" },
  { key: "isHistorical", text: "هل الشخصية تاريخية أو قديمة؟" },
  { key: "isAthleteOrPlayer", text: "هل الشخصية رياضي أو لاعب كرة قدم؟" },
  { key: "isSingerOrActor", text: "هل الشخصية مغني أو ممثل؟" },
  { key: "isPoliticianOrLeader", text: "هل الشخصية سياسي أو حاكم أو رئيس؟" },
  { key: "isScientistOrGenius", text: "هل الشخصية عالم أو عبقري أو مخترع؟" },
  { key: "isPirateOrOutlaw", text: "هل الشخصية قرصان أو خارج عن القانون؟" },
  { key: "isNinjaOrAssassin", text: "هل الشخصية نينجا أو قاتل مأجور؟" },
  { key: "isSoldierOrPolice", text: "هل الشخصية جندي أو ضابط أو شرطي؟" },
  { key: "isStudentOrSchool", text: "هل الشخصية طالب أو مرتبطة بالمدرسة؟" },
  { key: "isJapaneseOrigin", text: "هل أصل الشخصية أو عملها ياباني؟" },
  { key: "isAmericanOrigin", text: "هل أصل الشخصية أو عملها أمريكي؟" },

  // 49-60: تفاصيل إضافية دقيقة (أسلوب أكيناتور)
  { key: "hasSignatureColor", text: "هل ترتبط الشخصية بلون مميز (أحمر، أزرق، أسود، ذهبي)؟" },
  { key: "hasCatchphrase", text: "هل للشخصية جملة أو ضحكة أو عبارة مشهورة؟" },
  { key: "hasPetOrMount", text: "هل تملك الشخصية حيواناً أليفاً أو مركبة مميزة؟" },
  { key: "isComedyOrFunny", text: "هل الشخصية كوميدية أو ساخرة؟" },
  { key: "isTragicOrDark", text: "هل قصة الشخصية مأساوية أو سوداوية؟" },
  { key: "hasFamilyRelation", text: "هل للشخصية علاقة عائلية محورية في القصة؟" },
  { key: "isMainProtagonist", text: "هل الشخصية هي البطل الرئيسي لعملها؟" },
  { key: "isMaskedIdentity", text: "هل تخفي الشخصية هويتها الحقيقية؟" },
  { key: "canFlyOrTeleport", text: "هل تستطيع الشخصية الطيران أو الانتقال الآني؟" },
  { key: "wearsArmor", text: "هل ترتدي الشخصية درعاً كاملاً؟" },
  { key: "isFamousIn2020s", text: "هل ما زالت الشخصية مشهورة جداً مؤخراً؟" },
  { key: "isSingleName", text: "هل تُعرف الشخصية باسم واحد غالباً؟" }
];

const ANSWER_MAP = {
  yes: { label: "نعم", weight: 1.0 },
  no: { label: "لا", weight: -1.0 },
  probably: { label: "من الممكن", weight: 0.5 },
  probably_not: { label: "الظاهر لا", weight: -0.5 },
  unknown: { label: "انا لا اعلم", weight: 0.0 }
};

function cleanId(id = "") {
  return String(id).split("@")[0].split(":")[0].replace(/\D/g, "");
}

function loadMemory() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      const init = { characters: [] };
      fs.writeFileSync(DATA_FILE, JSON.stringify(init, null, 2), "utf8");
      return init;
    }
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    if (!Array.isArray(raw.characters)) raw.characters = [];
    return raw;
  } catch {
    return { characters: [] };
  }
}

function saveMemory(mem) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(mem, null, 2), "utf8");
}

function normalizeText(str = "") {
  return String(str)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getSessionKey(jid, sender) {
  return `${jid}::${cleanId(sender) || sender}`;
}

function cleanupExpired() {
  const now = Date.now();
  for (const [k, s] of sessions.entries()) {
    if (now - s.updatedAt > SESSION_TTL_MS) sessions.delete(k);
  }
  for (const [k, c] of pendingCorrections.entries()) {
    if (now - c.createdAt > SESSION_TTL_MS) pendingCorrections.delete(k);
  }
}

function hasActiveSessionInChat(jid) {
  cleanupExpired();
  for (const s of sessions.values()) {
    if (s.jid === jid && s.stage !== "finished") return true;
  }
  return false;
}

function buildLibraryButtons(buttons) {
  if (baileysButtons && typeof baileysButtons.quickReply === "function") {
    return buttons.map((b, i) =>
      baileysButtons.quickReply(b.displayText, b.id || `marid_btn_${i}`)
    );
  }
  return buttons.map((b, i) => ({
    name: "quick_reply",
    buttonParamsJson: JSON.stringify({
      display_text: b.displayText,
      id: b.id || `marid_btn_${i}`
    })
  }));
}

async function sendInteractiveButtons(sock, jid, bodyText, buttons, quoted, mentions = []) {
  const libButtons = buildLibraryButtons(buttons);

  if (baileysButtons) {
    try {
      const payload = {
        text: bodyText,
        footer: "LUNAR",
        buttons: libButtons,
        quoted,
        mentions
      };
      if (typeof baileysButtons.sendInteractive === "function") {
        await baileysButtons.sendInteractive(sock, jid, payload);
        return true;
      }
      if (typeof baileysButtons.sendButtons === "function") {
        await baileysButtons.sendButtons(sock, jid, payload);
        return true;
      }
    } catch (err) {
      console.error("[MARID_BTN_ERR]", err);
    }
  }

  try {
    await sock.sendMessage(
      jid,
      {
        interactiveMessage: {
          header: { title: "🧞‍♂️ المارد", hasMediaAttachment: false },
          body: { text: bodyText },
          footer: { text: "LUNAR" },
          nativeFlowMessage: {
            buttons: libButtons,
            messageParamsJson: JSON.stringify({ from: "marid.js" })
          }
        },
        mentions
      },
      quoted ? { quoted } : undefined
    );
    return true;
  } catch {}

  const fallbackLines = buttons.map((b, i) => `${i + 1}. ${b.displayText}`).join("\n");
  await sock.sendMessage(
    jid,
    { text: `${bodyText}\n\n${fallbackLines}`, mentions },
    quoted ? { quoted } : undefined
  );
  return false;
}

function extractButtonId(msg) {
  const m = msg?.message || msg;
  if (!m) return "";
  const candidates = [
    m.buttonsResponseMessage?.selectedButtonId,
    m.templateButtonReplyMessage?.selectedId,
    m.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson
  ];
  for (const c of candidates) {
    if (!c) continue;
    if (typeof c === "string" && c.trim().startsWith("{")) {
      try {
        const parsed = JSON.parse(c);
        if (parsed.id) return String(parsed.id);
      } catch {}
    }
    return String(c);
  }
  const ctxId =
    m.extendedTextMessage?.contextInfo?.quotedMessage?.interactiveResponseMessage
      ?.nativeFlowResponseMessage?.paramsJson;
  if (ctxId) {
    try {
      const parsed = JSON.parse(ctxId);
      if (parsed.id) return String(parsed.id);
    } catch {}
  }
  return "";
}

function extractText(msg) {
  const m = msg?.message || msg;
  if (!m) return "";
  if (m.conversation) return m.conversation;
  if (m.extendedTextMessage?.text) return m.extendedTextMessage.text;
  if (m.imageMessage?.caption) return m.imageMessage.caption;
  if (m.buttonsResponseMessage?.selectedDisplayText) return m.buttonsResponseMessage.selectedDisplayText;
  if (m.templateButtonReplyMessage?.selectedDisplayText) return m.templateButtonReplyMessage.selectedDisplayText;
  if (m.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson) {
    try {
      const p = JSON.parse(m.interactiveResponseMessage.nativeFlowResponseMessage.paramsJson);
      if (p.display_text) return p.display_text;
    } catch {}
  }
  return "";
}

function computeConfidence(session) {
  const answered = Object.keys(session.answers).length;
  if (answered === 0) return 15;
  const ratio = Math.min(1, answered / MAX_QUESTIONS);
  return Math.min(98, Math.max(25, Math.round(25 + ratio * 73)));
}

function buildGuessBar(pct, width = 10) {
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  const filled = Math.round((clamped / 100) * width);
  const empty = Math.max(0, width - filled);
  return "█".repeat(filled) + "░".repeat(empty);
}

function buildQuestionMessage(session) {
  const qIndex = session.step;
  const q = QUESTIONS[qIndex % QUESTIONS.length];
  const qNum = qIndex + 1;
  const pct = computeConfidence(session);
  const bar = buildGuessBar(pct, 10);
  return (
    `*🌙سؤال المارد/𝐺𝑒𝑛𝑖𝑒 𝑄𝑢𝑒𝑠𝑡𝑖𝑜𝑛🌙*\n` +
    `*🌙سؤال🌙*\n` +
    `*🌙رقم السؤال: ${qNum}🌙*\n` +
    `*🌙نسبة التخمين:🌙*\n` +
    `*🌙[${bar}] ${pct}%🌙*\n\n` +
    `> ${q.text}`
  );
}

function buildSearchQueries(session) {
  const a = session.answers;
  const parts = [];
  if (a.isAnime === "yes") parts.push("شخصية انمي");
  if (a.isGame === "yes") parts.push("شخصية لعبة فيديو");
  if (a.isMovie === "yes") parts.push("شخصية فيلم");
  if (a.isSeries === "yes") parts.push("شخصية مسلسل");
  if (a.isCartoon === "yes") parts.push("شخصية كرتون");
  if (a.isComic === "yes") parts.push("شخصية كوميكس");
  if (a.isYouTuberOrStreamer === "yes") parts.push("يوتيوبر مشهور");
  if (a.isReal === "yes") parts.push("شخصية حقيقية مشهورة");
  if (a.isFamousArab === "yes") parts.push("عربي مشهور");
  if (a.isMale === "yes") parts.push("ذكر");
  if (a.isMale === "no") parts.push("انثى");
  if (a.isVillain === "yes") parts.push("شرير");
  if (a.hasPowers === "yes") parts.push("قوى خارقة");
  if (a.wearsMaskOrGlasses === "yes") parts.push("قناع او نظارات");
  if (a.isWhiteOrLightHair === "yes") parts.push("شعر ابيض");
  if (a.isLeaderOrCaptain === "yes") parts.push("قائد");
  if (a.isSwordOrWeapon === "yes") parts.push("سيف");

  const queryAr = parts.length ? parts.join(" ") : "شخصية مشهورة";
  const queryEn = [
    a.isAnime === "yes" ? "anime character" : "",
    a.isGame === "yes" ? "video game character" : "",
    a.isMale === "yes" ? "male" : a.isMale === "no" ? "female" : "",
    a.isVillain === "yes" ? "villain" : "",
    a.hasPowers === "yes" ? "superpowers" : "",
    a.isSwordOrWeapon === "yes" ? "sword" : ""
  ]
    .filter(Boolean)
    .join(" ");

  return { queryAr, queryEn: queryEn || "famous fictional character" };
}

function scoreLocalMemory(session, mem) {
  if (!mem.characters.length) return null;
  let best = null;
  let bestScore = -999;

  for (const ch of mem.characters) {
    let score = 0;
    let total = 0;
    for (const [k, ans] of Object.entries(session.answers)) {
      if (!ch.traits || !ch.traits[k]) continue;
      total++;
      if (ch.traits[k] === ans) score += 2;
      else if (ANSWER_MAP[ans]?.weight * ANSWER_MAP[ch.traits[k]]?.weight > 0) score += 1;
      else score -= 1.5;
    }
    if (total > 0) {
      const avg = score / total;
      if (avg > bestScore) {
        bestScore = avg;
        best = { name: ch.name, imageUrl: ch.imageUrl || null, score: avg };
      }
    }
  }
  return best && best.score >= 0.6 ? best : null;
}

async function searchGoogleForCharacter(session) {
  const mem = loadMemory();
  const localMatch = scoreLocalMemory(session, mem);
  if (localMatch) return localMatch;

  const { queryAr, queryEn } = buildSearchQueries(session);

  if (typeof globalThis.fetch === "function") {
    try {
      const wikiUrl = `https://ar.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        queryAr
      )}&format=json&origin=*`;
      const res = await fetch(wikiUrl, { signal: AbortSignal.timeout(6000) });
      if (res.ok) {
        const data = await res.json();
        const hits = data?.query?.search || [];
        if (hits.length > 0) {
          const pick = hits[Math.floor(Math.random() * Math.min(3, hits.length))];
          const title = String(pick.title || "").trim();
          let imageUrl = null;
          try {
            const sumUrl = `https://ar.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
            const sRes = await fetch(sumUrl, { signal: AbortSignal.timeout(5000) });
            if (sRes.ok) {
              const sData = await sRes.json();
              imageUrl = sData?.thumbnail?.source || sData?.originalimage?.source || null;
            }
          } catch {}
          if (title) return { name: title, imageUrl };
        }
      }
    } catch {}

    try {
      const ddgUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(
        queryEn
      )}&format=json&no_html=1&skip_disambig=1`;
      const res = await fetch(ddgUrl, { signal: AbortSignal.timeout(6000) });
      if (res.ok) {
        const data = await res.json();
        const heading = String(data?.Heading || "").trim();
        const imageUrl = data?.Image ? `https://duckduckgo.com${data.Image}` : null;
        if (heading) return { name: heading, imageUrl };
      }
    } catch {}
  }

  return { name: queryAr, imageUrl: null };
}

function saveCharacterToMemory(name, answers) {
  const cleanName = String(name || "").trim();
  if (!cleanName) return;
  const mem = loadMemory();
  const norm = normalizeText(cleanName);
  const existing = mem.characters.find((c) => normalizeText(c.name) === norm);
  if (existing) {
    existing.traits = { ...(existing.traits || {}), ...answers };
    existing.updatedAt = Date.now();
  } else {
    mem.characters.push({
      name: cleanName,
      traits: { ...answers },
      updatedAt: Date.now()
    });
  }
  saveMemory(mem);
}

async function sendGuess(sock, jid, session, quoted) {
  session.stage = "guessing";
  session.updatedAt = Date.now();

  const guess = await searchGoogleForCharacter(session);
  session.lastGuess = guess.name;

  const caption =
    `*🌙انا اتوقع شخصية ${guess.name}🌙*\n` +
    `*🌙هل هذه هي الشخصية🌙*`;

  const guessButtons = [
    { displayText: "صحيح✅", id: "marid_guess_yes" },
    { displayText: "خطأ❌", id: "marid_guess_no" }
  ];

  if (guess.imageUrl && typeof globalThis.fetch === "function") {
    try {
      const imgRes = await fetch(guess.imageUrl, { signal: AbortSignal.timeout(6000) });
      if (imgRes.ok) {
        const buf = Buffer.from(await imgRes.arrayBuffer());
        await sock.sendMessage(jid, { image: buf, caption }, quoted ? { quoted } : undefined);
        await sendInteractiveButtons(sock, jid, `*🌙${guess.name}🌙*`, guessButtons, quoted, [session.sender]);
        return;
      }
    } catch {}
  }

  await sendInteractiveButtons(sock, jid, caption, guessButtons, quoted, [session.sender]);
}

async function reactGenie(sock, jid, key) {
  try {
    await sock.sendMessage(jid, { react: { text: "🧞‍♂️", key } });
  } catch {}
}

async function handleMaridMessage(sock, msg, ctx = {}) {
  cleanupExpired();
  if (!msg || !msg.message || msg.key?.fromMe) return false;

  const jid = msg.key.remoteJid;
  const sender = msg.key.participant || jid;
  const sessionKey = getSessionKey(jid, sender);
  const rawText = (ctx.text || extractText(msg) || "").trim();
  const btnId = extractButtonId(msg);

  const pendingCorr = pendingCorrections.get(sessionKey);
  if (pendingCorr && rawText && !/^[.!#]?مارد$/.test(rawText)) {
    const quotedStanza =
      msg.message?.extendedTextMessage?.contextInfo?.stanzaId ||
      msg.message?.conversation;
    if (quotedStanza || !msg.key.participant || msg.key.participant === sender) {
      saveCharacterToMemory(rawText, pendingCorr.answers);
      pendingCorrections.delete(sessionKey);
      await reactGenie(sock, jid, msg.key);
      await sock.sendMessage(
        jid,
        { text: `✅ تم حفظ شخصية *${rawText}* في ذاكرة المارد للمقارنة مستقبلاً 🧞‍♂️` },
        { quoted: msg }
      );
      return true;
    }
  }

  const isStartCmd = /^[.!#]?مارد$/.test(rawText);
  if (isStartCmd) {
    if (hasActiveSessionInChat(jid) && !sessions.has(sessionKey)) {
      return true;
    }

    await reactGenie(sock, jid, msg.key);

    sessions.set(sessionKey, {
      jid,
      sender,
      stage: "lobby",
      step: 0,
      answers: {},
      lastGuess: "",
      updatedAt: Date.now()
    });

    await sendInteractiveButtons(
      sock,
      jid,
      "*🌙مرحبا انا المارد لنبدأ التخمين🌙*",
      [
        { displayText: "لنبدأ🧞‍♂️", id: "marid_start" },
        { displayText: "الغاء اللعبة❌", id: "marid_cancel_lobby" }
      ],
      msg,
      [sender]
    );
    return true;
  }

  const session = sessions.get(sessionKey);
  if (!session) return false;

  const action =
    btnId ||
    (rawText === "لنبدأ🧞‍♂️" || rawText === "لنبدأ"
      ? "marid_start"
      : rawText === "الغاء اللعبة❌" || rawText === "الغاء اللعبة"
      ? "marid_cancel_lobby"
      : rawText === "❌الغاء اللعبة❌"
      ? "marid_cancel_game"
      : rawText === "نعم"
      ? "marid_ans_yes"
      : rawText === "لا"
      ? "marid_ans_no"
      : rawText === "من الممكن"
      ? "marid_ans_probably"
      : rawText === "الظاهر لا"
      ? "marid_ans_probably_not"
      : rawText === "انا لا اعلم"
      ? "marid_ans_unknown"
      : rawText === "صحيح✅" || rawText === "صحيح"
      ? "marid_guess_yes"
      : rawText === "خطأ❌" || rawText === "خطأ"
      ? "marid_guess_no"
      : "");

  if (!action) return false;

  session.updatedAt = Date.now();

  if (action === "marid_cancel_lobby") {
    sessions.delete(sessionKey);
    await sock.sendMessage(jid, { text: "*🌙تم الغاء لعبة المارد🌙*" }, { quoted: msg });
    return true;
  }

  if (action === "marid_cancel_game") {
    sessions.delete(sessionKey);
    await sock.sendMessage(jid, { text: "*🌙تم الغاء اللعبة🌙*" }, { quoted: msg });
    return true;
  }

  if (session.stage === "lobby" && action === "marid_start") {
    session.stage = "questioning";
    session.step = 0;
    session.answers = {};
    const qText = buildQuestionMessage(session);
    await sendInteractiveButtons(
      sock,
      jid,
      qText,
      [
        { displayText: "نعم", id: "marid_ans_yes" },
        { displayText: "لا", id: "marid_ans_no" },
        { displayText: "من الممكن", id: "marid_ans_probably" },
        { displayText: "الظاهر لا", id: "marid_ans_probably_not" },
        { displayText: "انا لا اعلم", id: "marid_ans_unknown" },
        { displayText: "❌الغاء اللعبة❌", id: "marid_cancel_game" }
      ],
      msg,
      [sender]
    );
    return true;
  }

  if (session.stage === "questioning" && action.startsWith("marid_ans_")) {
    const ansKey = action.replace("marid_ans_", "");
    if (!ANSWER_MAP[ansKey]) return true;

    const currentQ = QUESTIONS[session.step % QUESTIONS.length];
    session.answers[currentQ.key] = ansKey;
    session.step += 1;

    if (session.step >= MAX_QUESTIONS) {
      await sendGuess(sock, jid, session, msg);
      return true;
    }

    const qText = buildQuestionMessage(session);
    await sendInteractiveButtons(
      sock,
      jid,
      qText,
      [
        { displayText: "نعم", id: "marid_ans_yes" },
        { displayText: "لا", id: "marid_ans_no" },
        { displayText: "من الممكن", id: "marid_ans_probably" },
        { displayText: "الظاهر لا", id: "marid_ans_probably_not" },
        { displayText: "انا لا اعلم", id: "marid_ans_unknown" },
        { displayText: "❌الغاء اللعبة❌", id: "marid_cancel_game" }
      ],
      msg,
      [sender]
    );
    return true;
  }

  if (session.stage === "guessing" && action === "marid_guess_yes") {
    saveCharacterToMemory(session.lastGuess, session.answers);
    sessions.delete(sessionKey);
    await reactGenie(sock, jid, msg.key);
    return true;
  }

  if (session.stage === "guessing" && action === "marid_guess_no") {
    pendingCorrections.set(sessionKey, {
      answers: { ...session.answers },
      createdAt: Date.now()
    });
    sessions.delete(sessionKey);
    await sock.sendMessage(jid, { text: "*🌙اذن من كانت الشخصية🌙*" }, { quoted: msg });
    return true;
  }

  return true;
}

module.exports = {
  handleMaridMessage,
  hasActiveSessionInChat,
  loadMemory,
  saveMemory
};
