const _w1 = process.stdout.write.bind(process.stdout);
const _w2 = process.stderr.write.bind(process.stderr);
function block(s){ s=String(s); return s.includes("SessionEntry")||s.includes("Closing session")||s.includes("chainKey")||s.includes("_chains"); }
process.stdout.write = (c,...a)=>{ if(block(c)) return true; return _w1(c,...a); };
process.stderr.write = (c,...a)=>{ if(block(c)) return true; return _w2(c,...a); };
process.on('uncaughtException', e=>console.error("UNCAUGHT:", e));
process.on('unhandledRejection', r=>console.error("UNHANDLED:", r));

const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, downloadContentFromMessage, makeCacheableSignalKeyStore, fetchLatestBaileysVersion } = require("@whiskeysockets/baileys");
const P = require("pino");
const fs = require("fs");
const path = require("path");
const qrcode = require("qrcode-terminal");

let sharp; try{ sharp=require("sharp"); }catch{ sharp=null; }
if(!fs.existsSync("./data.json")) fs.writeFileSync("./data.json", JSON.stringify({users:{},warns:{},groups:{},titles:{},ranks:{},tstBlockedChats:{},commandCount:0,newsGroup:null,lunarNewsGroup:null,lunarGroup:null},null,2));
if(!fs.existsSync("./profile_pics")) fs.mkdirSync("./profile_pics");

const getDB=()=>{ try{ let d=JSON.parse(fs.readFileSync("./data.json")); if(!d.titles) d.titles={}; if(!d.ranks) d.ranks={}; if(!d.groups) d.groups={}; if(!d.users) d.users={}; if(!d.warns) d.warns={}; if(!d.tstBlockedChats) d.tstBlockedChats={}; if(d.commandCount===undefined) d.commandCount=0; if(d.newsGroup===undefined) d.newsGroup=null; if(d.lunarNewsGroup===undefined) d.lunarNewsGroup=null; if(d.lunarGroup===undefined) d.lunarGroup=null; return d; }catch{ return {users:{},warns:{},groups:{},titles:{},ranks:{},tstBlockedChats:{},commandCount:0,newsGroup:null,lunarNewsGroup:null,lunarGroup:null}; } };
const saveDB=(db)=>fs.writeFileSync("./data.json", JSON.stringify(db,null,2));
const cleanId = (id="") => String(id).split("@")[0].split(":")[0].replace(/\D/g,"");

function isTstBlockedInGroup(jid){
  let db = getDB();
  return Boolean(db.tstBlockedChats && db.tstBlockedChats[jid]);
}
function setTstBlockedInGroup(jid, blocked){
  let db = getDB();
  if(!db.tstBlockedChats) db.tstBlockedChats = {};
  if(blocked) db.tstBlockedChats[jid] = true;
  else delete db.tstBlockedChats[jid];
  saveDB(db);
}
function buildTstBlockedMessage(tag){
  return `َ 𝑠𝑜𝑟𝑟𝑦 𝑇𝑠𝑡 𝑎𝑟𝑒 𝑝𝑟𝑜ℎ𝑖𝑏𝑖𝑡𝑒𝑑\n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\nᯓ⇝☁${tag}\n *❌ التست محظورة حاليا من طرف المشرفين*\n> ↜ مسموح فقط:!بروفايل و!المتصدرون⤿°\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ\n─── ❖ ── ✦ ── ❖ ───\n- 𝑠𝑒𝑒 𝑦𝑜𝑢 𝑎𝑔𝑎𝑖𝑛... ♬♪ ִ`;
}

function getPicFile(uid){
  if(!fs.existsSync("./profile_pics")) return null;
  const num = cleanId(uid);
  const direct = [`./profile_pics/${uid}.jpg`, `./profile_pics/${num}@s.whatsapp.net.jpg`, `./profile_pics/${num}@lid.jpg`, `./profile_pics/${num}.jpg`];
  for(const f of direct){ if(fs.existsSync(f)) return f; }
  if(num){
    const found = fs.readdirSync("./profile_pics").find(n => n.includes(num) && n.endsWith(".jpg"));
    if(found) return `./profile_pics/${found}`;
  }
  return null;
}

function getCairoTimeInfo(){
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false
  }).formatToParts(now);
  const map = {};
  parts.forEach(p => { if(p.type !== 'literal') map[p.type] = p.value; });
  const dateStr = `${map.year}-${map.month}-${map.day}`;
  const hour = parseInt(map.hour, 10) % 24;
  const minute = parseInt(map.minute, 10);
  const yesterdayDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const yParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(yesterdayDate);
  const yMap = {};
  yParts.forEach(p => { if(p.type !== 'literal') yMap[p.type] = p.value; });
  const yesterdayStr = `${yMap.year}-${yMap.month}-${yMap.day}`;
  return { dateStr, yesterdayStr, hour, minute };
}

function cleanWarnsArr(arr){ if(!Array.isArray(arr)) return []; const THREE_DAYS = 3*24*60*60*1000; const now=Date.now(); return arr.filter(t=> now - t < THREE_DAYS); }
function getUser(id){
  let db=getDB();
  const { dateStr, yesterdayStr } = getCairoTimeInfo();
  let changed = false;
  if(!db.users[id]){
    db.users[id]={level:1,xp:0,hkc:0,wins:0,losses:0,inventory:[],energy:100,warns:[],badges:0,streak:0,dailyMsgs:0,streakDate:dateStr,streakDoneToday:false,streakWarnedDate:"",lastGroupJid:""};
    changed = true;
  }
  let u = db.users[id];
  if(!u.inventory){ u.inventory=[]; changed=true; }
  if(!u.warns){ u.warns=[]; changed=true; }
  if(u.badges===undefined){ u.badges=0; changed=true; }
  if(u.streak===undefined){ u.streak=0; changed=true; }
  if(u.dailyMsgs===undefined){ u.dailyMsgs=0; changed=true; }
  if(u.streakDoneToday===undefined){ u.streakDoneToday=false; changed=true; }
  if(u.streakWarnedDate===undefined){ u.streakWarnedDate=""; changed=true; }
  if(u.lastGroupJid===undefined){ u.lastGroupJid=""; changed=true; }
  if(!u.streakDate){ u.streakDate=dateStr; changed=true; }
  if(u.streakDate !== dateStr){
    if(u.streakDate !== yesterdayStr || !u.streakDoneToday){
      u.streak = 0;
    }
    u.dailyMsgs = 0;
    u.streakDoneToday = false;
    u.streakDate = dateStr;
    changed = true;
  }
  let cleaned=cleanWarnsArr(u.warns);
  if(cleaned.length!==u.warns.length){ u.warns=cleaned; changed=true; }
  if(changed){ db.users[id]=u; saveDB(db); }
  return db.users[id];
}
function addXP(id,n){ let db=getDB(); let u=db.users[id]; if(!u) return; u.xp+=n; let need=u.level*100; while(u.xp>=need){ u.xp-=need; u.level++; need=u.level*100; } db.users[id]=u; saveDB(db); }
function getRandomReward(){ let isHKC = Math.random() < 0.5; if(isHKC){ let r=Math.random()*100; let amount; if(r<40) amount=Math.floor(Math.random()*201)+600; else if(r<70) amount=Math.floor(Math.random()*400)+801; else if(r<90) amount=Math.floor(Math.random()*400)+1201; else amount=Math.floor(Math.random()*400)+1601; return {type:"HKC", amount}; }else{ let r=Math.random()*100; let xp; if(r<45) xp=Math.floor(Math.random()*51)+50; else if(r<75) xp=Math.floor(Math.random()*100)+101; else if(r<90) xp=Math.floor(Math.random()*150)+201; else xp=Math.floor(Math.random()*150)+351; return {type:"XP", amount:xp}; } }
function setTitle(uid,title){ let db=getDB(); if(!db.titles) db.titles={}; db.titles[uid]=title; saveDB(db); }
function getTitle(uid){ let db=getDB(); return db.titles? (db.titles[uid]||"بدون لقب") : "بدون لقب"; }
function setRank(uid,rank){ let db=getDB(); if(!db.ranks) db.ranks={}; db.ranks[uid]=rank; saveDB(db); }
function getRank(uid){ let db=getDB(); return db.ranks? (db.ranks[uid]||"عضو") : "عضو"; }
function addBadge(uid,amount){ let db=getDB(); if(!db.users[uid]) db.users[uid]={level:1,xp:0,hkc:0,wins:0,losses:0,inventory:[],energy:100,warns:[],badges:0,streak:0,dailyMsgs:0,streakDate:getCairoTimeInfo().dateStr,streakDoneToday:false,streakWarnedDate:"",lastGroupJid:""}; db.users[uid].badges = (db.users[uid].badges||0) + amount; if(db.users[uid].badges<0) db.users[uid].badges=0; if(db.users[uid].badges>100) db.users[uid].badges=100; saveDB(db); return db.users[uid].badges; }
function getGroupSettings(jid){ let db=getDB(); if(!db.groups) db.groups={}; if(!db.groups[jid]) db.groups[jid]={gamesLocked:false, botDisabled:false, bannedGames:[]}; if(db.groups[jid].bannedGames===undefined) db.groups[jid].bannedGames=[]; return db.groups[jid]; }
function setGroupLocked(jid,locked){ let db=getDB(); if(!db.groups) db.groups={}; if(!db.groups[jid]) db.groups[jid]={gamesLocked:false, botDisabled:false, bannedGames:[]}; db.groups[jid].gamesLocked=locked; saveDB(db); }
function setBotDisabled(jid,disabled){ let db=getDB(); if(!db.groups) db.groups={}; if(!db.groups[jid]) db.groups[jid]={gamesLocked:false, botDisabled:false, bannedGames:[]}; db.groups[jid].botDisabled=disabled; saveDB(db); }
function banUserGames(jid,uid){ let db=getDB(); if(!db.groups[jid]) db.groups[jid]={gamesLocked:false, botDisabled:false, bannedGames:[]}; if(!db.groups[jid].bannedGames) db.groups[jid].bannedGames=[]; if(!db.groups[jid].bannedGames.includes(uid)) db.groups[jid].bannedGames.push(uid); saveDB(db); }
function unbanUserGames(jid,uid){ let db=getDB(); if(!db.groups[jid]||!db.groups[jid].bannedGames) return; db.groups[jid].bannedGames=db.groups[jid].bannedGames.filter(x=>x!==uid); saveDB(db); }
function clearBannedGames(jid){ let db=getDB(); if(!db.groups[jid]) return; db.groups[jid].bannedGames=[]; saveDB(db); }
function unwrapMessage(m){
  let curr = m;
  while(curr){
    if(curr.ephemeralMessage?.message){ curr = curr.ephemeralMessage.message; continue; }
    if(curr.viewOnceMessage?.message){ curr = curr.viewOnceMessage.message; continue; }
    if(curr.viewOnceMessageV2?.message){ curr = curr.viewOnceMessageV2.message; continue; }
    if(curr.viewOnceMessageV2Extension?.message){ curr = curr.viewOnceMessageV2Extension.message; continue; }
    if(curr.documentWithCaptionMessage?.message){ curr = curr.documentWithCaptionMessage.message; continue; }
    break;
  }
  return curr;
}

const animeChars=["غوجو","ايتاتشي","ناروتو","ساسكي","ساكورا","كاكاشي","مادارا","اوبيتو","ميناتو","جيرايا","اوروچيمارو","تسونادي","نيجي","روك","غاارا","شينجي","ايرين","ليفاي","ميكاسا","ارمين","راينر","آني","جان","كوني","هانجي","يوجي","ميغومي","نوبارا","ماكي","توجي","سوكونا","يوتا","ماهيتو","تشوسو","كايدو","لوفي","زورو","سانجي","نامي","اوسوب","روبين","تشوبر","فرانكي","بروك","ايس","سابو","شانكس","تيتش","لاو","كيد","غوكو","فيجيتا","غوهان","بيكولو","ترانكس","فريزا","سيل","برولي","غينتوكي","هيناتا","كاغورا","كونان","كورابيكا","كيلوا","غون","هيسوكا","ليوريو","كرولو","ايرزا","ناتسو","لوسي","غراي","ويندي","اكناولوجيا","ميلوداس","اليزابيث","بان","كينغ","ديان","إسكانور","تانجيرو","نيزوكو","زينيتسو","اينوسكي","غيّو","رينغوكو","شينوبو","موزان","توميوكا","اكازا","دوما","اوباناي","ميتسوري","سانيمي","غيوتارو","شوتو","دينكي","ميدوريا","باكوغو","ايراسر","تودوروكي","تومورا","هوكس","دابي","ميريكو","باور","دينجي","آكي","ماكيْما","كوبيني","كوانشي","اسا","ايساغي","باچيرا","رين","ناغي","بارو","كايسير","تشيغيري","ثورفين","اسكيلاد","كانوت","ليف","ايريس","روديوس","روكسي","غيسلين","سوبارو","ريم","رام","ايميليا","بياتريس","شينرا","آرثر","تاماكي","بنيمارو","جوكر","أستا","يونو","يامي","ايزن","إيتشيغو","روكيا","رينجي","بياكويا","توسن","غريمجو","اولكيورا","سايتاما","جينوس","غارو","موب","ريغن"];
const flags=[{flag:"🇦🇫",name:"أفغانستان"},{flag:"🇦🇱",name:"ألبانيا"},{flag:"🇩🇿",name:"الجزائر"},{flag:"🇦🇩",name:"أندورا"},{flag:"🇦🇴",name:"أنغولا"},{flag:"🇦🇬",name:"أنتيغوا وبربودا"},{flag:"🇦🇷",name:"الأرجنتين"},{flag:"🇦🇲",name:"أرمينيا"},{flag:"🇦🇺",name:"أستراليا"},{flag:"🇦🇹",name:"النمسا"},{flag:"🇦🇿",name:"أذربيجان"},{flag:"🇧🇸",name:"الباهاما"},{flag:"🇧🇭",name:"البحرين"},{flag:"🇧🇩",name:"بنغلاديش"},{flag:"🇧🇧",name:"باربادوس"},{flag:"🇧🇾",name:"بيلاروسيا"},{flag:"🇧🇪",name:"بلجيكا"},{flag:"🇧🇿",name:"بليز"},{flag:"🇧🇯",name:"بنين"},{flag:"🇧🇹",name:"بوتان"},{flag:"🇧🇴",name:"بوليفيا"},{flag:"🇧🇦",name:"البوسنة والهرسك"},{flag:"🇧🇼",name:"بوتسوانا"},{flag:"🇧🇷",name:"البرازيل"},{flag:"🇧🇳",name:"بروناي"},{flag:"🇧🇬",name:"بلغاريا"},{flag:"🇧🇫",name:"بوركينا فاسو"},{flag:"🇧🇮",name:"بوروندي"},{flag:"🇨🇻",name:"الرأس الأخضر"},{flag:"🇰🇭",name:"كمبوديا"},{flag:"🇨🇲",name:"الكاميرون"},{flag:"🇨🇦",name:"كندا"},{flag:"🇨🇫",name:"جمهورية أفريقيا الوسطى"},{flag:"🇹🇩",name:"تشاد"},{flag:"🇨🇱",name:"تشيلي"},{flag:"🇨🇳",name:"الصين"},{flag:"🇨🇴",name:"كولومبيا"},{flag:"🇰🇲",name:"جزر القمر"},{flag:"🇨🇬",name:"جمهورية الكونغو"},{flag:"🇨🇩",name:"الكونغو الديمقراطية"},{flag:"🇨🇷",name:"كوستاريكا"},{flag:"🇨🇮",name:"ساحل العاج"},{flag:"🇭🇷",name:"كرواتيا"},{flag:"🇨🇺",name:"كوبا"},{flag:"🇨🇾",name:"قبرص"},{flag:"🇨🇿",name:"التشيك"},{flag:"🇩🇰",name:"الدنمارك"},{flag:"🇩🇯",name:"جيبوتي"},{flag:"🇩🇲",name:"دومينيكا"},{flag:"🇩🇴",name:"جمهورية الدومينيكان"},{flag:"🇪🇨",name:"الإكوادور"},{flag:"🇪🇬",name:"مصر"},{flag:"🇸🇻",name:"السلفادور"},{flag:"🇬🇶",name:"غينيا الاستوائية"},{flag:"🇪🇷",name:"إريتريا"},{flag:"🇪🇪",name:"إستونيا"},{flag:"🇸🇿",name:"إسواتيني"},{flag:"🇪🇹",name:"إثيوبيا"},{flag:"🇫🇯",name:"فيجي"},{flag:"🇫🇮",name:"فنلندا"},{flag:"🇫🇷",name:"فرنسا"},{flag:"🇬🇦",name:"الغابون"},{flag:"🇬🇲",name:"غامبيا"},{flag:"🇬🇪",name:"جورجيا"},{flag:"🇩🇪",name:"ألمانيا"},{flag:"🇬🇭",name:"غانا"},{flag:"🇬🇷",name:"اليونان"},{flag:"🇬🇩",name:"غرينادا"},{flag:"🇬🇹",name:"غواتيمالا"},{flag:"🇬🇳",name:"غينيا"},{flag:"🇬🇼",name:"غينيا بيساو"},{flag:"🇬🇾",name:"غيانا"},{flag:"🇭🇹",name:"هايتي"},{flag:"🇭🇳",name:"هندوراس"},{flag:"🇭🇺",name:"المجر"},{flag:"🇮🇸",name:"آيسلندا"},{flag:"🇮🇳",name:"الهند"},{flag:"🇮🇩",name:"إندونيسيا"},{flag:"🇮🇷",name:"إيران"},{flag:"🇮🇶",name:"العراق"},{flag:"🇮🇪",name:"أيرلندا"},{flag:"🇮🇹",name:"إيطاليا"},{flag:"🇯🇲",name:"جامايكا"},{flag:"🇯🇵",name:"اليابان"},{flag:"🇯🇴",name:"الأردن"},{flag:"🇰🇿",name:"كازاخستان"},{flag:"🇰🇪",name:"كينيا"},{flag:"🇰🇮",name:"كيريباتي"},{flag:"🇰🇵",name:"كوريا الشمالية"},{flag:"🇰🇷",name:"كوريا الجنوبية"},{flag:"🇰🇼",name:"الكويت"},{flag:"🇰🇬",name:"قيرغيزستان"},{flag:"🇱🇦",name:"لاوس"},{flag:"🇱🇻",name:"لاتفيا"},{flag:"🇱🇧",name:"لبنان"},{flag:"🇱🇸",name:"ليسوتو"},{flag:"🇱🇷",name:"ليبيريا"},{flag:"🇱🇾",name:"ليبيا"},{flag:"🇱🇮",name:"ليختنشتاين"},{flag:"🇱🇹",name:"ليتوانيا"},{flag:"🇱🇺",name:"لوكسمبورغ"},{flag:"🇲🇬",name:"مدغشقر"},{flag:"🇲🇼",name:"مالاوي"},{flag:"🇲🇾",name:"ماليزيا"},{flag:"🇲🇻",name:"المالديف"},{flag:"🇲🇱",name:"مالي"},{flag:"🇲🇹",name:"مالطا"},{flag:"🇲🇭",name:"جزر مارشال"},{flag:"🇲🇷",name:"موريتانيا"},{flag:"🇲🇺",name:"موريشيوس"},{flag:"🇲🇽",name:"المكسيك"},{flag:"🇫🇲",name:"ميكرونيزيا"},{flag:"🇲🇩",name:"مولدوفا"},{flag:"🇲🇨",name:"موناكو"},{flag:"🇲🇳",name:"منغوليا"},{flag:"🇲🇪",name:"الجبل الأسود"},{flag:"🇲🇦",name:"المغرب"},{flag:"🇲🇿",name:"موزمبيق"},{flag:"🇲🇲",name:"ميانمار"},{flag:"🇳🇦",name:"ناميبيا"},{flag:"🇳🇷",name:"ناورو"},{flag:"🇳🇵",name:"نيبال"},{flag:"🇳🇱",name:"هولندا"},{flag:"🇳🇿",name:"نيوزيلندا"},{flag:"🇳🇮",name:"نيكاراغوا"},{flag:"🇳🇪",name:"النيجر"},{flag:"🇳🇬",name:"نيجيريا"},{flag:"🇲🇰",name:"مقدونيا الشمالية"},{flag:"🇳🇴",name:"النرويج"},{flag:"🇴🇲",name:"عُمان"},{flag:"🇵🇰",name:"باكستان"},{flag:"🇵🇼",name:"بالاو"},{flag:"🇵🇸",name:"فلسطين"},{flag:"🇵🇦",name:"بنما"},{flag:"🇵🇬",name:"بابوا غينيا الجديدة"},{flag:"🇵🇾",name:"باراغواي"},{flag:"🇵🇪",name:"بيرو"},{flag:"🇵🇭",name:"الفلبين"},{flag:"🇵🇱",name:"بولندا"},{flag:"🇵🇹",name:"البرتغال"},{flag:"🇶🇦",name:"قطر"},{flag:"🇷🇴",name:"رومانيا"},{flag:"🇷🇺",name:"روسيا"},{flag:"🇷🇼",name:"رواندا"},{flag:"🇰🇳",name:"سانت كيتس ونيفيس"},{flag:"🇱🇨",name:"سانت لوسيا"},{flag:"🇻🇨",name:"سانت فنسنت والغرينادين"},{flag:"🇼🇸",name:"ساموا"},{flag:"🇸🇲",name:"سان مارينو"},{flag:"🇸🇹",name:"ساو تومي وبرينسيب"},{flag:"🇸🇦",name:"السعودية"},{flag:"🇸🇳",name:"السنغال"},{flag:"🇷🇸",name:"صربيا"},{flag:"🇸🇨",name:"سيشل"},{flag:"🇸🇱",name:"سيراليون"},{flag:"🇸🇬",name:"سنغافورة"},{flag:"🇸🇰",name:"سلوفاكيا"},{flag:"🇸🇮",name:"سلوفينيا"},{flag:"🇸🇧",name:"جزر سليمان"},{flag:"🇸🇴",name:"الصومال"},{flag:"🇿🇦",name:"جنوب أفريقيا"},{flag:"🇸🇸",name:"جنوب السودان"},{flag:"🇪🇸",name:"إسبانيا"},{flag:"🇱🇰",name:"سريلانكا"},{flag:"🇸🇩",name:"السودان"},{flag:"🇸🇷",name:"سورينام"},{flag:"🇸🇪",name:"السويد"},{flag:"🇨🇭",name:"سويسرا"},{flag:"🇸🇾",name:"سوريا"},{flag:"🇹🇯",name:"طاجيكستان"},{flag:"🇹🇿",name:"تنزانيا"},{flag:"🇹🇭",name:"تايلاند"},{flag:"🇹🇱",name:"تيمور الشرقية"},{flag:"🇹🇬",name:"توغو"},{flag:"🇹🇴",name:"تونغا"},{flag:"🇹🇹",name:"ترينيداد وتوباغو"},{flag:"🇹🇳",name:"تونس"},{flag:"🇹🇷",name:"تركيا"},{flag:"🇹🇲",name:"تركمانستان"},{flag:"🇹🇻",name:"توفالو"},{flag:"🇺🇬",name:"أوغندا"},{flag:"🇺🇦",name:"أوكرانيا"},{flag:"🇦🇪",name:"الإمارات"},{flag:"🇬🇧",name:"المملكة المتحدة"},{flag:"🇺🇸",name:"الولايات المتحدة"},{flag:"🇺🇾",name:"أوروغواي"},{flag:"🇺🇿",name:"أوزبكستان"},{flag:"🇻🇺",name:"فانواتو"},{flag:"🇻🇦",name:"الفاتيكان"},{flag:"🇻🇪",name:"فنزويلا"},{flag:"🇻🇳",name:"فيتنام"},{flag:"🇾🇪",name:"اليمن"},{flag:"🇿🇲",name:"زامبيا"},{flag:"🇿🇼",name:"زيمبابوي"}];
const shopItems={"زخارف":1000,"ملصقات":1000,"ختم اللقب":1500,"هوية الانمي":500,"محو الانذار":400,"درع الحماية":670,"مرسوم الانذار":500,"رتبة النخبة":7000,"مقابلة النخبة":10000,"الختم المؤقت":1300,"صندوق الغنائم":700,"بطاقة الحظ":500,"فرصة ثانية":350,"ختم اللقب الاعلي":3300,"استرجاع العملات":1600,"تصريح الغياب":2400,"تحدي النخبة":300,"الهوية المتخفية":600};
const typingWords=["لولا صوتك العزب والحنون","تحترق روحي في كل مرا","هي قالت اني اطوف بي هواك","بروحي فتاة","كلام عليه في الغرام احلي من الاغاني","وكان عليا كنت بعت الدنيا وهشتريها","خلصت كدا القصه اتملتت واتعادت","ضحكنا معا وبكيت وحدي","كان حلمي فيك","كانت حدودته تخوف","فئت متأخر شوي","بدوم وحيد بنادي","متخبش عني عوني محتجاك","قلوبنا اضعف من الورق اصلا","كم اغنيه حزينه عملو شريط حياتي","اواقات بلاقي الكل ماحسنيش","دخان عماني ودنيا مش حلاني","الحب بوظ كل حاجه وكل حاجه خربت","انا تعبان من نفسي ولا منك تعبان","الشمس ضحكت لما عرفت انتي مين","كانت جميله بس تخوف زي الوردة السودة","المنظر مش لطيف لو تحبني غمض","كلامك كان حزين العيب كان فيك","واذكروني لها بكل جميل","بفديك بروحي","في كل عام انا غارق في دموعي","ادفنوني بين اديها","سرقو مني ايام","خلوني معرفش انام","سابولي شوية احزان","كل من اكتفي اختفي","وبعثر كل جروحي تشفي"];

let active={}; let luckPending={}; let groupStats={}; let blockedWarned={}; let pinPending={}; let videoPending={};

function gameStyle(tagUser, typeName, word){
  let titleMap={"تفكيك":"فكك الكلمة","تركيب":"ركب الكلمة","أعلام":"ما هذا العلم؟","كتابة":"اكتب الجملة"};
  let t = titleMap[typeName]||typeName;
  return `𝑤𝑒𝑙𝑐𝑜𝑚𝑒 𝑡𝑜 ${typeName}...♬♪\n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\n👤ᯓ⇝${tagUser}\n *٭ «˖ ๋࣭𖥔${t}𓏲˙٠ 𓏺 ִ* \n> *↜ ${word} ⤿°* \n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ\n─── ❖ ── ✦ ── ❖ ───\n- 𝑠𝑒𝑒 𝑦𝑜𝑢 𝑎𝑔𝑎𝑖𝑛... ♬♪ ִ`;
}
function winnerStyle(tagUser, typeName, answer){
return `• 𝑦𝑜𝑢 𝑎𝑟𝑒 𝑤𝑖𝑛𝑛𝑒𝑟...♬♪\n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\n* *في النهـاية، كل السيـوف سـتنكسر ↝*\n* *وكل الأجسـاد ستهـلك ↝*\n *٭ «˖ ๋࣭𖥔الفـائـز𓏲˙٠ 𓏺 ִ↜* \nᯓ⇝☁ ${tagUser}\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🌨️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n *٭ «˖ ๋࣭𖥔النـوع𓏲˙٠ 𓏺 ִ ↜* \n> ↜ ${typeName} ⤿°\n *٭ «˖ ๋࣭𖥔الجـواب𓏲˙٠ 𓏺 ִ ↜* \n> ↜ ${answer} ⤿°\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🌨️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n *٭ «˖ ๋࣭𖥔الجـوائـز𓏲˙٠ 𓏺 ִ ↜* \n> ↜ ٭ 💰 +10 HKC ⤿°\n> ↜ ٭ ⭐ +15 XP ⤿°\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ\n─── ❖ ── ✦ ── ❖ ───\n- 𝑠𝑒𝑒 𝑦𝑜𝑢 𝑎𝑔𝑎𝑖𝑛... ♬♪ ִ`;
}
function bannedStyle(tagUser){
return `َ 𝑠𝑜𝑟𝑟𝑦 𝑔𝑎𝑚𝑒𝑠 𝑎𝑟𝑒 𝑝𝑟𝑜ℎ𝑖𝑏𝑖𝑡𝑒𝑑 \n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\nᯓ⇝☁${tagUser} \n *❌ الألعاب محظورة حاليا من طرف المشرفين*\n> ↜ مسموح فقط:!بروفايل و!المتصدرون⤿°\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ\n─── ❖ ── ✦ ── ❖ ───\n- 𝑠𝑒𝑒 𝑦𝑜𝑢 𝑎𝑔𝑎𝑖𝑛... ♬♪ ִ`;
}
function unbannedStyle(tagUser, text){
return `• 𝑦𝑜𝑢 𝑐𝑎𝑛 𝑝𝑙𝑎𝑦 𝑛𝑜𝑤...♬♪\n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\nᯓ⇝☁ ${tagUser} \n*${text}*\n> ↜ الألعاب رجعت للكل⤿°\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ\n─── ❖ ── ✦ ── ❖ ───\n- 𝑠𝑒𝑒 𝑦𝑜𝑢 𝑎𝑔𝑎𝑖𝑛... ♬♪ ִ`;
}
function pinMenuStyle(tagUser){
return `• 𝑤𝑒𝑙𝑐𝑜𝑚𝑒 𝑡𝑜 𝑝𝑖𝑛 𝑚𝑒𝑛𝑢...♬♪\n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\nᯓ⇝☁ ${tagUser}\n *٭ «˖ ๋࣭𖥔التثبيت𓏲˙٠ 𓏺 ִ↜*\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *📌 ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n *٭ «˖ ๋࣭𖥔الاختيارات𓏲˙٠ 𓏺 ִ*\n> ↜ 1 - تثبيت يوم واحد 📅⤿°\n> ↜ 2 - اسبوع 📆⤿°\n> ↜ 3 - شهر 🗓️⤿°\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *📌 ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n *٭ «˖ ๋࣭𖥔ملاحظة𓏲˙٠ 𓏺 ִ*\n> ↜ ارسل الرقم فقط (1-3) ⤿°\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ\n─── ❖ ── ✦ ── ❖ ───\n- 𝑠𝑒𝑒 𝑦𝑜𝑢 𝑎𝑔𝑎𝑖𝑛... ♬♪ ִ`;
}
function commandsListStyle(tagUser, isAdminUser){
  const roleLine = isAdminUser
    ? `*✅ قائمة أوامر البوت الكاملة (مشرف) 👑*`
    : `*❌ هذا الأمر للمشرفين فقط — إليك قائمة أوامر البوت 📋*`;
  return `• 𝑤𝑒𝑙𝑐𝑜𝑚𝑒 𝑡𝑜 𝑐𝑜𝑚𝑚𝑎𝑛𝑑𝑠...♬♪\n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\nᯓ⇝☁ ${tagUser}\n${roleLine}\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🌨️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n\n*٭ «˖ ๋࣭𖥔أوامر عامة وألعاب𓏲˙٠ 𓏺 ִ*\n> ↜ !سوسو | !بروفايل | !المتصدرون | !متجر\n> ↜ !شراء <عنصر> | !استعمال <عنصر> | !العتاد\n> ↜ !منح <مبلغ> @شخص | !فيديو | !ملصق\n> ↜ !ملصق متحرك | !ملصق صوتي | !بينغ\n> ↜ !صورة (بالرد) | !نسبة رجولتي | !نسبة انوثتي\n> ↜ !اكتر ناس يحبوني | !اكتر ناس يكرهوني | !تزويج\n> ↜ !الالعاب | !اعلام | !تفكيك | !تركيب | !كتابة\n> ↜ !تخمين | !ابواب | !انسحاب | !خطف\n> ↜ !تست [رقم]\n\n*٭ «˖ ๋࣭𖥔أوامر المشرفين𓏲˙٠ 𓏺 ִ*\n> ↜ !اوامر | !تشغيل | !ايقاف | !فتح | !قفل\n> ↜ !حضر | !فك | !حظر تست | !فك تست | !حفظ تست\n> ↜ !انذار | !الغاء_انذار | !خصم | !سحب | !فلوس\n> ↜ !شارة <عدد> @شخص | !خصم شارة\n> ↜ !لقب | !الرتبة | !ترقية | !اشراف | !تنزيل\n> ↜ !تتبيت | !حفظ_صورة | !تعيين_الصحيفة\n> ↜ !تعيين_صحيفة_لونار | !تعيين_جروب_لونار\n> ↜ !طرد | !منشن | !تاج | !رابط | !اعادة_الرابط\n> ↜ !عدد | !المشرفين | !معلومات_المجموعة | !اضافة | !القاب\n\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ\n─── ❖ ── ✦ ── ❖ ───\n- 𝑠𝑒𝑒 𝑦𝑜𝑢 𝑎𝑔𝑎𝑖𝑛... ♬♪ ִ`;
}
function createProgressBar(percent) {
  let totalBlocks = 10;
  let filledBlocks = Math.round((percent / 100) * totalBlocks);
  let emptyBlocks = totalBlocks - filledBlocks;
  return "█".repeat(filledBlocks) + "░".repeat(emptyBlocks);
}

async function start(){
const { version } = await fetchLatestBaileysVersion();
const { state, saveCreds } = await useMultiFileAuthState("./auth");
const sock = makeWASocket({ version, auth:{ creds:state.creds, keys:makeCacheableSignalKeyStore(state.keys, P({level:"silent"})) }, logger:P({level:"silent"}), syncFullHistory:false, browser:["Chrome","Chrome","121.0"] });
sock.ev.on("creds.update", saveCreds);
sock.ev.on("connection.update", u=>{
  if(u.qr){ qrcode.generate(u.qr, {small:true}); }
  if(u.connection==="open") console.log("SOSO CONNECTED");
  if(u.connection==="close"){
    const code = u.lastDisconnect?.error?.output?.statusCode;
    console.log("CONNECTION ERROR:", code);
    if(code !== DisconnectReason.loggedOut) setTimeout(start, 3000);
    else console.log("⚠️ تم تسجيل الخروج، امسح auth وأعد الربط");
  }
});

setInterval(async ()=>{ try{ for(let gid in groupStats){ let s=groupStats[gid]; if(!s) continue; let elapsed=Date.now()-s.lastReset; if(elapsed>=2*60*60*1000){ if(s.count<50){ try{ let meta=await sock.groupMetadata(gid); let mentions=meta.participants.map(p=>p.id); let txt=`ميتين\nmaxer`; await sock.sendMessage(gid,{text:txt, mentions}); }catch(e){} } s.count=0; s.lastReset=Date.now(); } } }catch(e){} }, 60*1000);

setInterval(async ()=>{
  try{
    const { dateStr, yesterdayStr, hour } = getCairoTimeInfo();
    let db = getDB();
    let changed = false;

    for(let uid in db.users){
      let u = db.users[uid];
      if(!u) continue;
      if(u.streak === undefined){ u.streak = 0; changed = true; }
      if(u.dailyMsgs === undefined){ u.dailyMsgs = 0; changed = true; }
      if(u.streakDoneToday === undefined){ u.streakDoneToday = false; changed = true; }
      if(!u.streakDate){ u.streakDate = dateStr; changed = true; }

      if(u.streakDate !== dateStr){
        if(u.streakDate !== yesterdayStr || !u.streakDoneToday){
          u.streak = 0;
        }
        u.dailyMsgs = 0;
        u.streakDoneToday = false;
        u.streakDate = dateStr;
        changed = true;
      }

      if(hour === 23 && u.streak > 0 && !u.streakDoneToday && u.streakWarnedDate !== dateStr){
        u.streakWarnedDate = dateStr;
        changed = true;
        let remaining = Math.max(0, 200 - (u.dailyMsgs || 0));
        let userTag = `@${cleanId(uid) || uid.split("@")[0]}`;
        let targetChat = u.lastGroupJid || uid;
        let warnTxt = `• 𝑠𝑡𝑟𝑒𝑎𝑘 𝑤𝑎𝑟𝑛𝑖𝑛𝑔...♬♪\n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\n👤ᯓ⇝ ${userTag}\n\n*⚠️ ↜ تنبيـه الستريـك اليـومي 🔥*\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🔥 ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n\n> ⏳ باقي *ساعة واحدة فقط* على دخول اليوم الجديد (12:00 بتوقيت مصر)!\n> 💬 رسائلك اليوم: *${u.dailyMsgs || 0} / 200*\n> 📌 المتبقي لإكمال الستريك: *${remaining} رسالة*\n> 🔥 الستريك الحالي المهدد بالضياع: *〘${u.streak}〙*\n> ❌ إذا لم تكمل *200 رسالة* قبل الساعة 12:00 سيضيع كل الستريك!\n\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ\n─── ❖ ── ✦ ── ❖ ───\n- 𝑠𝑒𝑒 𝑦𝑜𝑢 𝑎𝑔𝑎𝑖𝑛... ♬♪ ִ`;
        try{
          await sock.sendMessage(targetChat, { text: warnTxt, mentions: [uid] });
        }catch(e){}
      }
    }

    if(changed) saveDB(db);
  }catch(e){}
}, 60*1000);

async function isAdmin(jid,sender){
  if(!jid.endsWith("@g.us")) return true;
  try{
    let meta = await sock.groupMetadata(jid);
    let senderClean = cleanId(sender);
    let botNum = cleanId(sock.user?.id);
    let botLid = cleanId(sock.user?.lid);
    for(let p of meta.participants){
      let pid = cleanId(p.id);
      let pjid = cleanId(p.jid);
      let plid = cleanId(p.lid);
      let matched = (senderClean && (pid === senderClean || pjid === senderClean || plid === senderClean)) || p.id === sender || p.lid === sender || p.jid === sender;
      if(matched){
        if(p.admin === "admin" || p.admin === "superadmin" || !!p.admin) return true;
      }
      if(senderClean && botLid && senderClean === botLid){
        let botEntry = meta.participants.find(x => (botNum && cleanId(x.id)===botNum) || (botLid && cleanId(x.lid)===botLid));
        if(botEntry && (botEntry.admin === "admin" || botEntry.admin === "superadmin" || !!botEntry.admin)) return true;
      }
    }
    return false;
  }catch(e){ return true; }
}

sock.ev.on("messages.upsert", async ({messages})=>{
try{
const msg=messages[0]; if(!msg||!msg.message||msg.key.fromMe) return;
const jid=msg.key.remoteJid;
const currentMsg = unwrapMessage(msg.message);
let text=(currentMsg?.conversation||currentMsg?.extendedTextMessage?.text||currentMsg?.imageMessage?.caption||currentMsg?.videoMessage?.caption||"").trim();
const sender=msg.key.participant||jid;
const tag="@"+(cleanId(sender)||sender.split("@")[0]);
getUser(sender);

if(jid.endsWith("@g.us")){
  let dbStreak = getDB();
  let uStreak = dbStreak.users[sender];
  if(uStreak){
    uStreak.lastGroupJid = jid;
    uStreak.dailyMsgs = (uStreak.dailyMsgs || 0) + 1;
    if(uStreak.dailyMsgs >= 200 && !uStreak.streakDoneToday){
      uStreak.streak = (uStreak.streak || 0) + 1;
      uStreak.streakDoneToday = true;
      dbStreak.users[sender] = uStreak;
      saveDB(dbStreak);
      try{
        let streakUpMsg = `• 𝑠𝑡𝑟𝑒𝑎𝑘 𝑢𝑝...♬♪\n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\n👤ᯓ⇝ ${tag}\n\n*🔥 ↜ مبروك! أكملت 200 رسالة اليوم ⛩️*\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🔥 ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n\n> 🔥 الستريك الحالي: *〘${uStreak.streak}〙*\n> 📌 تذكير: حافظ على 200 رسالة يومياً قبل 12:00 بتوقيت مصر!\n\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ\n─── ❖ ── ✦ ── ❖ ───\n- 𝑠𝑒𝑒 𝑦𝑜𝑢 𝑎𝑔𝑎𝑖𝑛... ♬♪ ִ`;
        await sock.sendMessage(jid, { text: streakUpMsg, mentions: [sender] });
      }catch(e){}
    }else{
      dbStreak.users[sender] = uStreak;
      saveDB(dbStreak);
    }
  }
}

if(!active[jid]) active[jid]=[];
if(!luckPending[jid]) luckPending[jid]={};
if(!pinPending[jid]) pinPending[jid]={};
if(!videoPending[jid]) videoPending[jid]={};
if(jid.endsWith("@g.us")){ if(!groupStats[jid]) groupStats[jid]={count:0, lastReset:Date.now()}; groupStats[jid].count++; }

if(text === "!اوامر" || text === "!الأوامر" || text === "!الاوامر"){
  const adm = await isAdmin(jid, sender);
  await sock.sendMessage(jid, { text: commandsListStyle(tag, adm), mentions: [sender] }, { quoted: msg });
  return;
}

// --- أوامر التست وحفظها في data.json ---
if(text === "!حظر تست"){
  if(!jid.endsWith("@g.us")){ await sock.sendMessage(jid,{text:"❌ للمجموعات فقط"}); return; }
  if(!(await isAdmin(jid,sender))){ await sock.sendMessage(jid,{text:`❌ للمشرفين فقط ${tag}`, mentions:[sender]},{quoted:msg}); return; }
  setTstBlockedInGroup(jid, true);
  await sock.sendMessage(jid,{text: buildTstBlockedMessage(tag), mentions:[sender]},{quoted:msg});
  return;
}

if(text === "!فك تست"){
  if(!jid.endsWith("@g.us")){ await sock.sendMessage(jid,{text:"❌ للمجموعات فقط"}); return; }
  if(!(await isAdmin(jid,sender))){ await sock.sendMessage(jid,{text:`❌ للمشرفين فقط ${tag}`, mentions:[sender]},{quoted:msg}); return; }
  setTstBlockedInGroup(jid, false);
  const unblockMsg = `• 𝑦𝑜𝑢 𝑐𝑎𝑛 𝑇𝑠𝑡 𝑛𝑜𝑤...♬♪\n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\nᯓ⇝☁ ${tag}\n*✅ تم فك الحظر عن الجميع⤿°*\n> ↜ التست رجعت للكل⤿°\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ\n─── ❖ ── ✦ ── ❖ ───\n- 𝑠𝑒𝑒 𝑦𝑜𝑢 𝑎𝑔𝑎𝑖𝑛... ♬♪ ִ`;
  await sock.sendMessage(jid,{text: unblockMsg, mentions:[sender]},{quoted:msg});
  return;
}

const tstMatch = text.match(/^!تست(?:\s+(\d+))?$/);
if(tstMatch){
  if(jid.endsWith("@g.us") && isTstBlockedInGroup(jid)){
    await sock.sendMessage(jid,{text: buildTstBlockedMessage(tag), mentions:[sender]},{quoted:msg});
    return;
  }
  const variant = (tstMatch[1] || "").trim();
  const savedCandidate = variant ? `tstmegumi${variant}.mp4` : "TML.mp4";
  const fallbackName = variant === "2" ? "BD.mp4" : "TML.mp4";
  const fileName = fs.existsSync(path.join(__dirname, "TstCMDLB", savedCandidate))
    ? savedCandidate
    : fallbackName;
  const candidateDirs = [
    path.join(__dirname, "TstCMDLB"),
    path.join(__dirname, "storage", "shared", "TstCMDLB"),
    "/sdcard/TstCMDLB",
    "/sdcard/Download",
    "/sdcard/Movies",
    "/sdcard/DCIM/Camera"
  ];
  function findVideoInStorage(targetName, dirs, depth = 0){
    for(const dir of dirs){
      try{
        if(!fs.existsSync(dir)) continue;
        const direct = path.join(dir, targetName);
        if(fs.existsSync(direct)) return direct;
        if(depth < 2){
          const entries = fs.readdirSync(dir, { withFileTypes: true });
          const subDirs = entries
            .filter(e => e.isDirectory() && !e.name.startsWith("."))
            .slice(0, 25)
            .map(e => path.join(dir, e.name));
          const found = findVideoInStorage(targetName, subDirs, depth + 1);
          if(found) return found;
        }
      }catch{}
    }
    return null;
  }
  const videoPath = findVideoInStorage(fileName, candidateDirs);
  if(!videoPath){
    await sock.sendMessage(jid,{text:`⚠️ لم أجد ${fileName} في المشروع ولا في مجلدات الهاتف.`},{quoted:msg});
    return;
  }
  await sock.sendMessage(jid,{ video: fs.readFileSync(videoPath), ptv: true },{quoted:msg});
  return;
}

if(text === "!حفظ تست"){
  if(!(await isAdmin(jid,sender))){
    await sock.sendMessage(jid,{text:`❌ للمشرفين فقط ${tag}`, mentions:[sender]},{quoted:msg});
    return;
  }
  if(jid.endsWith("@g.us") && isTstBlockedInGroup(jid)){
    await sock.sendMessage(jid,{text: buildTstBlockedMessage(tag), mentions:[sender]},{quoted:msg});
    return;
  }
  try{
    const ctx = currentMsg?.extendedTextMessage?.contextInfo;
    const quotedMsg = unwrapMessage(ctx?.quotedMessage) || currentMsg;
    const videoMsg = quotedMsg?.videoMessage;
    if(!videoMsg){
      await sock.sendMessage(jid,{text:"⚠️ سوي ريبلاي على فيديو أولاً."},{quoted:msg});
      return;
    }
    const savedDir = path.join(__dirname, "TstCMDLB");
    fs.mkdirSync(savedDir, { recursive: true });
    const existing = fs.readdirSync(savedDir);
    let maxNum = 0;
    for(const name of existing){
      const m = name.match(/^tstmegumi(\d+)\.mp4$/i);
      if(m) maxNum = Math.max(maxNum, Number(m[1]));
    }
    const nextNum = maxNum + 1;
    const outPath = path.join(savedDir, `tstmegumi${nextNum}.mp4`);
    const stream = await downloadContentFromMessage(videoMsg, "video");
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    fs.writeFileSync(outPath, Buffer.concat(chunks));
    await sock.sendMessage(jid,{text:`*🌙 تم حفظ الفيديو ل تست ${nextNum}🌙*`},{quoted:msg});
  }catch(err){
    console.error("[SAVE_TST_ERR]", err);
    await sock.sendMessage(jid,{text:`⚠️ فشل الحفظ: ${err?.message || err}`},{quoted:msg});
  }
  return;
}
// --- نهاية أوامر التست ---

if(text === "!سوسو" || text === "!سوسو_صورة"){
  let sosoCap = `َ 𝑤𝑒𝑙𝑐𝑜𝑚𝑒 𝑡𝑜 𝑚𝑎𝑖𝑛 𝑚𝑒𝑛𝑢...♬♪\n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\n\nᯓ⇝👤 ${tag} َ. ִ٠\n* أنـا سـوسـو𑣲، رفـيقتك في هـذا العـالم ִ\n ִَ\n★𝐼 𝑎𝑚 𝑆𝑜𝑠𝑜, 𝑦𝑜𝑢𝑟 𝑐ompanion 𝑖𝑛 𝑡ℎ𝑖𝑠 𝑤𝑜𝑟𝑙𝑑 ִ\n٠ִ\n* استخـدم الأوامـر التالـية للوصـول إلى مـختلف أقسـام البـوت ִ\n ִَ\n⤿°𝑈𝑠𝑒 𝑐ommand 𝑡𝑜 𝑎𝑐𝑐𝑒𝑠𝑠 𝑠𝑒𝑐𝑡𝑖𝑜𝑛𝑠 ִ\n«𝅄 ֹ ┈ ۪۪ ━─ ─┈─ ꜂᜔🌨️ ᜔໋ ─┈─ ─━ ִ ┈ ׁ ˒˒»ִ\n ִَ\nـ|🌟٭° ִ𝐶𝑜𝑚m𝑎𝑛𝑑 𝑙𝑖𝑠𝑡⤿°٭\n ִَ\n ٭ «˖ ๋࣭𖥔بروفايل𓏲˙٠ 𓏺 ִ\n> ↜معلوماتك وإحصائياتك⤿° ִ\n ִ\n٭ «˖ ๋࣭𖥔الالعاب𓏲˙٠ 𓏺 ִ\n> ↜جميع العاب نقابة⤿° ִ\n ִ.\n٭ «˖ ๋࣭𖥔المتصدرون𓏲˙٠ 𓏺 ִ\n> ↜ترتيب اللاعبين⤿° ִ\n ִَ\n٭ «˖ ๋࣭𖥔متجر𓏲˙٠ 𓏺 ִ\n> ↜شراء لاغراض⤿° ִ\n ִَ\n٭ «˖ ๋࣭𖥔أوامر المجموعة𓏲˙٠ 𓏺 ִ\n> ↜اكتب!أوامر_المجموعة⤿° ִ\n«𝅄 ֹ ┈ ۪۪ ━─ ─┈─ ꜂᜔🌨️ ᜔໋ ─┈─ ─━ ִ ┈ ׁ ˒˒»\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ\n─── ❖ ── ✦ ── ❖ ───\n- 𝑠𝑒𝑒 𝑦𝑜𝑢 𝑎𝑔𝑎𝑖𝑛... ♬♪ ִ`;
  if(fs.existsSync("./soso.jpg")){
    await sock.sendMessage(jid, { image: fs.readFileSync("./soso.jpg"), caption: sosoCap, mentions: [sender] }, { quoted: msg });
  }else{
    await sock.sendMessage(jid, { text: sosoCap + "\n> ⚠️ لم يتم حفظ صورة !سوسو بعد، رد على صورة بـ *!حفظ_صورة*", mentions: [sender] }, { quoted: msg });
  }
  return;
}

if(text === "!بروفايل" || text === "!ملفي"){
  let mentioned = currentMsg?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || sender;
  let u = getUser(mentioned);
  let tNum = cleanId(mentioned) || mentioned.split("@")[0];
  let targetTag = `@${tNum}`;
  let titleVal = getTitle(mentioned);
  let rankVal = getRank(mentioned);
  let levelVal = u.level || 1;
  let hkcVal = u.hkc || 0;
  let warnsVal = cleanWarnsArr(u.warns).length;
  let winsVal = u.wins || 0;
  let streakVal = u.streak || 0;
  let profileTxt = `َ 𝑤𝑒𝑙𝑐𝑜𝑚𝑒 𝑡𝑜 your 𝑝𝑟𝑜𝑓𝑖𝑙𝑒...♬♪\n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\n👤ᯓ⇝ ${targetTag}\n\n‏٭𖥔 *اللقب* 𓏲↜ *${titleVal}* 𓏺⇝🌨️ ִ\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🌨️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n ִَ\n‏٭ «˖ ๋࣭𖥔 *مستواك* 𓏲˙٠ 𓏺 ִ\n> ↜‏🌟 〘${levelVal}〙⤿° ִ\n ִ\n‏٭ «˖ ๋࣭𖥔 *الرتبة* 𓏲˙٠ 𓏺 ִ\n> ↜‏🛡️ 〘${rankVal}〙⤿° ִ\n ִ.\n\n‏٭ «˖ ๋࣭𖥔 *عدد عملات* 𓏲˙٠ 𓏺 ִ\n> ↜‏💰 〘HKC ${hkcVal}〙⤿° ִ\n ִَ\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🌨️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n ִَ\n‏٭«˖ ๋࣭𖥔 *عدد الانذارات* 𓏲˙٠ 𓏺 ִ\n> ↜‏📛 〘${warnsVal}〙⤿° ִ\n ִَ\n‏٭«˖ ๋࣭𖥔 *الانتصارات* 𓏲˙٠ 𓏺 ִ\n> ↜‏🌨️ 〘${winsVal}〙⤿° ִ\n\n٭ «˖ ๋࣭𖥔 *ستريك* 𓏲˙٠ 𓏺 ִ ✦\n> ↜‏🔥 〘${streakVal}〙 ⤿° ִ ˚₊·\n ִ«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🌨️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ\n─── ❖ ── ✦ ── ❖ ───\n- 𝑠𝑒𝑒 𝑦𝑜𝑢 𝑎𝑔𝑎𝑖𝑛... ♬♪ ִ`;
  let picPath = getPicFile(mentioned);
  if(picPath){
    await sock.sendMessage(jid, { image: fs.readFileSync(picPath), caption: profileTxt, mentions: [mentioned] }, { quoted: msg });
  }else{
    await sock.sendMessage(jid, { text: profileTxt, mentions: [mentioned] }, { quoted: msg });
  }
  return;
}

if(text === "!المتصدرون" || text === "!توب"){
  let db = getDB();
  let entries = Object.entries(db.users || {}).sort((a,b) => (b[1].hkc||0) - (a[1].hkc||0)).slice(0, 10);
  if(!entries.length){ await sock.sendMessage(jid, { text: "❌ لا توجد بيانات بعد" }); return; }
  let mentions = [];
  let txt = `┓━─━ ꧁ 🏆 المتصدرون ꧂ ━─━┏\n`;
  entries.forEach(([uid, u], i) => {
    let num = cleanId(uid) || uid.split("@")[0];
    mentions.push(uid);
    txt += `${i+1}. @${num} — 💰 ${u.hkc||0} HKC | ⭐ Lv.${u.level||1}\n`;
  });
  txt += `┛━─━ ꧁🪄سُــوٌسٍــوُ🌃꧂ ━─━┗`;
  await sock.sendMessage(jid, { text: txt, mentions });
  return;
}

if(text === "!بينغ" || text === "!ping" || text === "!اختبار"){
  await sock.sendMessage(jid, { text: `✅ البوت يعمل بنجاح ${tag}`, mentions: [sender] }, { quoted: msg });
  return;
}

if(text === "!فيديو"){
  videoPending[jid][sender] = Date.now();
  await sock.sendMessage(jid, { text: `🎬 ارسل رابط فيديو تيك توك الآن ${tag}`, mentions: [sender] }, { quoted: msg });
  return;
}

if(videoPending[jid][sender]){
  if(Date.now() - videoPending[jid][sender] > 2*60*1000){
    delete videoPending[jid][sender];
  }else if(text.includes("tiktok.com")){
    delete videoPending[jid][sender];
    try{
      const urlMatch = text.match(/https?:\/\/\S+/);
      const cleanUrl = urlMatch ? urlMatch[0] : text;
      const res = await fetch(`https://www.tikwm.com/api/?url=${encodeURIComponent(cleanUrl)}`);
      const data = await res.json();
      const videoUrl = data?.data?.play || data?.data?.hdplay;
      if(!videoUrl){
        await sock.sendMessage(jid, { text: `❌ تعذر استخراج الفيديو من الرابط ${tag}`, mentions: [sender] }, { quoted: msg });
        return;
      }
      await sock.sendMessage(jid, { video: { url: videoUrl }, mimetype: "video/mp4" }, { quoted: msg });
    }catch(e){
      await sock.sendMessage(jid, { text: `❌ حدث خطأ أثناء جلب الفيديو: ${e.message} ${tag}`, mentions: [sender] }, { quoted: msg });
    }
    return;
  }
}

if(text == "!ملصق"){
  const ctx = currentMsg?.extendedTextMessage?.contextInfo || currentMsg?.imageMessage?.contextInfo || currentMsg?.videoMessage?.contextInfo;
  const quoted = unwrapMessage(ctx?.quotedMessage);
  const imgMsg = quoted?.imageMessage || currentMsg?.imageMessage;
  const vidMsg = quoted?.videoMessage || currentMsg?.videoMessage;
  const gifDoc = quoted?.documentMessage || currentMsg?.documentMessage;
  const isGifDoc = gifDoc && (gifDoc.mimetype === "image/gif" || (gifDoc.fileName && gifDoc.fileName.toLowerCase().endsWith(".gif")));

  if(!imgMsg && !vidMsg && !isGifDoc){
    await sock.sendMessage(jid, { text: `❌ رد على صورة أو فيديو أو GIF ثم اكتب *!ملصق* ${tag}`, mentions: [sender] }, { quoted: msg });
    return;
  }

  try{
    if(imgMsg){
      const stream = await downloadContentFromMessage(imgMsg, 'image');
      let buffer = Buffer.from([]);
      for await (const chunk of stream){ buffer = Buffer.concat([buffer, chunk]); }
      if(!buffer || buffer.length === 0){
        await sock.sendMessage(jid, { text: `❌ تعذر تحميل الصورة، حاول مرة أخرى ${tag}`, mentions: [sender] }, { quoted: msg });
        return;
      }

      let stickerBuf = null;
      if(sharp){
        stickerBuf = await sharp(buffer)
          .resize(512, 512, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
          .webp({ quality: 90 })
          .toBuffer();
      }else{
        const tmpDir = "./temp_sound_sticker";
        if(!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir);
        const id = `${Date.now()}_${cleanId(sender)}`;
        const inImg = `${tmpDir}/${id}.jpg`;
        const outSticker = `${tmpDir}/${id}.webp`;
        fs.writeFileSync(inImg, buffer);
        const ffmpeg = require("fluent-ffmpeg");
        await new Promise((resolve, reject)=>{
          ffmpeg(inImg)
            .outputOptions([
              "-vcodec", "libwebp",
              "-vf", "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:-1:-1:color=0x00000000"
            ])
            .save(outSticker)
            .on("end", resolve)
            .on("error", reject);
        });
        stickerBuf = fs.readFileSync(outSticker);
        for(const f of [inImg, outSticker]){ try{ if(fs.existsSync(f)) fs.unlinkSync(f); }catch(e){} }
      }

      await sock.sendMessage(jid, { sticker: stickerBuf }, { quoted: msg });
      return;
    }

    const mediaMsg = vidMsg || gifDoc;
    const mediaType = vidMsg ? 'video' : 'document';
    const stream = await downloadContentFromMessage(mediaMsg, mediaType);
    let buffer = Buffer.from([]);
    for await (const chunk of stream){ buffer = Buffer.concat([buffer, chunk]); }
    if(!buffer || buffer.length === 0){
      await sock.sendMessage(jid, { text: `❌ تعذر تحميل الملف، حاول مرة أخرى ${tag}`, mentions: [sender] }, { quoted: msg });
      return;
    }

    const tmpDir = "./temp_sound_sticker";
    if(!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir);
    const id = `${Date.now()}_${cleanId(sender)}`;
    const ext = isGifDoc ? "gif" : "mp4";
    const inMedia = `${tmpDir}/${id}.${ext}`;
    const outSticker = `${tmpDir}/${id}.webp`;
    fs.writeFileSync(inMedia, buffer);

    const ffmpeg = require("fluent-ffmpeg");
    await new Promise((resolve, reject)=>{
      ffmpeg(inMedia)
        .setDuration(5)
        .outputOptions([
          "-vcodec", "libwebp",
          "-vf", "scale=512:512:force_original_aspect_ratio=decrease,fps=15,pad=512:512:-1:-1:color=0x00000000",
          "-loop", "0",
          "-preset", "default",
          "-an",
          "-vsync", "0"
        ])
        .save(outSticker)
        .on("end", resolve)
        .on("error", reject);
    });

    const stickerBuf = fs.readFileSync(outSticker);
    await sock.sendMessage(jid, { sticker: stickerBuf }, { quoted: msg });

    for(const f of [inMedia, outSticker]){
      try{ if(fs.existsSync(f)) fs.unlinkSync(f); }catch(e){}
    }
  }catch(e){
    await sock.sendMessage(jid, { text: `❌ فشل إنشاء الملصق: ${e.message} ${tag}`, mentions: [sender] }, { quoted: msg });
  }
  return;
}

if(text=="!ملصق متحرك"||text=="!ملصق_متحرك"){
  const ctx = currentMsg?.extendedTextMessage?.contextInfo || currentMsg?.videoMessage?.contextInfo;
  const quoted = unwrapMessage(ctx?.quotedMessage);
  let vidMsg = quoted?.videoMessage || currentMsg?.videoMessage;
  let gifDoc = quoted?.documentMessage || currentMsg?.documentMessage;
  let isGifDoc = gifDoc && (gifDoc.mimetype === "image/gif" || (gifDoc.fileName && gifDoc.fileName.toLowerCase().endsWith(".gif")));
  if(!vidMsg && !isGifDoc){
    await sock.sendMessage(jid,{text:`❌ رد على فيديو أو GIF ثم اكتب *!ملصق متحرك* ${tag}`, mentions:[sender]});
    return;
  }
  try{
    let mediaMsg = vidMsg || gifDoc;
    let mediaType = vidMsg ? 'video' : 'document';
    const stream = await downloadContentFromMessage(mediaMsg, mediaType);
    let buffer = Buffer.from([]);
    for await (const chunk of stream){ buffer = Buffer.concat([buffer, chunk]); }
    if(!buffer || buffer.length === 0){
      await sock.sendMessage(jid,{text:`❌ تعذر تحميل الملف، حاول مرة أخرى ${tag}`, mentions:[sender]});
      return;
    }

    const tmpDir = "./temp_sound_sticker";
    if(!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir);
    const id = `${Date.now()}_${cleanId(sender)}`;
    const ext = isGifDoc ? "gif" : "mp4";
    const inMedia = `${tmpDir}/${id}.${ext}`;
    const outSticker = `${tmpDir}/${id}.webp`;
    fs.writeFileSync(inMedia, buffer);

    const ffmpeg = require("fluent-ffmpeg");
    await new Promise((resolve, reject)=>{
      ffmpeg(inMedia)
        .setDuration(5)
        .outputOptions([
          "-vcodec", "libwebp",
          "-vf", "scale=512:512:force_original_aspect_ratio=decrease,fps=15,pad=512:512:-1:-1:color=0x00000000",
          "-loop", "0",
          "-preset", "default",
          "-an",
          "-vsync", "0"
        ])
        .save(outSticker)
        .on("end", resolve)
        .on("error", reject);
    });

    const stickerBuf = fs.readFileSync(outSticker);
    await sock.sendMessage(jid, { sticker: stickerBuf }, { quoted: msg });

    for(const f of [inMedia, outSticker]){
      try{ if(fs.existsSync(f)) fs.unlinkSync(f); }catch(e){}
    }
  }catch(e){
    await sock.sendMessage(jid,{text:`❌ فشل إنشاء الملصق المتحرك: ${e.message} ${tag}`, mentions:[sender]});
  }
  return;
}

if(text=="!ملصق صوتي"||text=="!ملصق_صوتي"){
  const ctx = currentMsg?.extendedTextMessage?.contextInfo || currentMsg?.videoMessage?.contextInfo;
  const quoted = unwrapMessage(ctx?.quotedMessage);
  let vidMsg = quoted?.videoMessage || currentMsg?.videoMessage;
  if(!vidMsg){
    await sock.sendMessage(jid,{text:`❌ رد على فيديو ثم اكتب *!ملصق صوتي* ${tag}`, mentions:[sender]});
    return;
  }
  try{
    const stream = await downloadContentFromMessage(vidMsg, 'video');
    let buffer = Buffer.from([]);
    for await (const chunk of stream){ buffer = Buffer.concat([buffer, chunk]); }
    if(!buffer || buffer.length === 0){
      await sock.sendMessage(jid,{text:`❌ تعذر تحميل الفيديو، حاول مرة أخرى ${tag}`, mentions:[sender]});
      return;
    }

    const tmpDir = "./temp_sound_sticker";
    if(!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir);
    const id = `${Date.now()}_${cleanId(sender)}`;
    const inVideo = `${tmpDir}/${id}.mp4`;
    const outSticker = `${tmpDir}/${id}.webp`;
    const outAudio = `${tmpDir}/${id}.ogg`;
    fs.writeFileSync(inVideo, buffer);

    const ffmpeg = require("fluent-ffmpeg");

    await new Promise((resolve, reject)=>{
      ffmpeg(inVideo)
        .setDuration(5)
        .outputOptions([
          "-vcodec", "libwebp",
          "-vf", "scale=512:512:force_original_aspect_ratio=decrease,fps=15,pad=512:512:-1:-1:color=0x00000000",
          "-loop", "0",
          "-preset", "default",
          "-an",
          "-vsync", "0"
        ])
        .save(outSticker)
        .on("end", resolve)
        .on("error", reject);
    });

    await new Promise((resolve, reject)=>{
      ffmpeg(inVideo)
        .setDuration(5)
        .noVideo()
        .audioCodec("libopus")
        .save(outAudio)
        .on("end", resolve)
        .on("error", reject);
    });

    const stickerBuf = fs.readFileSync(outSticker);
    const audioBuf = fs.existsSync(outAudio) ? fs.readFileSync(outAudio) : null;

    await sock.sendMessage(jid, { sticker: stickerBuf }, { quoted: msg });
    if(audioBuf && audioBuf.length > 0){
      await sock.sendMessage(jid, { audio: audioBuf, mimetype: "audio/ogg; codecs=opus", ptt: true }, { quoted: msg });
    }

    for(const f of [inVideo, outSticker, outAudio]){
      try{ if(fs.existsSync(f)) fs.unlinkSync(f); }catch(e){}
    }
  }catch(e){
    await sock.sendMessage(jid,{text:`❌ فشل إنشاء الملصق الصوتي: ${e.message} ${tag}`, mentions:[sender]});
  }
  return;
}

if(text==="!تشغيل"){
 if(!jid.endsWith("@g.us")){ await sock.sendMessage(jid,{text:"❌ للمجموعات فقط"}); return; }
 let adm=await isAdmin(jid,sender);
 if(!adm){ await sock.sendMessage(jid,{text:`❌ للمشرفين فقط ${tag}`, mentions:[sender]}); return; }
 setBotDisabled(jid,false);
 await sock.sendMessage(jid,{text:`َ َ • 𝑇ℎ𝑒 𝑏𝑜𝑡 ℎ𝑎𝑠 𝑏𝑒𝑒𝑛 𝑠𝑡𝑎𝑟𝑡𝑒𝑑...♬♪ \n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\n\nᯓ⇝☁ ${tag}\n\n*↜تم تشغيل سوسو من جديد اشتاقت لكم🎀🌨 𓏲˙𖥔*\n\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\n─── ❖ ── ✦ ── ❖ ───\n- 𝑠𝑒𝑒 𝑦𝑜𝑢 𝑎𝑔𝑎𝑖𝑛... ♬♪ ִ`, mentions:[sender]}); return;
}

let groupSet=getGroupSettings(jid);
if(jid.endsWith("@g.us") && groupSet.botDisabled){ return; }

if(jid.endsWith("@g.us")){
  let hasLink = text.includes("http://") || text.includes("https://") || text.includes("chat.whatsapp.com") || text.includes("www.") || text.includes(".com") || text.includes(".me/") || text.includes("t.me/");
  if(hasLink){
    let adm = await isAdmin(jid,sender);
    let ownerJid = "";
    try{ let meta = await sock.groupMetadata(jid); ownerJid = meta.owner || ""; }catch(e){}
    let botJidNum = cleanId(sock.user?.id);
    let senderNum = cleanId(sender);
    if(!adm && sender !== ownerJid && senderNum !== botJidNum){
      try{
        await sock.sendMessage(jid, { delete: msg.key });
        await sock.sendMessage(jid, { text: `❌ ممنوع روابط يا ${tag}`, mentions: [sender] });
      }catch(e){}
      return;
    }
  }
}

let contactCount = 0;
if(currentMsg?.contactsArrayMessage){ contactCount = currentMsg.contactsArrayMessage.contacts?.length || 0; }
else if(currentMsg?.contactMessage){ contactCount = 1; }
if(contactCount >= 2){
  if(jid.endsWith("@g.us")){
    let adm = await isAdmin(jid,sender);
    if(!adm){
      try{
        try{ await sock.sendMessage(jid,{delete: msg.key}); }catch(e){}
        let kickMsg = `*برا بنعالي يا مبند يامرشوم💢*\n*كبس تحت↜👇*\n\n*كلب ضائع:*\n> ↜ *تحاول تبند نقابة تانيجرو فيه سوسو دا عند امك 📛*\n\n${tag}`;
        await sock.sendMessage(jid,{text:kickMsg, mentions:[sender]});
        await sock.groupParticipantsUpdate(jid,[sender],"remove");
      }catch(e){}
      return;
    }
  }
}

if(text=="!تعيين_الصحيفة" || text=="!تعيين الصحيفة"){
  if(!jid.endsWith("@g.us")){ await sock.sendMessage(jid,{text:"❌ للمجموعات فقط"}); return; }
  if(!(await isAdmin(jid,sender))){ await sock.sendMessage(jid,{text:`❌ للمشرفين فقط ${tag}`, mentions:[sender]}); return; }
  let db=getDB(); db.newsGroup = jid; saveDB(db);
  await sock.sendMessage(jid,{text:`✅ تم تعيين هذا الجروب كـ (جروب الصحيفة) بنجاح!\n> 📌 ستصل إليه إشعارات الإنذارات والترقيات تلقائياً.`, mentions:[sender]});
  return;
}

if(text=="!تعيين_صحيفة_لونار" || text=="!تعيين صحيفة لونار" || text=="!صحيفة لونار" || text=="!صحيفة_لونار"){
  if(!jid.endsWith("@g.us")){ await sock.sendMessage(jid,{text:"❌ للمجموعات فقط"}); return; }
  if(!(await isAdmin(jid,sender))){ await sock.sendMessage(jid,{text:`❌ للمشرفين فقط ${tag}`, mentions:[sender]}); return; }
  let db=getDB(); db.lunarNewsGroup = jid; saveDB(db);
  await sock.sendMessage(jid,{text:`✅ تم تعيين هذا الجروب كـ *(صحيفة لونار)* بنجاح!\n> 📌 أي إنذار يُعطى داخل *جروب لونار* سيصل هنا تلقائياً.`, mentions:[sender]});
  return;
}

if(text=="!تعيين_جروب_لونار" || text=="!تعيين جروب لونار" || text=="!جروب لونار" || text=="!جروب_لونار"){
  if(!jid.endsWith("@g.us")){ await sock.sendMessage(jid,{text:"❌ للمجموعات فقط"}); return; }
  if(!(await isAdmin(jid,sender))){ await sock.sendMessage(jid,{text:`❌ للمشرفين فقط ${tag}`, mentions:[sender]}); return; }
  let db=getDB(); db.lunarGroup = jid; saveDB(db);
  await sock.sendMessage(jid,{text:`✅ تم تعيين هذا الجروب كـ *(جروب لونار)* بنجاح!\n> 📌 أي أمر إنذار هنا سيُرسل مباشرة إلى *صحيفة لونار*.`, mentions:[sender]});
  return;
}

if(text.startsWith("!صورة")||text.startsWith("!صوره")){
  let mentioned = currentMsg?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
  let targetId = mentioned || sender;
  let quoted = unwrapMessage(currentMsg?.extendedTextMessage?.contextInfo?.quotedMessage);
  let imgMsg = quoted?.imageMessage || currentMsg?.imageMessage;
  if(!imgMsg){
    await sock.sendMessage(jid,{text:`┓━─━ ꧁ 🖼️ صورة البروفايل ꧂ ━─━┏\n${tag}\n❌ يرجى الرد على صورة مباشرة بـ !صورة\n┛━─━ ꧁🪄سُــوٌسٍــوُ 🌃꧂ ━─━┗`, mentions:[sender]});
    return;
  }
  try{
    const stream = await downloadContentFromMessage(imgMsg, 'image');
    let buffer = Buffer.from([]);
    for await (const chunk of stream){ buffer = Buffer.concat([buffer, chunk]); }
    if(!buffer || buffer.length === 0){ await sock.sendMessage(jid,{text:`❌ فشل تحميل الصورة، حاول مرة أخرى ${tag}`, mentions:[sender]}); return; }
    let fileName = `./profile_pics/${targetId}.jpg`;
    fs.writeFileSync(fileName, buffer);
    let targetTag = mentioned ? `@${cleanId(mentioned)}` : tag;
    await sock.sendMessage(jid,{text:`• 𝑝𝑟𝑜𝑓𝑖𝑙𝑒 𝑝𝑖𝑐 𝑠𝑒𝑡...♬♪\n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\nᯓ⇝☁ ${targetTag}\n*✅ تم حفظ صورة البروفايل بنجاح*\n> ↜ راح تظهر في !بروفايل ⤿°\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ\n─── ❖ ── ✦ ── ❖ ───`, mentions: mentioned ? [sender, mentioned] : [sender]});
  }catch(e){ await sock.sendMessage(jid,{text:`❌ فشل حفظ الصورة: ${e.message}`, mentions:[sender]}); }
  return;
}

if(text=="!نسبة رجولتي" || text=="!نسبة_رجولتي" || text=="!رجولتي"){
  let mentioned = currentMsg?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
  let targetId = mentioned || sender;
  let targetTag = `@${cleanId(targetId)}`;
  let percent = Math.floor(Math.random() * 101);
  let bar = createProgressBar(percent);
  let comment = percent > 85 ? "أسطورة وفحل من العيار الثقيل 🦁🔥" : percent > 50 ? "رجل تمام التمام ومرجلة طيبة ⚔️" : "يبدو أنك تحتاج لبعض التدريب يا صديقي 😂🚶‍♂️";
  let msgText = `• 𝑚𝑎𝑛𝑙𝑖𝑛𝑒𝑠𝑠 𝑟𝑎𝑡𝑒...♬♪\n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\n👤ᯓ⇝ ${targetTag}\n\n*🛡️ ↜ قيـاس نسبة الرجـولة ⛩️*\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🦁 ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n\n> 📊 النسبة: *${percent}%*\n> 📈 الشريط: [${bar}]\n> 💬 التقييم: *${comment}*\n\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ\n─── ❖ ── ✦ ── ❖ ───\n- 𝑠𝑒𝑒 𝑦𝑜𝑢 𝑎𝑔𝑎𝑖𝑛... ♬♪ ִ`;
  await sock.sendMessage(jid, { text: msgText, mentions: [targetId] });
  return;
}

if(text=="!نسبة انوثتي" || text=="!نسبة_أنوثتي" || text=="!أنوثتي" || text=="!انوثتي"){
  let mentioned = currentMsg?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
  let targetId = mentioned || sender;
  let targetTag = `@${cleanId(targetId)}`;
  let percent = Math.floor(Math.random() * 101);
  let bar = createProgressBar(percent);
  let comment = percent > 85 ? "أنوثة طاغية وجمال ساحر وكلاسيكي 🌸 ✨" : percent > 50 ? "رقيقة ولطيفة ومظهر ممتاز 💖" : "يبدو أن الجانب الخشن طاغي عندك اليوم 😂🌹";
  let msgText = `• 𝓯𝓮𝓶𝓲𝓷𝓲𝓷𝓲𝓽𝔂 𝑟𝑎𝑡𝑒...♬♪\n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\n👤ᯓ⇝ ${targetTag}\n\n*👑 ↜ قيـاس نسبة الأنوثـة 🌸*\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *💖 ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n\n> 📊 النسبة: *${percent}%*\n>  📈 الشريط: [${bar}]\n> 💬 التقييم: *${comment}*\n\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ\n─── ❖ ── ✦ ── ❖ ───\n- 𝑠𝑒𝑒 𝑦𝑜𝑢 𝑎𝑔𝑎𝑖𝑛... ♬♪ ִ`;
  await sock.sendMessage(jid, { text: msgText, mentions: [targetId] });
  return;
}

if(text.startsWith("!شارة")||text.startsWith("!شاره")||text.startsWith("!شارات")){
  if(!jid.endsWith("@g.us")){ await sock.sendMessage(jid,{text:"❌ للمجموعات فقط"}); return; }
  if(!(await isAdmin(jid,sender))){ await sock.sendMessage(jid,{text:`❌ هذا الأمر للمشرفين فقط ${tag}`, mentions:[sender]}); return; }
  let lines = text.split("\n");
  let mentionsArr = [sender];
  let successText = `┓━─━ ꧁ 🍷 توزيع الشارات ꧂ ━─━┏\n${tag}\n`;
  let totalProcessed = 0;
  for(let line of lines){
    let lineMatch = line.match(/!(?:شارة|شاره|شارات)\s*(\d+)/);
    if(lineMatch){
      let num = parseInt(lineMatch[1]);
      if(num < 1) num = 1; if(num > 100) num = 100;
      let words = line.split(" ");
      for(let w of words){
        if(w.includes("@")){
          let numPart = w.replace(/[^0-9]/g, "");
          if(numPart){
            let target = numPart + "@s.whatsapp.net";
            let realJid = currentMsg?.extendedTextMessage?.contextInfo?.mentionedJid?.find(j => j.includes(numPart));
            if(realJid) target = realJid;
            let totalBadges = addBadge(target, num);
            if(!mentionsArr.includes(target)) mentionsArr.push(target);
            successText += `✅ تم إضافة *${num}* شارة إلى @${cleanId(target)} (الرصيد: ${totalBadges})\n`;
            totalProcessed++;
          }
        }
      }
    }
  }
  if(totalProcessed === 0){
    let mentionedJids = currentMsg?.extendedTextMessage?.contextInfo?.mentionedJid || [];
    let matchNum = text.match(/!(?:شارة|شاره|شارات)\s*(\d+)/);
    let num = matchNum ? parseInt(matchNum[1]) : 1;
    if(num < 1) num = 1; if(num > 100) num = 100;
    if(mentionedJids.length > 0){
      for(let target of mentionedJids){
        let totalBadges = addBadge(target, num);
        if(!mentionsArr.includes(target)) mentionsArr.push(target);
        successText += `✅ تم إضافة *${num}* شارة إلى @${cleanId(target)} (الرصيد: ${totalBadges})\n`;
      }
    }else{
      await sock.sendMessage(jid,{text:`❌ يرجى كتابة عدد الشارات والمنشن بالشكل الصحيح\n> مثال: !شارة 1 @شخص ${tag}`, mentions:[sender]});
      return;
    }
  }
  successText += `┛━─━ ꧁🪄سُــوٌسٍــوُ🌃꧂ ━─━┗`;
  await sock.sendMessage(jid,{text: successText, mentions: mentionsArr});
  return;
}

if(text.startsWith("!خصم شارة")||text.startsWith("!سحب شارة")||text.startsWith("!خصم_شارة")||text.startsWith("!سحب_شارة")||text.startsWith("!خصم شاره")||text.startsWith("!سحب شاره")){
  if(!jid.endsWith("@g.us")){ await sock.sendMessage(jid,{text:"❌ للمجموعات فقط"}); return; }
  if(!(await isAdmin(jid,sender))){ await sock.sendMessage(jid,{text:`❌ للمشرفين فقط ${tag}`, mentions:[sender]}); return; }
  let mentioned = currentMsg?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
  if(!mentioned){ await sock.sendMessage(jid,{text:`❌ منشن الشخص المطلوب خصم الشارات منه\n> مثال: !خصم شارة 1 @الشخص ${tag}`, mentions:[sender]}); return; }
  let numMatch = text.match(/(\d+)/);
  let num = numMatch ? parseInt(numMatch[1]) : 1;
  if(num<1) num=1;
  let totalBadges = addBadge(mentioned, -num);
  let targetTag = `@${cleanId(mentioned)}`;
  await sock.sendMessage(jid,{text:`• 𝑏𝑎𝑑𝑔𝑒 remove...♬♪\n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\nᯓ⇝☁ ${targetTag}\n*❌ تم خصم ${num} من شاراته*\n> ↜ عدد شاراته الحالية: 🍷 〘${totalBadges}〙⤿°\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ\n─── ❖ ── ✦ ── ❖ ───`, mentions:[sender, mentioned]});
  return;
}

if(text=="!تتبيت"||text=="!تثبيت"||text=="!تثبيت_رسالة"){
  if(!jid.endsWith("@g.us")){ await sock.sendMessage(jid,{text:"❌ للمجموعات فقط"}); return; }
  if(!(await isAdmin(jid,sender))){ await sock.sendMessage(jid,{text:`❌ للمشرفين فقط ${tag}`, mentions:[sender]}); return; }
  let ctx = currentMsg?.extendedTextMessage?.contextInfo;
  if(!ctx || !ctx.stanzaId){
    await sock.sendMessage(jid,{text:`┓━─━ ꧁ 📌 تثبيت ꧂ ━─━┏\n${tag}\n❌ رد على الرسالة الي تريد تثبيتها ثم اكتب !تتبيت\n┛━─━ ꧁🪄سُــوٌسٍــوُ🌃꧂ ━─━┗`, mentions:[sender]});
    return;
  }
  let quotedKey = { remoteJid: jid, fromMe: ctx.participant ? ctx.participant.includes(cleanId(sock.user?.id)) : false, id: ctx.stanzaId, participant: ctx.participant || undefined };
  pinPending[jid][sender] = {key: quotedKey, created: Date.now()};
  await sock.sendMessage(jid,{text:pinMenuStyle(tag), mentions:[sender]});
  return;
}
if(pinPending[jid][sender]){
  let choice = text.trim();
  if(["1","2","3"].includes(choice)){
    let pinData = pinPending[jid][sender];
    let duration = 86400; let label="يوم واحد";
    if(choice=="2"){ duration=7*86400; label="اسبوع"; }
    if(choice=="3"){ duration=30*86400; label="شهر"; }
    try{
      let done=false;
      try{ await sock.sendMessage(jid,{pin: pinData.key, type: 1, time: duration}); done=true; }catch(e1){ try{ await sock.chatModify({pin: {key: pinData.key, type: 1, time: duration}}, jid); done=true; }catch(e2){} }
      if(done){ await sock.sendMessage(jid,{text:`• 𝑝𝑖𝑛 𝑠𝑢𝑐𝑐𝑒𝑠𝑠...♬♪\n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\nᯓ⇝☁ ${tag}\n*✅ تم تثبيت الرسالة لمدة ${label}*\n> ↜ المدة: ${choice==1?"24 ساعة":choice==2?"7 ايام":"30 يوم"} ⤿°\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ\n─── ❖ ── ✦ ── ❖ ───`, mentions:[sender]}); }else{ await sock.sendMessage(jid,{text:`❌ فشل التثبيت - تأكد ان البوت مشرف ${tag}`, mentions:[sender]}); }
    }catch(e){ await sock.sendMessage(jid,{text:`❌ فشل: ${e.message}`, mentions:[sender]}); }
    delete pinPending[jid][sender]; return;
  }
  if(/^\d+$/.test(choice) && choice.length<=2){ await sock.sendMessage(jid,{text:`❌ اختر 1 او 2 او 3 فقط ${tag}`, mentions:[sender]}); return; }
}

if(text.startsWith("!")){
  let db=getDB(); db.commandCount = (db.commandCount||0)+1;
  if(db.commandCount>=400){ db.commandCount=0; saveDB(db); await sock.sendMessage(jid,{text:`تعبتوني 🐤💔 بس لسا سوسو بتحبكم ❤️❤️✨️`}); }else{ saveDB(db); }
}

if(text.startsWith("!لقب") || text.startsWith("!اللقب")){
 if(!(await isAdmin(jid,sender))){ await sock.sendMessage(jid,{text:`❌ للمشرفين فقط ${tag}`, mentions:[sender]}); return; }
 let mentioned = currentMsg?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
 if(!mentioned){ await sock.sendMessage(jid,{text:`منشن: !اللقب تانجيرو @الشخص ${tag}`, mentions:[sender]}); return; }
 let title = text.split(" ").slice(1).join(" ").replace(/@\d+/g,"").replace(/@\S+/g,"").trim();
 if(!title) title="بدون لقب";
 setTitle(mentioned, title);
 await sock.sendMessage(jid,{text:`✅ تم حفظ اللقب *${title}* لـ @${cleanId(mentioned)}`, mentions:[sender,mentioned]}); return;
}
if(text.startsWith("!الرتبة") || text.startsWith("!الرتبه") || text.startsWith("!رتبه") || text.startsWith("!رتبة")){
 if(!(await isAdmin(jid,sender))){ await sock.sendMessage(jid,{text:`❌ للمشرفين فقط ${tag}`, mentions:[sender]}); return; }
 let mentioned = currentMsg?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
 if(!mentioned){ await sock.sendMessage(jid,{text:`منشن: !الرتبة دوق @الشخص ${tag}`, mentions:[sender]}); return; }
 let rank = text.split(" ").slice(1).join(" ").replace(/@\d+/g,"").replace(/@\S+/g,"").trim();
 if(!rank) rank="عضو";
 setRank(mentioned, rank);
 await sock.sendMessage(jid,{text:`✅ تم حفظ الرتبة *${rank}* لـ @${cleanId(mentioned)}`, mentions:[sender,mentioned]}); return;
}
if(text=="!حفظ_صورة"||text=="!حفظ_الصورة"||text=="!حفظ_الصوره"||text=="!حفظ صورة"){
 try{
   let quoted = unwrapMessage(currentMsg?.extendedTextMessage?.contextInfo?.quotedMessage);
   let imgMsg = quoted?.imageMessage || currentMsg?.imageMessage;
   if(!imgMsg){ await sock.sendMessage(jid,{text:`┓━─━ ꧁ 🖼️ حفظ صورة ꧂ ━─━┏\n${tag}\n❌ يرجى الرد على صورة بـ !حفظ_صورة\n┛━─━ ꧁🪄سُــوٌسٍــوُ🌃꧂ ━─━┗`, mentions:[sender]}); return; }
   const stream = await downloadContentFromMessage(imgMsg, 'image');
   let buffer = Buffer.from([]);
   for await (const chunk of stream){ buffer = Buffer.concat([buffer, chunk]); }
   fs.writeFileSync("./soso.jpg", buffer);
   await sock.sendMessage(jid,{text:`┓━─━ ꧁ ✅ تم الحفظ ꧂ ━─━┏\n${tag}\n✅ تم حفظ صورة !سوسو الجديدة\n> جرب: !سوسو\n┛━─━ ꧁🪄سُــوٌسٍــوُ🌃꧂ ━─━┗`, mentions:[sender]});
 }catch(e){ await sock.sendMessage(jid,{text:`❌ فشل: ${e.message}`}); } return;
}
if(text==="!ايقاف"||text==="!إيقاف"){
 if(!jid.endsWith("@g.us")){ await sock.sendMessage(jid,{text:"❌ للمجموعات فقط"}); return; }
 let adm=await isAdmin(jid,sender);
 if(!adm){ await sock.sendMessage(jid,{text:`❌ للمشرفين فقط ${tag}`, mentions:[sender]}); return; }
 setBotDisabled(jid,true);
 let stopMsg=`َ • 𝑇ℎ𝑒 𝑏𝑜𝑡 ℎ𝑎𝑠 𝑏𝑒𝑒𝑛 𝑠𝑡𝑜𝑝𝑝𝑒𝑑...♬♪ \n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\n\nᯓ⇝☁ ${tag}\n\n✅*↜تم ايقاف البوت في هذه المجموعة𓏲˙𖥔*\n\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ\n─── ❖ ── ✦ ── ❖ ───\n- 𝑠𝑒𝑒 𝑦𝑜𝑢 𝑎𝑔𝑎𝑖𝑛... ♬♪ ִ`;
 await sock.sendMessage(jid,{text:stopMsg, mentions:[sender]}); return;
}
if(text==="!فتح"){
 if(!jid.endsWith("@g.us")){ await sock.sendMessage(jid,{text:"❌ للمجموعات فقط"}); return; }
 let adm=await isAdmin(jid,sender);
 if(!adm){ await sock.sendMessage(jid,{text:`❌ للمشرفين فقط ${tag}`, mentions:[sender]}); return; }
 try{ await sock.groupSettingUpdate(jid,"not_announcement"); let openMsg=`•  𝑜𝑝𝑒𝑛 𝑔𝑟𝑜𝑢𝑝...♬♪\n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇*\n\n\n* *تانيجرو لساتو طيوب 🌨️🎀* \n\n* *نتأسف علي قفل الشات😭💖*\n\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\n─── ❖ ── ✦ ── ❖ ───\n- 𝑦𝑜𝑢 𝑐𝑎𝑛 𝑠𝑝𝑒𝑎𝑘 𝑛𝑜𝑤... ♬♪ ִ`; await sock.sendMessage(jid,{text:openMsg}); }catch(e){ await sock.sendMessage(jid,{text:`❌ فشل: ${e.message}`}); } return;
}
if(text==="!قفل"){
 if(!jid.endsWith("@g.us")){ await sock.sendMessage(jid,{text:"❌ للمجموعات فقط"}); return; }
 let adm=await isAdmin(jid,sender);
 if(!adm){ await sock.sendMessage(jid,{text:`❌ للمشرفين فقط ${tag}`, mentions:[sender]}); return; }
 try{ await sock.groupSettingUpdate(jid,"announcement"); let closeMsg=`• 𝑐𝑙𝑜𝑠𝑒𝑑 𝑔𝑟𝑜𝑢𝑝...♬♪\n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇*\n\n\n* *شششش تم ايقاف الجروب 🌨️🎀* \n\n* *لا احد يتكلم ولا طنجره يطرده🐤🪄* \n\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\n─── ❖ ── ✦ ── ❖ ───\n- 𝑛𝑜 𝑜𝑛𝑒 𝑖𝑠 𝑠𝑝𝑒𝑎𝑘𝑖𝑛𝑔... ♬♪ ִ`; await sock.sendMessage(jid,{text:closeMsg}); }catch(e){ await sock.sendMessage(jid,{text:`❌ فشل: ${e.message}`}); } return;
}
if(text.startsWith("!حضر")){
 if(!jid.endsWith("@g.us")){ await sock.sendMessage(jid,{text:"❌ للمجموعات فقط"}); return; }
 if(!(await isAdmin(jid,sender))){ await sock.sendMessage(jid,{text:`❌ للمشرفين فقط ${tag}`, mentions:[sender]}); return; }
 let target=currentMsg?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
 if(target){ banUserGames(jid,target); if(!blockedWarned[jid]) blockedWarned[jid]={}; delete blockedWarned[jid][target]; await sock.sendMessage(jid,{text:bannedStyle(`@${cleanId(target)}`), mentions:[target]}); }else{ setGroupLocked(jid,true); blockedWarned[jid]={}; await sock.sendMessage(jid,{text:bannedStyle(tag), mentions:[sender]}); }
 return;
}
if(text.startsWith("!فك")){
 if(!jid.endsWith("@g.us")){ await sock.sendMessage(jid,{text:"❌ للمجموعات فقط"}); return; }
 if(!(await isAdmin(jid,sender))){ await sock.sendMessage(jid,{text:`❌ للمشرفين فقط ${tag}`, mentions:[sender]}); return; }
 let target=currentMsg?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
 if(target){ unbanUserGames(jid,target); if(blockedWarned[jid]) delete blockedWarned[jid][target]; await sock.sendMessage(jid,{text:unbannedStyle(`@${cleanId(target)}`, `✅ تم فك الحظر عن @${cleanId(target)}⤿°`), mentions:[sender,target]}); }else{ setGroupLocked(jid,false); clearBannedGames(jid); blockedWarned[jid]={}; await sock.sendMessage(jid,{text:unbannedStyle(tag, `✅ تم فك الحظر عن الجميع⤿°`), mentions:[sender]}); }
 return;
}
const blockedGamesPrefixes = ["!اعلام","!أعلام","!تفكيك","!تركيب","!كتابه","!كتابة","!خطف","!انسحاب","!تخمين","!ابواب","!الالعاب","!الألعاب","!العاب","!اكتر","!اكثر","!تتبيت","!تثبيت","!شارة","!شاره","!خصم شارة","!سحب شارة","!خصم_شارة","!سحب_شارة","!صورة","!صوره","!نسبة رجولتي","!نسبة_رجولتي","!رجولتي","!نسبة انوثتي","!نسبة_أنوثتي","!أنوثتي","!انوثتي"];
if(jid.endsWith("@g.us") && (groupSet.gamesLocked || (groupSet.bannedGames&&groupSet.bannedGames.includes(sender)))){
 let adm=await isAdmin(jid,sender);
 if(!adm){
   let isBlockedGame = blockedGamesPrefixes.some(p=> text.startsWith(p)) || text.includes("تلقائي");
   if(isBlockedGame){ if(!blockedWarned[jid]) blockedWarned[jid]={}; if(blockedWarned[jid][sender]){ return; } blockedWarned[jid][sender]=true; await sock.sendMessage(jid,{text:bannedStyle(tag), mentions:[sender]}); return; }
   if(!text.startsWith("!") && active[jid].length>0){ return; }
 }
}

if(text=="!اكتر ناس يحبوني"||text=="!اكثر ناس يحبوني"||text=="!أكثر ناس يحبوني"){
 try{
  let meta=await sock.groupMetadata(jid);
  let members=meta.participants.map(p=>p.id).filter(id=>cleanId(id)!==cleanId(sender) && !cleanId(id).includes(cleanId(sock.user?.id)));
  let shuffled=members.sort(()=>0.5-Math.random()).slice(0,10);
  if(shuffled.length<1){ await sock.sendMessage(jid,{text:`❌ ما في اعضاء`, mentions:[sender]}); return; }
  let list=shuffled.map(id=>{ return {id, love: Math.floor(Math.random()*31)+70}; }).sort((a,b)=>b.love-a.love);
  let mentions=[sender,...list.map(x=>x.id)];
  let txt=`• 𝑦𝑜𝑢 𝑎𝑟𝑒 𝑙𝑜𝑣𝑒𝑑...♬♪\n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\nᯓ⇝☁ ${tag}\n *٭ «˖ ๋࣭𖥔اكتر ناس يحبوني𓏲˙٠ 𓏺 ִ↜*\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🌨️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n`;
  list.forEach((x,i)=>{ let emoji = x.love>=95?"❤️‍🔥":x.love>=85?"❤️":"🩷"; txt+=`${i+1}. @${cleanId(x.id)} ↜ ${x.love}% ${emoji} ⤿°\n`; });
  txt+=`«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🌨️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n *٭ «˖ ๋࣭𖥔ملاحظة𓏲˙٠ 𓏺 ִ* \n> ↜ كلهم يحبوك بس بنسب مختلفة 😭💖⤿°\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ\n─── ❖ ── ✦ ── ❖ ───\n- 𝑠𝑒𝑒 𝑦𝑜𝑢 𝑎𝑔𝑎𝑖𝑛... ♬♪ ִ`;
  await sock.sendMessage(jid,{text:txt, mentions});
 }catch(e){} return;
}
if(text=="!اكتر ناس يكرهوني"||text=="!اكثر ناس يكرهوني"||text=="!أكثر ناس يكرهوني"||text=="!اكتر ناس يكرهونى"){
 try{
  let meta=await sock.groupMetadata(jid);
  let members=meta.participants.map(p=>p.id).filter(id=>cleanId(id)!==cleanId(sender) && !cleanId(id).includes(cleanId(sock.user?.id)));
  let shuffled=members.sort(()=>0.5-Math.random()).slice(0,10);
  if(shuffled.length<1){ await sock.sendMessage(jid,{text:`❌ ما في اعضاء`, mentions:[sender]}); return; }
  let list=shuffled.map(id=>{ return {id, hate: Math.floor(Math.random()*41)+60}; }).sort((a,b)=>b.hate-a.hate);
  let mentions=[sender,...list.map(x=>x.id)];
  let txt=`• 𝑦𝑜𝑢 𝑎𝑟𝑒 ℎ𝑎𝑡𝑒𝑑...♬♪\n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\nᯓ⇝☁ ${tag}\n *٭ «˖ ๋࣭𖥔اكتر ناس يكرهوني𓏲˙٠ 𓏺 ִ↜*\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🌨️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n`;
  list.forEach((x,i)=>{ let emoji = x.hate>=90?"💔":x.hate>=75?"😒":"😑"; txt+=`${i+1}. @${cleanId(x.id)} ↜ ${x.hate}% ${emoji} ⤿°\n`; });
  txt+=`«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🌨️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n *٭ «˖ ๋࣭𖥔ملاحظة𓏲˙٠ 𓏺 ִ* \n> ↜ لا تزعل كلهم يمزحو معك 😂💔⤿°\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ\n─── ❖ ── ✦ ── ❖ ───\n- 𝑠𝑒𝑒 𝑦𝑜𝑢 𝑎𝑔𝑎𝑖𝑛... ♬♪ ִ`;
  await sock.sendMessage(jid,{text:txt, mentions});
 }catch(e){} return;
}
if(luckPending[jid][sender]){
 let num=text.trim(); if(!/^[1-3]$/.test(num)){ await sock.sendMessage(jid,{text:`┓━─━ ꧁ 🍀 بطاقة الحظ ꧂ ━─━┏\n${tag}\n❌ اختر رقم من 1 لـ 3 فقط\n┛━─━ ꧁🪄سُــوٌسٍــوُ🌃꧂ ━─━┗`, mentions:[sender]}); return; }
 let choice=parseInt(num); let reward=getRandomReward(); let db=getDB();
 if(reward.type==="HKC"){
   db.users[sender].hkc+=reward.amount; saveDB(db); delete luckPending[jid][sender];
   let rarity=reward.amount>=1600?"💎 أسطوري نادر جدا":reward.amount>=1200?"🔮 نادر":reward.amount>=800?"✨ متوسط":"🎀 عادي";
   let txt=`┓━─━ ꧁ 🍀 بطاقة الحظ ꧂ ━─━┏\n${tag}\n\n🎲 اخترت الصندوق *${choice}*\n> ‏🎰 لف العجلة...\n> ‏${rarity}\n> ‏💰 ربحت *${reward.amount} HKC* 💸\n> ‏💳 رصيدك: ${db.users[sender].hkc} HKC\n┛━─━ ꧁🪄سُــوٌسٍــوُ🌃꧂ ━─━┗`;
   await sock.sendMessage(jid,{text:txt, mentions:[sender]}); return;
 }else{
   addXP(sender,reward.amount); db=getDB(); delete luckPending[jid][sender];
   let rarity=reward.amount>=350?"💎 أسطوري!":reward.amount>=200?" 🔮 نادر":reward.amount>=100?"✨ متوسط":"🎀 عادي";
   let txt=`┓━─━ ꧁ 🍀 بطاقة الحظ ꧂ ━─━┏\n${tag}\n\n🎲 اخترت الصندوق *${choice}*\n> ‏🎰 لف العجلة...\n> ‏${rarity}\n> ‏⭐ ربحت *${reward.amount} XP* 🚀\n> ‏📊 لفلك: ${db.users[sender].level}\n┛━─━ ꧁🪄سُــوٌسٍــوُ🌃꧂ ━─━┗`;
   await sock.sendMessage(jid,{text:txt, mentions:[sender]}); return;
 }
}

if(!text.startsWith("!") && active[jid].length>0){
 let idx=active[jid].findIndex(g=>!g.locked&&!g.withdrawn.has(sender)&&g.answer.trim()===text.trim());
 if(idx!==-1){
  let g=active[jid][idx]; g.locked=true; active[jid].splice(idx,1); let db=getDB(); db.users[sender].wins++; db.users[sender].hkc+=10; db.users[sender].xp+=15; saveDB(db); addXP(sender,15);
  await sock.sendMessage(jid,{text:winnerStyle(tag,g.type,g.orig||g.answer), mentions:[sender]});
  if(g.auto){ setTimeout(async ()=>{ try{ if(active[jid].length>0) return; if(g.type==="تفكيك"){ let w=animeChars[Math.floor(Math.random()*animeChars.length)]; active[jid].push({answer:w.split("").join(" "), orig:w, type:"تفكيك", withdrawn:new Set(), locked:false, auto:true, createdAt:Date.now()}); await sock.sendMessage(jid,{text:gameStyle(tag,"تفكيك",w), mentions:[sender]}); }else if(g.type==="تركيب"){ let w=animeChars[Math.floor(Math.random()*animeChars.length)]; let spaced = w.split("").join(" "); active[jid].push({answer:w, orig:spaced, type:"تركيب", withdrawn:new Set(), locked:false, auto:true, createdAt:Date.now()}); await sock.sendMessage(jid,{text:gameStyle(tag,"تركيب",spaced), mentions:[sender]}); }else if(g.type==="كتابة"){ let word=typingWords[Math.floor(Math.random()*typingWords.length)]; active[jid].push({answer:word, type:"كتابة", withdrawn:new Set(), locked:false, auto:true, createdAt:Date.now()}); await sock.sendMessage(jid,{text:gameStyle(tag,"كتابة",word), mentions:[sender]}); }else if(g.type==="أعلام"){ let f=flags[Math.floor(Math.random()*flags.length)]; active[jid].push({answer:f.name, type:"أعلام", withdrawn:new Set(), locked:false, auto:true, createdAt:Date.now(), orig:f.flag}); await sock.sendMessage(jid,{text:gameStyle(tag,"أعلام",f.flag), mentions:[sender]}); } }catch(e){} }, 1500); }
  return;
 }else{ return; }
}

if(text.startsWith("!انذار")||text.startsWith("!إنذار")||text.startsWith("!اندار")){
 if(!jid.endsWith("@g.us")){ await sock.sendMessage(jid,{text:"❌ للمجموعات فقط"}); return; }
 if(!(await isAdmin(jid,sender))){ await sock.sendMessage(jid,{text:`❌ للمشرفين فقط ${tag}`, mentions:[sender]}); return; }
 let target = currentMsg?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
 if(!target){ await sock.sendMessage(jid,{text:`❌ منشن الشخص المطلوب إنذاره\n> مثال: !انذار @الشخص السبب ${tag}`, mentions:[sender]}); return; }

 let parts = text.split(" ").slice(1).filter(p => !p.includes("@"));
 let reason = parts.length > 0 ? parts.join(" ") : "مخالفة قوانين النقابة";
 let details = parts.length > 0 ? `تجاوز الأنظمة بسبب: (${parts.join(" ")})` : "تجاوز الأنظمة وتعليمات الإدارة";

 let db = getDB();
 if(!db.users[target]) db.users[target]={level:1,xp:0,hkc:0,wins:0,losses:0,inventory:[],energy:100,warns:[],badges:0,streak:0,dailyMsgs:0,streakDate:getCairoTimeInfo().dateStr,streakDoneToday:false,streakWarnedDate:"",lastGroupJid:""};
 if(!db.users[target].warns) db.users[target].warns=[];
 db.users[target].warns = cleanWarnsArr(db.users[target].warns);
 db.users[target].warns.push(Date.now());
 saveDB(db);

 let nowStr = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
 let adminTag = tag;
 let targetTag = `@${cleanId(target)}`;
 let isLunarGroup = db.lunarGroup && jid === db.lunarGroup;

 let warnForm = isLunarGroup
 ? `*✦━━━━━ •❪🌙❫• ━━━━━✦*
*◈🌙 صـحـيـفـة لـونـار (LUNAR) 🌙◈*
*"بِّسْمَ آللَّهَ آلرَّحْمَنِ آلرَّحِيمَ"*

*⏤⏤⏤⏤⏤⏤⏤⏤⏤⏤⏤⏤⏤*
> 『⚖️ ❝الإنـذارُ ليـس عـقابًا، بل فرصـةٌ أخـيرةٌ لـتصحيـح الـمسار
> فمـن احتـرم القـوانيـنَ حـفظَ مـكانتَه
> ومـن اسـتهـانَ بها تحمّـلَ عـواقبَ أفعـالـه❞ 🌙 』
༺ ✦ ༻ ⏤⏤⏤⏤⏤ ༺ ✦ ༻
*٭【˙◜💠 انذار لونار 💠◞】*
(${targetTag})
📌 سـبب الانـذار:
> ٭ *〔${reason}〕⤿°*
📝 تـفاصيـل الحـالـة:
> ٭ *〔${details}〕*⤿°
📅 تـاريـخ الـقـرار:
> ٭ *〔${nowStr}〕*⤿°
👤 الـمشرف الـمسـؤول:
> ٭ *〔${adminTag}〕*⤿°
*✦━━━━━ •❪⚖️❫• ━━━━━✦*
*【 🌙 LUNAR • HINOKAMI 】*`
 : `*✦━━━━━ •❪🏛️❫• ━━━━━✦*
*"بِّسْمَ آللَّهَ آلرَّحْمَنِ آلرَّحِيمَ"*

*⏤⏤⏤⏤⏤⏤⏤⏤⏤⏤⏤⏤⏤*
> 『⚖️ ❝الإنـذارُ ليـس عـقابًا، بل فرصـةٌ أخـيرةٌ لـتصحيـح الـمسار
> فمـن احتـرم القـوانيـنَ حـفظَ مـكانتَه
> ومـن اسـتهـانَ بها تحمّـلَ عـواقبَ أفعـالـه❞ ⛩️ 』
༺ ✦ ༻ ⏤⏤⏤⏤⏤ ༺ ✦ ༻
*٭【˙◜💠 الانذار 💠◞】*
(${targetTag})
📌 سـبب الانـذار:
> ٭ *〔${reason}〕⤿°*
📝 تـفاصيـل الحـالـة:
> ٭ *〔${details}〕*⤿°
📅 تـاريـخ الـقـرار:
> ٭ *〔${nowStr}〕*⤿°
👤 الـمشرف الـمسـؤول:
> ٭ *〔${adminTag}〕*⤿°
*✦━━━━━ •❪⚖️❫• ━━━━━✦*
*【  ادارة نـقـابـة ⛩️ H I N O KAMI 】*`;

 let targetNewsJid = isLunarGroup ? (db.lunarNewsGroup || db.newsGroup || jid) : (db.newsGroup || jid);
 try {
   await sock.sendMessage(targetNewsJid, { text: warnForm, mentions: [target, sender] });
   if(targetNewsJid !== jid){
     await sock.sendMessage(jid, { text: `✅ تم إرسال استمارة الإنذار بنجاح إلى ${isLunarGroup ? "صحيفة لونار 🌙" : "جروب الصحيفة"} ${tag}`, mentions: [sender] });
   }
 } catch(e) {
   await sock.sendMessage(jid, { text: `✅ تم الإنذار ولكن تعذر إرسالها للصحيفة: ${e.message}`, mentions: [sender] });
 }
 return;
}

if(text.startsWith("!الغاء_انذار")||text.startsWith("!الغاء انذار")){
 if(!jid.endsWith("@g.us")){ await sock.sendMessage(jid,{text:"❌ للمجموعات فقط"}); return; }
 if(!(await isAdmin(jid,sender))){ await sock.sendMessage(jid,{text:`❌ للمشرفين فقط ${tag}`, mentions:[sender]}); return; }
 let target=currentMsg?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
 if(!target){ await sock.sendMessage(jid,{text:`❌ منشن`, mentions:[sender]}); return; }
 let db=getDB(); if(!db.users[target]) db.users[target]={level:1,xp:0,hkc:0,wins:0,losses:0,inventory:[],energy:100,warns:[],badges:0,streak:0,dailyMsgs:0,streakDate:getCairoTimeInfo().dateStr,streakDoneToday:false,streakWarnedDate:"",lastGroupJid:""}; if(!db.users[target].warns) db.users[target].warns=[]; db.users[target].warns=cleanWarnsArr(db.users[target].warns);
 if(db.users[target].warns.length===0){ await sock.sendMessage(jid,{text:`❌ @${cleanId(target)} ما عنده انذارات`, mentions:[sender,target]}); return; }
 db.users[target].warns.pop(); saveDB(db);
 await sock.sendMessage(jid,{text:`✅ تم الغاء انذار من @${cleanId(target)}\n> المتبقية: ${db.users[target].warns.length}`, mentions:[sender,target]}); return;
}
if(text.startsWith("!خصم")||text.startsWith("!سحب")){
 if(!jid.endsWith("@g.us")){ await sock.sendMessage(jid,{text:"❌ للمجموعات فقط"}); return; }
 if(!(await isAdmin(jid,sender))){ await sock.sendMessage(jid,{text:`❌ للمشرفين فقط ${tag}`, mentions:[sender]}); return; }
 let target=currentMsg?.extendedTextMessage?.contextInfo?.mentionedJid?.[0]; let m=text.match(/!(?:خصم|سحب)\s*(\d+)/); let amount=m?parseInt(m[1]):null;
 if(!target){ await sock.sendMessage(jid,{text:`❌ منشن`, mentions:[sender]}); return; }
 if(!amount){ await sock.sendMessage(jid,{text:`❌ اكتب المبلغ`, mentions:[sender]}); return; }
 let db=getDB(); if(!db.users[target]) db.users[target]={level:1,xp:0,hkc:0,wins:0,losses:0,inventory:[],energy:100,warns:[],badges:0,streak:0,dailyMsgs:0,streakDate:getCairoTimeInfo().dateStr,streakDoneToday:false,streakWarnedDate:"",lastGroupJid:""}; if(db.users[target].hkc<amount){ await sock.sendMessage(jid,{text:`❌ رصيد غير كافي`, mentions:[sender,target]}); return; }
 db.users[target].hkc-=amount; saveDB(db); await sock.sendMessage(jid,{text:`┓━─━ ꧁ 💸 خصم ꧂ ━─━┏\n${tag}\n✅ تم خصم *${amount} HKC* من @${cleanId(target)}\n┛━─━ ꧁🪄سُــوٌسٍــوُ🌃꧂ ━─━┗`, mentions:[sender,target]}); return;
}
if(text.startsWith("!منح")){
 let target=currentMsg?.extendedTextMessage?.contextInfo?.mentionedJid?.[0]; let m=text.match(/!منح\s*(\d+)/); let amount=m?parseInt(m[1]):null;
 if(!target){ await sock.sendMessage(jid,{text:`❌ منشن`, mentions:[sender]}); return; }
 if(!amount){ await sock.sendMessage(jid,{text:`❌ اكتب المبلغ`, mentions:[sender]}); return; }
 let db=getDB(); if(!db.users[sender]) db.users[sender]={level:1,xp:0,hkc:0,wins:0,losses:0,inventory:[],energy:100,warns:[],badges:0,streak:0,dailyMsgs:0,streakDate:getCairoTimeInfo().dateStr,streakDoneToday:false,streakWarnedDate:"",lastGroupJid:""}; if(!db.users[target]) db.users[target]={level:1,xp:0,hkc:0,wins:0,losses:0,inventory:[],energy:100,warns:[],badges:0,streak:0,dailyMsgs:0,streakDate:getCairoTimeInfo().dateStr,streakDoneToday:false,streakWarnedDate:"",lastGroupJid:""};
 if(db.users[sender].hkc<amount){ await sock.sendMessage(jid,{text:`❌ رصيدك غير كافي`, mentions:[sender,target]}); return; }
 db.users[sender].hkc-=amount; db.users[target].hkc+=amount; saveDB(db); await sock.sendMessage(jid,{text:`┓━─━ ꧁ 🎁 منح ꧂ ━─━┏\n${tag}\n✅ تم منح *${amount} HKC* إلى @${cleanId(target)}\n┛━─━ ꧁🪄سُــوٌسٍــوُ🌃꧂ ━─━┗`, mentions:[sender,target]}); return;
}

if(text.startsWith("!فلوس")){
  if(!jid.endsWith("@g.us")){ await sock.sendMessage(jid,{text:"❌ للمجموعات فقط"}); return; }
  if(!(await isAdmin(jid,sender))){ await sock.sendMessage(jid,{text:`❌ هذا الأمر للمشرفين فقط ${tag}`, mentions:[sender]}); return; }
  let db = getDB();
  let lines = text.split("\n");
  let mentionsArr = [sender];
  let successText = `┓━─━ ꧁ 💰 توزيع الفلوس ꧂ ━─━┏\n${tag}\n`;
  let totalProcessed = 0;

  for(let line of lines){
    let matchNum = line.match(/!فلوس\s*(\d+)/);
    if(matchNum){
      let amount = parseInt(matchNum[1]);
      let mentionedJids = currentMsg?.extendedTextMessage?.contextInfo?.mentionedJid || [];
      if(mentionedJids.length > 0){
        for(let target of mentionedJids){
          if(!db.users[target]) db.users[target]={level:1,xp:0,hkc:0,wins:0,losses:0,inventory:[],energy:100,warns:[],badges:0,streak:0,dailyMsgs:0,streakDate:getCairoTimeInfo().dateStr,streakDoneToday:false,streakWarnedDate:"",lastGroupJid:""};
          db.users[target].hkc += amount;
          if(!mentionsArr.includes(target)) mentionsArr.push(target);
          successText += `✅ تم إضافة *${amount} HKC* إلى @${cleanId(target)}\n`;
          totalProcessed++;
        }
      } else {
        let parts = line.replace(/!فلوس\s*\d+/, "").trim();
        if(parts && db.titles){
          let foundTarget = null;
          for(let uid in db.titles){
            if(db.titles[uid].toLowerCase() === parts.toLowerCase() || db.titles[uid].toLowerCase().includes(parts.toLowerCase())){
              foundTarget = uid;
              break;
            }
          }
          if(foundTarget){
            if(!db.users[foundTarget]) db.users[foundTarget]={level:1,xp:0,hkc:0,wins:0,losses:0,inventory:[],energy:100,warns:[],badges:0,streak:0,dailyMsgs:0,streakDate:getCairoTimeInfo().dateStr,streakDoneToday:false,streakWarnedDate:"",lastGroupJid:""};
            db.users[foundTarget].hkc += amount;
            if(!mentionsArr.includes(foundTarget)) mentionsArr.push(foundTarget);
            successText += `✅ تم إضافة *${amount} HKC* إلى صاحب اللقب [${parts}] (@${cleanId(foundTarget)})\n`;
            totalProcessed++;
          } else {
            successText += `❌ لم يتم العثور على عضو باللقب: (${parts})\n`;
          }
        }
      }
    }
  }

  if(totalProcessed === 0){
    await sock.sendMessage(jid,{text:`❌ يرجى كتابة المبلغ والمنشن أو اللقب بالشكل الصحيح\n> مثال: !فلوس 300 @شخص\n> أو: !فلوس 300 ريزا ${tag}`, mentions:[sender]});
    return;
  }

  saveDB(db);
  successText += `┛━─━ ꧁🪄سُــوٌسٍــوُ🌃꧂ ━─━┗`;
  await sock.sendMessage(jid,{text: successText, mentions: mentionsArr});
  return;
}

if(text=="!العتاد"||text=="!عتاد"){
 let db=getDB(); let u=db.users[sender];
 if(!u.inventory||u.inventory.length===0){ await sock.sendMessage(jid,{text:`┓━─━ ꧁ 🎒 حقيبتك ꧂ ━─━┏\n${tag}\n✧ *الحقيبة فارغة* 😔\n┛━─━ ꧁🪄سُــوٌسٍــوُ🌃꧂ ━─━┗`, mentions:[sender]}); return; }
 let counts={}; u.inventory.forEach(it=>{ counts[it]=(counts[it]||0)+1; });
 let t=`┓━─━ ꧁ 🎒 حقيبتك ꧂ ━─━┏\n${tag}\n`;
 for(let k in counts){ t+=`✧ *${k}*${counts[k]>1?` x${counts[k]}`:''}\n`; }
 t+=`┛━─━ ꧁🪄سُــوٌسٍــوُ🌃꧂ ━─━┗`;
 await sock.sendMessage(jid,{text:t, mentions:[sender]}); return;
}

      // START_STORE
      if(text==="!متجر"){
        const cap=`َ• 𝑤𝑒𝑙𝑐𝑜𝑚𝑒 𝑡𝑜 𝑠𝑡𝑜𝑟𝑒...♬♪\n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\n\n *٭ «˖ ๋࣭𖥔الاسم𓏲˙٠ 𓏺 ִ* \n> ↜٭ *زخارف الرموز وتعبيرات𓏲˙𖥔*\n\n *٭ «˖ ๋࣭𖥔النوع𓏲˙٠ 𓏺 ִ* \n> *↜٭ ملصقـات𓏲˙𖥔* \n\n *٭ «˖ ๋࣭𖥔السعر𓏲˙٠ 𓏺 ִ* \n> *↜٭ 1000 𝐻𝐾𝐶⤿°*\n\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🌨️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n\n *٭ «˖ ๋࣭𖥔الاسم𓏲˙٠ 𓏺 ִ* \n> ↜٭ *ختم اللقب𓏲˙𖥔*\n\n *٭ «˖ ๋࣭𖥔النوع𓏲˙٠ 𓏺 ִ* \n> *↜٭ تغير اللقب𓏲˙𖥔* \n\n *٭ «˖ ๋࣭𖥔السعر𓏲˙٠ 𓏺 ִ* \n> *↜٭ 1500 𝐻𝐾𝐶⤿°*\n\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🌨️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n *٭ «˖ ๋࣭𖥔الاسم𓏲˙٠ 𓏺 ִ* \n> ↜٭ *محو الانذار𓏲˙𖥔*\n\n *٭ «˖ ๋࣭𖥔النوع𓏲˙٠ 𓏺 ִ* \n> *↜٭ الغاء انذار 𓏲˙𖥔* \n\n *٭ «˖ ๋࣭𖥔السعر𓏲˙٠ 𓏺 ִ* \n> *↜٭ 400 𝐻𝐾𝐶⤿°*\n\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🌨️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n *٭ «˖ ๋࣭𖥔الاسم𓏲˙٠ 𓏺 ִ* \n> ↜٭ *درع الحماية𓏲˙𖥔*\n> *↜٭ حماية من الانذار𓏲˙𖥔* \n\n *٭ «˖ ๋࣭𖥔السعر𓏲˙٠ 𓏺 ִ* \n> *↜٭ 670 𝐻𝐾𝐶⤿°*\n\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🌨️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n *٭ «˖ ๋࣭𖥔الاسم𓏲˙٠ 𓏺 ִ* \n> ↜٭ *مرسوم الانذار𓏲˙𖥔*\n\n *٭ «˖ ๋࣭𖥔النوع𓏲˙٠ 𓏺 ִ* \n> *↜٭ اعطاء انذار للاحد𓏲˙𖥔* \n\n *٭ «˖ ๋࣭𖥔السعر𓏲˙٠ 𓏺 ִ* \n> *↜٭ 500 𝐻𝐾𝐶⤿°*\n\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🌨️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n\n *٭ «˖ ๋࣭𖥔الاسم𓏲˙٠ 𓏺 ִ* \n> ↜٭ *رتبة النخبة𓏲˙𖥔*\n\n *٭ «˖ ๋࣭𖥔النوع𓏲˙٠ 𓏺 ִ* \n> *↜٭ الحصول علي 𝑉𝐼𝑃⤿°* \n\n *٭ «˖ ๋࣭𖥔السعر𓏲˙٠ 𓏺 ִ* \n> *↜٭ 7000 𝐻𝐾𝐶⤿°*\n\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🌨️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n*٭ «˖ ๋࣭𖥔الاسم𓏲˙٠ 𓏺 ִ* \n> ↜٭ *مقابلة النخبة𓏲˙𖥔*\n\n *٭ «˖ ๋࣭𖥔النوع𓏲˙٠ 𓏺 ִ* \n> *↜٭ 𝑖𝑛𝑡𝑒𝑟𝑣𝑖𝑒𝑤⤿°* \n\n *٭ «˖ ๋࣭𖥔السعر𓏲˙٠ 𓏺 ִ* \n> *↜٭ 10000 𝐻𝐾𝐶⤿°*\n\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🌨️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n *٭ «˖ ๋࣭𖥔الاسم𓏲˙٠ 𓏺 ִ* \n> ↜٭ *صندوق الغنائم*⤿°\n\n *٭ «˖ ๋࣭𖥔النوع𓏲˙٠ 𓏺 ִ* \n> *↜٭ جائزه عشوائيه𓏲˙𖥔* \n\n *٭ «˖ ๋࣭𖥔السعر𓏲˙٠ 𓏺 ִ* \n> *↜٭ 700 𝐻𝐾𝐶 ⤿°*\n\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🌨️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n *٭ «˖ ๋࣭𖥔الاسم𓏲˙٠ 𓏺 ִ* \n> ↜٭ *بطاقة الحظ𓏲˙𖥔*\n\n *٭ «˖ ๋࣭𖥔النوع𓏲˙٠ 𓏺 ִ* \n> *٭الحصول علي عملات اضافيه𓏲˙𖥔* \n\n *٭ «˖ ๋࣭𖥔السعر𓏲˙٠ 𓏺 ִ* \n> *↜٭500 𝐻𝐾𝐶⤿°*\n\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🌨️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n*٭ «˖ ๋࣭𖥔الاسم𓏲˙٠ 𓏺 ִ* \n> ↜٭ *ختم اللقب الاعلي𓏲˙𖥔*\n\n *٭ «˖ ๋࣭𖥔النوع𓏲˙٠ 𓏺 ִ* \n> *↜٭ يختم لقبك لك فقط𓏲˙𖥔* \n\n *٭ «˖ ๋࣭𖥔السعر𓏲˙٠ 𓏺 ִ* \n> *↜٭ 3300 𝐻𝐾𝐶⤿°*\n\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🌨️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n\n *٭ «˖ ๋࣭𖥔 ملاحظة𓏲˙٠ 𓏺 ִ↜* \n> ↜لشراء العناصر في المتجر ضيف امر التالي\n> ↜ *!شراء <اسم العنصر>* | *!استعمال <اسم العنصر>*\n\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ\n─── ❖ ── ✦ ── ❖ ───\n- 𝑠𝑒𝑒 𝑦𝑜𝑢 𝑎𝑔𝑎𝑖𝑛... ♬♪ ִ`;
        await sock.sendMessage(jid,{text:cap,mentions:[sender]},{quoted:msg}); return;
      }
      if(text.startsWith("!شراء")){
        const raw=text.replace(/^!شراء\s*/,"").trim();
        const items=[
          {name:"زخارف الرموز وتعبيرات",keys:["زخارف","رموز","تعبيرات"],price:1000},
          {name:"ختم اللقب",keys:["ختم اللقب","لقب"],price:1500},
          {name:"محو الانذار",keys:["محو الانذار","محو الإنذار","انذار"],price:400},
          {name:"درع الحماية",keys:["درع الحماية","درع"],price:670},
          {name:"مرسوم الانذار",keys:["مرسوم الانذار","مرسوم"],price:500},
          {name:"رتبة النخبة",keys:["رتبة النخبة","النخبة","vip"],price:7000},
          {name:"مقابلة النخبة",keys:["مقابلة النخبة","مقابلة"],price:10000},
          {name:"صندوق الغنائم",keys:["صندوق الغنائم","صندوق"],price:700},
          {name:"بطاقة الحظ",keys:["بطاقة الحظ","حظ"],price:500},
          {name:"ختم اللقب الاعلي",keys:["ختم اللقب الاعلي","ختم اللقب الأعلى","الاعلي","الأعلى"],price:3300}
        ];
        const q=raw.toLowerCase();
        const item=items.find(it=>it.name===raw||it.keys.some(k=>q.includes(k.toLowerCase())));
        if(!item){ await sock.sendMessage(jid,{text:"❌ اكتب اسم عنصر صحيح من !متجر",mentions:[sender]},{quoted:msg}); return; }
        const db=getDB();
        if(!db.users[sender]) db.users[sender]={level:1,xp:0,hkc:0,wins:0,losses:0,inventory:[],warns:[],badges:0,streak:0};
        let u=db.users[sender]; if(!u.inventory) u.inventory=[];
        if((u.hkc||0)<item.price){ await sock.sendMessage(jid,{text:`❌ رصيدك غير كافٍ (المطلوب ${item.price} HKC)`,mentions:[sender]},{quoted:msg}); return; }
        u.hkc-=item.price; u.inventory.push(item.name); db.users[sender]=u; saveDB(db);
        await sock.sendMessage(jid,{text:`✅ تم شراء ${item.name} | المتبقي: ${u.hkc} HKC`,mentions:[sender]},{quoted:msg}); return;
      }
      // END_STORE

if(text.startsWith("!استعمال")){
 let itemName=text.replace("!استعمال","").trim();
 if(!itemName){ await sock.sendMessage(jid,{text:`❌ اكتب: !استعمال بطاقة الحظ`, mentions:[sender]}); return; }
 let db=getDB(); let u=db.users[sender];
 if(itemName.includes("محو الانذار")||itemName.includes("محو_الانذار")||itemName.includes("الانذار")){
   let idx=u.inventory.findIndex(it=>it.includes("محو الانذار"));
   if(idx===-1){ await sock.sendMessage(jid,{text:`❌ لا تملك *محو الانذار* ${tag}`, mentions:[sender]}); return; }
   if(!u.warns) u.warns=[]; u.warns=cleanWarnsArr(u.warns);
   if(u.warns.length===0){ await sock.sendMessage(jid,{text:`┓━─━ ꧁ ⚠️ محو انذار ꧂ ━─━┏\n${tag}\n❌ ما عندك انذارات\n┛━─━ ꧁🪄سُــوٌسٍــوُ🌃꧂ ━─━┗`, mentions:[sender]}); return; }
   u.inventory.splice(idx,1); u.warns.pop(); db.users[sender]=u; saveDB(db);
   let title=getTitle(sender); let remaining=u.warns.length;
   let usedMsg=`• َ 𝑌𝑜𝑢 𝑢𝑠𝑒𝑑 𝑡ℎ𝑒 𝑖𝑡𝑒ᴍ..♬♪\n─── ❖ ── ✦ ── ❖ ───\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ َ\n\n\n‏٭𖥔 *اللقب* 𓏲↜ *${title}* 𓏺⇝🌨️ ִ\n\n «𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🌨️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n*✅ تم عملية الاستعمال بنجاح𓏲˙𖥔*\n\n *٭ «˖ ๋࣭𖥔العنصر𓏲˙٠ 𓏺 ִ* \n> ↜ محو الانذار ⤿°\n\n *٭ «˖ ๋࣭𖥔باقي الانذارات𓏲˙٠ 𓏺 ִ* \n> ↜ ${remaining} ⤿°\n𓏲˙𖥔 *𝑆 𝑂 𝑆 𝑂 - 𝐵 𝑂 𝑇* ִ\n─── ❖ ── ✦ ── ❖ ───\n- 𝑠𝑒𝑒 𝑦𝑜𝑢 𝑎𝑔𝑎𝑖𝑛... ♬♪ ִ`;
   await sock.sendMessage(jid,{text:usedMsg, mentions:[sender]}); return;
 }
 let idx=u.inventory.findIndex(it=>it.includes(itemName)||itemName.includes(it));
 if(idx===-1){ await sock.sendMessage(jid,{text:`❌ لا تملك *${itemName}*`, mentions:[sender]}); return; }
 if(itemName.includes("بطاقة الحظ")){
   u.inventory.splice(idx,1); db.users[sender]=u; saveDB(db);
   luckPending[jid][sender]=true;
   await sock.sendMessage(jid,{text:`┓━─━ ꧁ 🍀 بطاقة الحظ ꧂ ━─━┏\n${tag}\n\n🎲 استعملت *بطاقة الحظ*!\nاختر صندوق من 1 الى 3:\n\n1️⃣ الصندوق 1 🎁\n2️⃣ الصندوق 2 🎁\n3️⃣ الصندوق 3 🎁\n\n> ‏⚠️ كل صندوق فيه *HKC أو XP عشوائي*\n\n> ‏📝 ارسل الرقم فقط (1-3)\n┛━─━ ꧁🪄سُــوٌسٍــوُ🌃꧂ ━─━┗`, mentions:[sender]}); return;
 }
 if(itemName.includes("صندوق الغنائم")||itemName.includes("الغنائم")){
   u.inventory.splice(idx,1);
   let items = Object.keys(shopItems).filter(k=>k!="صندوق الغنائم");
   function getWeight(price){ if(price>=10000) return 1; if(price>=7000) return 2; if(price>=3300) return 4; if(price>=2400) return 6; if(price>=1300) return 12; if(price>=1000) return 18; if(price>=500) return 30; return 50; }
   let weighted=[]; items.forEach(k=>{ let w=getWeight(shopItems[k]); for(let i=0;i<w;i++) weighted.push(k); });
   let reward = weighted[Math.floor(Math.random()*weighted.length)];
   let price = shopItems[reward];
   u.inventory.push(reward); db.users[sender]=u; saveDB(db);
   let rarity = price>=7000?"💎 أسطوري نادر جدا": price>=3000?"🔮 نادر جدا": price>=1300?"✨ نادر": price>=700?"📦 عادي": "🎀 شائع";
   await sock.sendMessage(jid,{text:`┓━─━ ꧁ 🎁 صندوق الغنائم ꧂ ━─━┏\n${tag}\n\n📦 فتحت الصندوق...\n\n${rarity}\n> 🎉 حصلت على: *${reward}*\n> 💰 قيمته: ${price} HKC\n> 🎒 انضاف لحقيبتك\n┛━─━ ꧁🪄سُــوٌسٍــوُ🌃꧂ ━─━┗`, mentions:[sender]}); return;
 }
 let used=u.inventory[idx]; u.inventory.splice(idx,1); db.users[sender]=u; saveDB(db);
 await sock.sendMessage(jid,{text:`✅ استعمال ${used}`, mentions:[sender]}); return;
}

function canStartGame(jid){
  if(active[jid].length===0) return true;
  let last = active[jid][0];
  let elapsed = Date.now() - (last.createdAt||0);
  if(elapsed < 2000){ return false; }else{ active[jid]=[]; return true; }
}
if(text=="!اعلام"||text=="!أعلام"){ if(!canStartGame(jid)) return; let f=flags[Math.floor(Math.random()*flags.length)]; active[jid].push({answer:f.name, type:"أعلام", withdrawn:new Set(), locked:false, auto:false, createdAt:Date.now(), orig:f.flag}); await sock.sendMessage(jid,{text:gameStyle(tag,"أعلام",f.flag), mentions:[sender]}); return; }
if(text=="!تفكيك"){ if(!canStartGame(jid)) return; let w=animeChars[Math.floor(Math.random()*animeChars.length)]; active[jid].push({answer:w.split("").join(" "), orig:w, type:"تفكيك", withdrawn:new Set(), locked:false, auto:false, createdAt:Date.now()}); await sock.sendMessage(jid,{text:gameStyle(tag,"تفكيك",w), mentions:[sender]}); return; }
if(text=="!تركيب"){ if(!canStartGame(jid)) return; let w=animeChars[Math.floor(Math.random()*animeChars.length)]; let spaced = w.split("").join(" "); active[jid].push({answer:w, orig:spaced, type:"تركيب", withdrawn:new Set(), locked:false, auto:false, createdAt:Date.now()}); await sock.sendMessage(jid,{text:gameStyle(tag,"تركيب",spaced), mentions:[sender]}); return; }
if(text=="!كتابه"||text=="!كتابة"){ if(!canStartGame(jid)) return; let word=typingWords[Math.floor(Math.random()*typingWords.length)]; active[jid].push({answer:word, type:"كتابة", withdrawn:new Set(), locked:false, auto:false, createdAt:Date.now()}); await sock.sendMessage(jid,{text:gameStyle(tag,"كتابة",word), mentions:[sender]}); return; }
if(text=="!اعلام تلقائي"||text=="!أعلام تلقائي"){ if(!canStartGame(jid)) return; let f=flags[Math.floor(Math.random()*flags.length)]; active[jid].push({answer:f.name, type:"أعلام", withdrawn:new Set(), locked:false, auto:true, createdAt:Date.now(), orig:f.flag}); await sock.sendMessage(jid,{text:gameStyle(tag,"أعلام",f.flag)+"\n> 🔄 تلقائي", mentions:[sender]}); return; }
if(text=="!تفكيك تلقائي"||text=="!تفكيك_تلقائي"){ if(!canStartGame(jid)) return; let w=animeChars[Math.floor(Math.random()*animeChars.length)]; active[jid].push({answer:w.split("").join(" "), orig:w, type:"تفكيك", withdrawn:new Set(), locked:false, auto:true, createdAt:Date.now()}); await sock.sendMessage(jid,{text:gameStyle(tag,"تفكيك",w)+"\n> 🔄 تلقائي", mentions:[sender]}); return; }
if(text=="!تركيب تلقائي"||text=="!تركيب_تلقائي"){ if(!canStartGame(jid)) return; let w=animeChars[Math.floor(Math.random()*animeChars.length)]; let spaced = w.split("").join(" "); active[jid].push({answer:w, orig:spaced, type:"تركيب", withdrawn:new Set(), locked:false, auto:true, createdAt:Date.now()}); await sock.sendMessage(jid,{text:gameStyle(tag,"تركيب",spaced)+"\n> 🔄 تلقائي", mentions:[sender]}); return; }
if(text=="!كتابه تلقائي"||text=="!كتابة تلقائي"||text=="!كتابه_تلقائي"){ if(!canStartGame(jid)) return; let word=typingWords[Math.floor(Math.random()*typingWords.length)]; active[jid].push({answer:word, type:"كتابة", withdrawn:new Set(), locked:false, auto:true, createdAt:Date.now()}); await sock.sendMessage(jid,{text:gameStyle(tag,"كتابة",word)+"\n> 🔄 تلقائي", mentions:[sender]}); return; }
if(text=="!ايقاف تلقائي"||text=="!إيقاف تلقائي"){ active[jid]=active[jid].filter(g=>!g.auto); await sock.sendMessage(jid,{text:`✅ تم ايقاف الوضع التلقائي ${tag}`, mentions:[sender]}); return; }
if(text==="!انسحاب"){ if(active[jid].length>0){ active[jid].forEach(g=>g.withdrawn.add(sender)); await sock.sendMessage(jid,{text:`┓━─━ ꧁ ⛩️*هِينُوكّـاميِ* ⛩️꧂ ━─━┏\n٭${tag}\n* 🏳️ انسحابك ليس هروباً\n┛━─━ ꧁🪄سُــوٌسٍــوُ🌃꧂ ━─━┗`, mentions:[sender]});} return; }

if(text=="!خطف"){
 try{ let meta=await sock.groupMetadata(jid); let members=meta.participants.map(p=>p.id).filter(id=>!cleanId(id).includes(cleanId(sock.user?.id))); let shuffled=members.sort(()=>0.5-Math.random()); let victim=shuffled[0]; let kidnapper=shuffled[1]; let ransom = Math.floor(Math.random()*9000000)+1000000; let txt=`*🚨 عاجل: تم خطف رجل!* \n\n *٭ الضحية:* @${cleanId(victim)}\n *٭ الخاطف:* @${cleanId(kidnapper)}\n *٭ الفدية:* ${ransom.toLocaleString()} HKC 💰\n─── ❖ ── ✦ ── ❖ ───\nرصيده بعد الخطف: 0 HKC\n\n> الله يرحم أيام العزوبية😭\n> مارح نشتاق له💔`; await sock.sendMessage(jid,{text:txt, mentions:[victim,kidnapper]}); }catch(e){} return;
}
if(text=="!الالعاب"||text=="!الألعاب"){
 let gamesCap=`- 𝑤𝑒𝑙𝑐𝑜𝑚𝑒 𝑡𝑜 𝑔𝑎𝑚𝑒 𝑙𝑖𝑠𝑡...♬♪ 𓏺 ִ\n─── ❖ ── ✦ ── ❖ ───\n\n*ملاحظات*☔:\n↜لشرح الفعاليات قم بأمر التالي ִ\n\n🏙️ᯓ⇝شرح فعالية + اسمها ִ\n\n* مثال:↜!شرح فعالية_تخمين ִ\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ *🌨️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃»\n\n  ִ ْ\n٭ «˖ ๋࣭𖥔تفكيك𓏲˙٠ 𓏺 ִ\n ִ\n٭ «˖ ๋࣭𖥔اعلام𓏲˙٠ 𓏺 ִ\n ִ َ\n٭ «˖ ๋࣭𖥔تركيب𓏲˙٠ 𓏺 ִ\nִْ\n٭ «˖ ๋࣭𖥔كتابه𓏲˙٠ 𓏺 ִ\n٠ִ\n٭ «˖ ๋࣭𖥔تخمين𓏲˙٠ 𓏺 ִ\n ִ َ\n ٭ «˖ ๋࣭𖥔ابواب𓏲˙٠ 𓏺 ִ\n ִَ\n«𓂃 ࣪ ִֶָ ┈ ۪۪ ━─ ꜂᜔ 🏙️ ᜔໋ ─━ ۪۪ ┈ ִֶָ 𓂃» ᜔`;
 await sock.sendMessage(jid,{text:gamesCap, mentions:[sender]}); return;
}
if(text=="!تخمين"||text=="!ابواب"){
 await sock.sendMessage(jid,{text:`┓━─━ ꧁ 🚧 قيد التطوير ꧂ ━─━┏\n${tag}\n⏳ هذه اللعبة لسا ما اشتغلنا عليها\n> ترقبوا التحديث القادم  ✨\n┛━─━ ꧁🪄سُــوٌسٍــوُ🌃꧂ ━─━┗`, mentions:[sender]}); return;
}
if(text.startsWith("!اشراف")||text.startsWith("!إشراف")){
  let target=currentMsg?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
  if(!target){ await sock.sendMessage(jid,{text:`❌ منشن: !اشراف @الشخص ${tag}`, mentions:[sender]}); return; }
  if(!(await isAdmin(jid,sender))){ await sock.sendMessage(jid,{text:`❌ للمشرفين فقط ${tag}`, mentions:[sender]}); return; }
  try{ await sock.groupParticipantsUpdate(jid,[target],"promote"); await sock.sendMessage(jid,{text:`✅ تم إشراف @${cleanId(target)}`, mentions:[target]}); }catch(e){ await sock.sendMessage(jid,{text:`❌ فشل: ${e.message}`}); }
  return;
}

if(text.startsWith("!ترقية")){
  if(!jid.endsWith("@g.us")){ await sock.sendMessage(jid,{text:"❌ للمجموعات فقط"}); return; }
  if(!(await isAdmin(jid,sender))){ await sock.sendMessage(jid,{text:`❌ للمشرفين فقط ${tag}`, mentions:[sender]}); return; }
  let target = currentMsg?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
  if(!target){ await sock.sendMessage(jid,{text:`❌ منشن الشخص المطلوب ترقيته\n> مثال: !ترقية @الشخص لقب_جديد ${tag}`, mentions:[sender]}); return; }
  let oldRank = getRank(target);
  let parts = text.replace(/!ترقية/g,"").split(" ").filter(p => !p.includes("@") && p.trim() !== "");
  let newRankName = parts.length > 0 ? parts.join(" ") : "فارس ملكي";
  setRank(target, newRankName);
  let userTitle = getTitle(target);
  let targetTag = `@${cleanId(target)}`;
  let adminTag = tag;
  let upgradeForm = `*✧ ━━━━━━━━━━━━━━━━━ ✧*\n*◈✨ إعــلان تــرقــيــة مــلــكــيــة ✨◈*\n                *〘♛ ➤ HINOKAMI ⛩️〙*\n*✧ ━━━━━━━━━━━━━━━━━ ✧*\n\n*تقديراً للجهود البارزة والتفاعل المستمر داخل النقابة 👑*\n*تقرر منح ترقية جديدة لأحد أبطال النقابة 🏰*\n\n> *✧ 🏷️┊ لقب العضو ❰${userTitle} - ${targetTag}❱*\n> *✧ 🎖️┊ الرتبة السابقة ❰${oldRank}❱*\n> *✧ 🚀┊ الرتبة الجديدة  ❰${newRankName}❱*\n> *✧ 📌┊ سبب الترقية ❰ استيفاء الشروط / قرار إداري عليا ❱*\n> *✧ 👑┊ المسؤول عن الترقية ❰ ${adminTag} ❱*\n\n*༺ ✦ ༻ ⏤⏤⏤⏤ ༺ ✦ ༻*\n\n*مبارك لك الترقية، ونتمنى منك مواصلة الإبداع والتميز لرفع شأن النقابة دائماً 🌌☁️*\n\n*✧ ━━━━━━━━━━━━━━━━━ ✧*\n  *⏣═─〘🌊HINOKAMI🌊〙─═⏣*`;
  let db = getDB();
  let targetNewsJid = db.newsGroup || jid;
  let picPath = getPicFile(target);
  try {
    if(picPath){ await sock.sendMessage(targetNewsJid, { image: fs.readFileSync(picPath), caption: upgradeForm, mentions: [target, sender] }); }
    else{ await sock.sendMessage(targetNewsJid, { text: upgradeForm, mentions: [target, sender] }); }
    if(targetNewsJid !== jid){ await sock.sendMessage(jid, { text: `✅ تمت الترقية وإرسال الاستمارة الملكية مع صورة البروفايل إلى جروب الصحيفة بنجاح ${tag}`, mentions: [sender] }); }
  } catch(e) { await sock.sendMessage(jid, { text: `✅ تمت الترقية ولكن تعذر إرسالها للصحيفة: ${e.message}`, mentions: [sender] }); }
  return;
}

  if (text === "!تزويج" || text.startsWith("!تزويج ") || text.startsWith("!تزويج\n")) {
    if (!jid.endsWith("@g.us")) {
      await sock.sendMessage(jid, { text: "❌ للمجموعات فقط" });
      return;
    }
    const meta = await sock.groupMetadata(jid);
    const members = meta.participants.map(p => p.id);
    if (members.length < 3) {
      await sock.sendMessage(jid, { text: "❌ يجب أن يحتوي الجروب على 3 أعضاء على الأقل!" });
      return;
    }
    const shuffled = [...members].sort(() => Math.random() - 0.5);
    const groom = shuffled[0];
    const bride = shuffled[1];
    const mazoon = shuffled[2];

    const groomTag = "@" + groom.split("@")[0];
    const brideTag = "@" + bride.split("@")[0];
    const mazoonTag = "@" + mazoon.split("@")[0];

    const replyText = "💍 تم تورط شخصين بنجاح 💍\n\n" +
      " *العريس* : " + groomTag + "\n" +
      " *العروسة* : " + brideTag + "\n" +
      "٭ «𝅄 ֹ ┈ ۪۪ ━─ ─┈─ ꜂᜔🌨️ ᜔໋ ─┈─ ꜂᜔🌨️ ᜔໋ ─┈─ ─━ ִ ┈ ׁ ˒˒»\n" +
      " *💸 دفع المهر: واتنصب عليه* \n" +
      " *💳 رصيد العريس؛ مفلس رسمياً* \n\n" +
      " *مبروك لبستو في بعض 😂* \n" +
      " *ممنوع الطلاق إلا بعد دفع* *10* *مليون*\n" +
      "٭ «𝅄 ֹ ┈ ۪۪ ━─ ─┈─ ꜂᜔🌨️ ᜔໋ ─┈─ ꜂᜔🌨️ ᜔໋ ─┈─ ─━ ִ ┈ ׁ ˒˒»\n\n" +
      "* توقيع المأذون السكران:" + mazoonTag + "\n\n" +
      " *العريس عليه الفلوس العروسه عليها الأولاد او العكس😂*\n\n" +
      "> ❤️ عيشوا سعداء ولا تطلقوا تزعجون";

    await sock.sendMessage(jid, {
      text: replyText,
      mentions: [groom, bride, mazoon]
    });
    return;
  }

  if(text.startsWith("!تنزيل")){
  if(!jid.endsWith("@g.us")){ await sock.sendMessage(jid,{text:"❌ للمجموعات فقط"}); return; }
  if(!(await isAdmin(jid,sender))){ await sock.sendMessage(jid,{text:`❌ للمشرفين فقط ${tag}`, mentions:[sender]}); return; }
  let target=currentMsg?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
  if(!target){ await sock.sendMessage(jid,{text:`❌ منشن: !تنزيل @الشخص ${tag}`, mentions:[sender]}); return; }
  try{ await sock.groupParticipantsUpdate(jid,[target],"demote"); }catch{}
  setRank(target, "عضو");
  await sock.sendMessage(jid,{text:`✅ تم تنزيل @${cleanId(target)} إلى عضو`, mentions:[target]});
  return;
}

if(text.startsWith("!طرد")||text.startsWith("!منشن")||text.startsWith("!تاج")||text==="!رابط"||text==="!اعادة_الرابط"||text.startsWith("!فلوس")||text.startsWith("!شارة")||text.startsWith("!شاره")||text.startsWith("!شارات")||text=="!عدد"||text=="!المشرفين"||text=="!معلومات_المجموعة"||text.startsWith("!اضافة")||text=="!تعيين_الصحيفة"||text=="!تعيين_صحيفة_لونار"||text=="!صحيفة لونار"||text=="!تعيين_جروب_لونار"||text=="!جروب لونار"||text=="!القاب"||text=="!الألقاب"){
  if(!jid.endsWith("@g.us")){ await sock.sendMessage(jid,{text:"❌ للمجموعات فقط"}); return; }
  if(!(await isAdmin(jid,sender))){ await sock.sendMessage(jid,{text:`❌ هذا الأمر للمشرفين فقط ${tag}`, mentions:[sender]}); return; }
}

}catch(e){ console.error("MSG ERROR:", e); }
});
}
start();
