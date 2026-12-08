

'use strict';

// =========================================================================
// 0. SHARED RUNTIME CONFIG (SINGLE SOURCE OF TRUTH FOR VERSION & CACHES)
// =========================================================================
window.AIIA_CONFIG = {
  version: "9.0.2",
  storageKey: "aiia_force_v9_0_2_state",
  coreCache: "aiia-force-v9-0-2",
  packsCache: "aiia-force-v9-0-2-packs",
  audioCache: "aiia-force-v9-0-2-audio"
};

// =========================================================================
// 1. 100% OFFLINE AUDIO ENGINE (ZERO RUNTIME EXTERNAL CDN CALLS) + HAPTICS
// =========================================================================
const REAL_AUDIO_URLS = {};

const AUDIO_FALLBACK_LINES = {
  lion:"Roar! The lion roars!", tiger:"Grrr! The tiger growls!", elephant:"Pa-wooo! The elephant trumpets!",
  peacock:"Mee-aw! The peacock calls!", parrot:"Hello! The green parrot talks!", monkey:"Ooh ooh aah aah! The monkey swings!",
  owl:"Hoot hoot! The wise owl hoots!", frog:"Ribbit ribbit! The green frog hops!", duck:"Quack quack! The duck swims!",
  deer:"The spotted deer runs softly!", cow:"Moooo! The cow says moo!", sheep:"Baaaa! The fluffy sheep says baa!",
  rooster:"Cock-a-doodle-doo! Good morning!", horse:"Neigh! The horse gallops!", dog:"Woof woof! The happy dog barks!",
  cat:"Meow! The soft cat purrs!", airplane:"Whoosh! The airplane flies!", train:"Choo choo! Here comes the train!",
  bus:"Beep beep! The yellow school bus!", firetruck:"Wee-ooo! Here comes the fire truck!", tractor:"Chugga chugga! The green tractor!"
};

const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function haptic(ms){ try { if (navigator.vibrate) navigator.vibrate(ms || 12); } catch(e){} }

// =========================================================================
// 1B. PURE-JS SYNCHRONOUS SHA-256 PIN HASHING (OFFLINE & PUBLIC-REPO SAFE)
// =========================================================================
function sha256Hex(ascii) {
  function rightRotate(v, a) { return (v >>> a) | (v << (32 - a)); }
  var maxWord = Math.pow(2, 32), i, j, result = '';
  var words = [], asciiBitLength = ascii.length * 8;
  var hash = sha256Hex.h = sha256Hex.h || [];
  var k = sha256Hex.k = sha256Hex.k || [];
  var primeCounter = k.length, isComposite = {};
  for (var candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (i = 0; i < 313; i += candidate) isComposite[i] = candidate;
      hash[primeCounter] = (Math.pow(candidate, .5) * maxWord) | 0;
      k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
    }
  }
  ascii += '\x80';
  while (ascii.length % 64 - 56) ascii += '\x00';
  for (i = 0; i < ascii.length; i++) {
    j = ascii.charCodeAt(i);
    words[i >> 2] |= j << ((3 - i) % 4) * 8;
  }
  words[words.length] = ((asciiBitLength / maxWord) | 0);
  words[words.length] = (asciiBitLength);
  for (j = 0; j < words.length;) {
    var w = words.slice(j, j += 16), oldHash = hash;
    hash = hash.slice(0, 8);
    for (i = 0; i < 64; i++) {
      var w15 = w[i - 15], w2 = w[i - 2];
      var a = hash[0], e = hash[4];
      var temp1 = hash[7] + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
        + ((e & hash[5]) ^ ((~e) & hash[6])) + k[i]
        + (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
          + w[i - 7] + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) | 0);
      var temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
        + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash = [(temp1 + temp2) | 0].concat(hash);
      hash[4] = (hash[4] + temp1) | 0;
    }
    for (i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
  }
  for (i = 0; i < 8; i++) {
    for (j = 3; j + 1; j--) {
      var b = (hash[i] >> (j * 8)) & 255;
      result += ((b < 16) ? 0 : '') + b.toString(16);
    }
  }
  return result;
}
function hashPin(pinStr) {
  return sha256Hex("AIIA_V861:" + String(pinStr || "").trim());
}
function isPinHash(val) {
  return typeof val === "string" && /^[a-f0-9]{64}$/.test(val);
}
function verifyPin(inputPin, storedHash) {
  const target = String(storedHash || "");
  if (!isPinHash(target)) return false;
  return hashPin(inputPin) === target;
}

// =========================================================================
// 2. STATE, INDEXEDDB + LOCALSTORAGE DUAL BACKUP & PER-STUDENT SEEN IDS
// =========================================================================
const STORAGE_KEY = window.AIIA_CONFIG.storageKey;
const IDB_NAME = "AIIA_FORCE_V8_DB";

const DEFAULT_STUDENTS = [
  { id:"A1", name:"A1", grade:7, pinHash:"a85db0c1d7fe8c3f31e3489a8bd2c75ebc224d2fd756c33c5eb6a6e11936687d", color:"#3B82F6", bg:"linear-gradient(145deg,#1E3A8A,#2563EB)", xp:0, streak:0, correct:0, total:0, totalMs:0, topicStats:{}, seenIds:{}, mistakes:[], savedWords:[], badges:[], dailyDates:[], duaDone:{}, mission:"Complete 15 Grade 7 Questions today!", timeLimitMin:0, usedMinToday:0, usedDate:"", updatedAt:0 },
  { id:"I1", name:"I1", grade:7, pinHash:"110f35c5309283614038ce3f880f452bbb5641fbf030dfa18acd9b970c4c10cd", color:"#10B981", bg:"linear-gradient(145deg,#065F46,#10B981)", xp:0, streak:0, correct:0, total:0, totalMs:0, topicStats:{}, seenIds:{}, mistakes:[], savedWords:[], badges:[], dailyDates:[], duaDone:{}, mission:"Read 1 Grade 7 Story & save 3 words!", timeLimitMin:0, usedMinToday:0, usedDate:"", updatedAt:0 },
  { id:"A2", name:"A2", grade:5, pinHash:"ab082a2c376a52ae2efcf0f8ca595d240a7f5d6e54125da9e5e6e5cef646773d", color:"#F59E0B", bg:"linear-gradient(145deg,#92400E,#F59E0B)", xp:0, streak:0, correct:0, total:0, totalMs:0, topicStats:{}, seenIds:{}, mistakes:[], savedWords:[], badges:[], dailyDates:[], duaDone:{}, mission:"Practice Grade 5 Scholarship Paper!", timeLimitMin:0, usedMinToday:0, usedDate:"", updatedAt:0 },
  { id:"I2", name:"I2", grade:5, pinHash:"9c298942b4fb6eb1d471c7c7e03d5f34b2f3c279a73f89134c6006a106fe964e", color:"#8B5CF6", bg:"linear-gradient(145deg,#4C1D95,#8B5CF6)", xp:0, streak:0, correct:0, total:0, totalMs:0, topicStats:{}, seenIds:{}, mistakes:[], savedWords:[], badges:[], dailyDates:[], duaDone:{}, mission:"Master 5 words in Bilingual Games!", timeLimitMin:0, usedMinToday:0, usedDate:"", updatedAt:0 }
];

const BADGES_DEF = [
  { id:"first_win", icon:"🏆", name:"First Victory", desc:"Win a Quiz Arena match" },
  { id:"xp_100", icon:"⭐", name:"Rising Star", desc:"Earn 100+ XP" },
  { id:"xp_500", icon:"🌟", name:"Force Scholar", desc:"Earn 500+ XP" },
  { id:"streak_5", icon:"🔥", name:"5-Streak", desc:"5 correct answers in a row" },
  { id:"vocab_5", icon:"📚", name:"Word Collector", desc:"Save 5 bilingual words" },
  { id:"story_1", icon:"📖", name:"Story Explorer", desc:"Complete a Tap-to-Learn story" },
  { id:"exam_pass", icon:"🎓", name:"Exam Ready", desc:"Finish a timed Exam Simulator" },
  { id:"clinic_fix", icon:"🩺", name:"Mistake Healer", desc:"Fix 3 mistakes in Weak-Spot Clinic" }
];

function todayStr(){ return new Date().toISOString().slice(0,10); }

function makeDefaultState(){
  return {
    version: "9.0.2",
    students: JSON.parse(JSON.stringify(DEFAULT_STUDENTS)),
    adminPinHash: "db70ebc4821680d3d8d243ca8119f7ddf72eada553b470f44faa9dda01ddf8bb",
    settings: {
      bilingualSinhala: true,
      readAloud: true,
      doublePoints: false,
      g5Handicap: true,
      autoFullscreen: false, // BUG-02 FIX: OFF by default so Android never spams fullscreen toast
      deviceRole: "shared", // shared | triple | g5 | g7
      tripleTimeLimitMin: 0,
      sheetsUrl: "",
      syncToken: "",
      hideXpForKids: true,
      examSeason: false
    },
    customQs: [],
    syncQueue: [],
    lastSync: null,
    tripleStars: 0,
    tripleUsedMinToday: 0,
    tripleUsedDate: todayStr(),
    tasbihCount: 0,
    tripleExtraMinToday: 0,
    hostSessions: []
  };
}

function normalizeSavedWordEntry(raw) {
  if (typeof raw === "string") {
    const w = raw.trim().toLowerCase();
    return w ? { w, en: "", si: "" } : null;
  }
  if (raw && typeof raw === "object" && raw.w) {
    const w = String(raw.w).trim().toLowerCase();
    return w ? { w, en: String(raw.en || ""), si: String(raw.si || "") } : null;
  }
  return null;
}

function dedupeSavedWords(list) {
  const map = new Map();
  (Array.isArray(list) ? list : []).forEach(raw => {
    const item = normalizeSavedWordEntry(raw);
    if (!item) return;
    const prev = map.get(item.w);
    if (!prev || (item.en && !prev.en)) map.set(item.w, item);
  });
  return Array.from(map.values());
}

function normalizeState(p){
  const def = makeDefaultState();
  if (!p || typeof p !== "object") return def;
  const merged = Object.assign({}, def, p);
  merged.version = "9.0.2";
  // Migrate legacy plaintext adminPin -> adminPinHash and strip plaintext
  if (p.adminPinHash && isPinHash(p.adminPinHash)) merged.adminPinHash = p.adminPinHash;
  else if (p.adminPin && /^\d{4}$/.test(String(p.adminPin))) merged.adminPinHash = hashPin(String(p.adminPin));
  delete merged.adminPin;

  merged.settings = Object.assign({}, def.settings, p.settings || {});
  merged.customQs = Array.isArray(p.customQs) ? p.customQs : [];
  merged.hostSessions = Array.isArray(p.hostSessions) ? p.hostSessions : [];
  merged.tripleExtraMinToday = Number(p.tripleExtraMinToday || 0);
  const oldById = new Map();
  if (Array.isArray(p.students)) {
    p.students.forEach(s => { if (s && s.id) oldById.set(s.id, s); });
  }
  merged.students = def.students.map((ds, i) => {
    const old = oldById.get(ds.id) || (Array.isArray(p.students) && p.students[i] && !p.students[i].id ? p.students[i] : {});
    const st = Object.assign({}, ds, old, {
      id: ds.id,
      seenIds: Object.assign({}, ds.seenIds, old.seenIds || {}),
      duaDone: Object.assign({}, ds.duaDone, old.duaDone || {}),
      completedUnits: Object.assign({}, ds.completedUnits || {}, old.completedUnits || {}),
      flaggedUnits: Object.assign({}, old.flaggedUnits || {}),
      lastCheckinDate: old.lastCheckinDate || "",
      currentTerm: Number(old.currentTerm || 1),
      extraMinToday: Number(old.extraMinToday || 0),
      vocabBoxes: Object.assign({}, old.vocabBoxes || {}),
      goodDeeds: Array.isArray(old.goodDeeds) ? old.goodDeeds : [],
      dailyDates: Array.isArray(old.dailyDates) ? old.dailyDates : [],
      mistakes: Array.isArray(old.mistakes) ? old.mistakes : [],
      savedWords: dedupeSavedWords(old.savedWords),
      badges: Array.isArray(old.badges) ? old.badges : []
    });
    if (old.pinHash && isPinHash(old.pinHash)) st.pinHash = old.pinHash;
    else if (old.pin && /^\d{4}$/.test(String(old.pin))) st.pinHash = hashPin(String(old.pin));
    else st.pinHash = ds.pinHash;
    delete st.pin;
    return st;
  });
  return merged;
}

let stateLoadedFromLS = false;
function loadState(){
  const def = makeDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
      || localStorage.getItem("aiia_force_v9_0_1_state")
      || localStorage.getItem("aiia_force_v9_0_state")
      || localStorage.getItem("aiia_force_v8_6_1_state")
      || localStorage.getItem("aiia_force_v8_6_state")
      || localStorage.getItem("aiia_force_v8_5_state")
      || localStorage.getItem("aiia_force_v8_2_state")
      || localStorage.getItem("aiia_force_v8_1_state")
      || localStorage.getItem("aiia_force_v8_state")
      || localStorage.getItem("aiia_force_v7_state")
      || localStorage.getItem("aiia_force_v5_state");
    if (!raw) return def;
    const p = JSON.parse(raw);
    stateLoadedFromLS = true;
    return normalizeState(p);
  } catch (e) { return def; }
}

function saveToIDB(dataStr){
  try {
    if (!("indexedDB" in window)) return;
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains("kv")) req.result.createObjectStore("kv"); };
    req.onsuccess = () => {
      try {
        const tx = req.result.transaction("kv", "readwrite");
        tx.objectStore("kv").put(dataStr, "state");
      } catch(e){}
    };
  } catch(e){}
}

function restoreFromIDBIfNeeded(){
  try {
    if (stateLoadedFromLS || !("indexedDB" in window)) return;
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains("kv")) req.result.createObjectStore("kv"); };
    req.onsuccess = () => {
      try {
        const tx = req.result.transaction("kv", "readonly");
        const g = tx.objectStore("kv").get("state");
        g.onsuccess = () => {
          if (g.result) {
            try {
              const parsed = JSON.parse(g.result);
              if (parsed && Array.isArray(parsed.students)) {
                state = normalizeState(parsed);
                saveState();
                renderApp();
                showToast("Recovered progress from offline backup!", "#059669");
              }
            } catch(e){}
          }
        };
      } catch(e){}
    };
  } catch(e){}
}

function saveState(){
  try {
    const str = JSON.stringify(state);
    localStorage.setItem(STORAGE_KEY, str);
    saveToIDB(str);
  } catch(e){}
}

let state = loadState();
let activeUserIdx = -1; // 0..3 or 99 (Triple I Force)
let activeGradeDoor = 0; // 7 or 5 when inside student selector
let screenStack = ["gate"]; // gate | grade_select | student_modes | mode_hub | triple_doors | triple_sub | door_stage
let activeMode = ""; // study | game | arena | exam
let currentDoor = null;
let tripleSubGroup = ""; // booklets | worlds | studio
let audioCtx = null, currentAudioEl = null, audioStopTimer = null;
let activeIntervals = [];
let screenTimeTick = null;

function curScreen(){ return screenStack[screenStack.length - 1] || "gate"; }
function pushScreen(s){ screenStack.push(s); renderApp(); }
let doorHistory = []; let arenaNextTimer = null; let activeTimeouts = []; let activeTraceMouseUp = null;
function safeTimeout(fn, ms){
  const t = setTimeout(() => {
    activeTimeouts = activeTimeouts.filter(x => x !== t);
    fn();
  }, ms);
  activeTimeouts.push(t);
  return t;
}
function clearTraceListeners(){
  if (activeTraceMouseUp) {
    window.removeEventListener("mouseup", activeTraceMouseUp);
    activeTraceMouseUp = null;
  }
}
function clearActiveTimers(){
  activeIntervals.forEach(clearInterval); activeIntervals = [];
  activeTimeouts.forEach(clearTimeout); activeTimeouts = [];
  if (arenaNextTimer) { clearTimeout(arenaNextTimer); arenaNextTimer = null; }
  clearTraceListeners();
}
function resetSessionUIState(){
  doorHistory = [];
  sylTermFilter = 0; sylSubjFilter = "ALL"; sylTrackFilter = "all"; sylManualOpen = false;
  vbBoxFilter = 0; vbDrillMode = false;
  activePaperObj = null; clinicTopicForce = null; activeStoryIdx = 0;
  if (window.resetV9SessionState) window.resetV9SessionState();
}

// =========================================================================
// 3. DATA ACCESSORS & HARD GRADE FILTER (ZERO CROSS-GRADE LEAK!)
// =========================================================================
function adaptCustomQToTuple(q){
  if (Array.isArray(q) && q.length >= 5 && Array.isArray(q[4])) return q;
  if (!q || typeof q !== "object" || !q.q || !Array.isArray(q.o) || q.o.length < 2) return null;
  const opts = q.o.slice();
  const ansIdx = Number(q.a || 0);
  if (ansIdx > 0 && ansIdx < opts.length) {
    const correctOpt = opts.splice(ansIdx, 1)[0];
    opts.unshift(correctOpt); // Tuple convention: index 0 is always the correct answer
  }
  return [
    String(q.id || ("cq_" + Math.random())),
    Number(q.grade || 7),
    String(q.topic || "Custom"),
    String(q.q),
    opts,
    String(q.si || "")
  ];
}
function getAllQuestions(){
  const base = (window.AIIA_BANK_ENGLISH || []).concat(window.AIIA_BANK_STEM || []).concat((window.AIIA_CONTENT && window.AIIA_CONTENT.islamicMcqs) || []);
  const customTuples = (state.customQs || []).map(adaptCustomQToTuple).filter(Boolean);
  return base.concat(customTuples);
}
function getPhotoSrc(key){
  if (window.AIIA_PHOTOS && window.AIIA_PHOTOS[key]) return window.AIIA_PHOTOS[key];
  return "./assets/" + key + ".jpg";
}

function pickZeroRepeatQuestions(count, topic, strictGrade, studentIdx){
  const st = (studentIdx >= 0 && studentIdx < 4) ? state.students[studentIdx] : null;
  let pool = getAllQuestions().filter(q => {
    const g = q[1];
    const tp = q[2];
    if (strictGrade === 7) {
      if (g === 5) return false;
      if (tp.indexOf("G5") === 0 || tp.indexOf("Scholarship") >= 0) return false;
    } else if (strictGrade === 5) {
      if (g === 7) return false;
      if (tp.indexOf("G7") === 0) return false;
    } else if (strictGrade === "cross") {
      // 4P Cross-Grade: English, Islamic & General Knowledge only (no grade-locked syllabus)
      if (tp.indexOf("G5") === 0 || tp.indexOf("G7") === 0) return false;
    }
    if (topic && topic !== "ALL" && tp !== topic) return false;
    return true;
  });
  if (pool.length === 0) pool = getAllQuestions().filter(q => !strictGrade || q[1] === strictGrade || q[1] === 0);
  const seen = st ? (st.seenIds || {}) : {};
  let unseen = pool.filter(q => !seen[q[0]]);
  if (unseen.length < count) {
    if (st) pool.forEach(q => delete st.seenIds[q[0]]);
    unseen = pool.slice();
  }
  shuffleArr(unseen);
  const chosen = unseen.slice(0, count);
  if (st) { chosen.forEach(q => { st.seenIds[q[0]] = 1; }); st.updatedAt = Date.now(); saveState(); }
  return chosen;
}

// =========================================================================
// 4. AUDIO, TTS, CONFETTI & SCREEN-TIME OVERRIDE
// =========================================================================
function ensureAudioCtx(){
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
  } catch(e){}
}
function playTone(freq, dur, type, vol){
  try {
    ensureAudioCtx();
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    g.gain.setValueAtTime(vol || 0.14, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + (dur || 0.2));
    osc.connect(g); g.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + (dur || 0.2));
  } catch(e){}
}
function playSfx(kind){
  haptic(kind === "ok" ? 18 : 10);
  if (kind === "ok") { playTone(523,0.1,"triangle",0.17); setTimeout(()=>playTone(659,0.12,"triangle",0.17),85); setTimeout(()=>playTone(784,0.2,"triangle",0.17),170); }
  else if (kind === "no") { playTone(220,0.16,"sawtooth",0.11); setTimeout(()=>playTone(170,0.22,"sawtooth",0.11),130); }
  else if (kind === "pop") { playTone(680,0.06,"sine",0.18); setTimeout(()=>playTone(960,0.08,"sine",0.15),40); }
  else if (kind === "tap") { playTone(440,0.04,"sine",0.08); }
  else if (kind === "win") { [523,659,784,1046].forEach((f,i)=>setTimeout(()=>playTone(f,0.22,"triangle",0.17),i*105)); }
}
function speakText(text, rate, pitch){
  if (!state.settings.readAloud && activeUserIdx !== 99) return;
  try {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text));
    u.lang = "en-US"; u.rate = rate || 0.9; u.pitch = pitch || 1.05;
    window.speechSynthesis.speak(u);
  } catch(e){}
}
function stopCurrentAnimalAudio(){
  if (audioStopTimer) { clearTimeout(audioStopTimer); audioStopTimer = null; }
  if (currentAudioEl) { try { currentAudioEl.pause(); currentAudioEl.currentTime = 0; } catch(e){} currentAudioEl = null; }
}
function playRealAnimalSound(key){
  stopCurrentAnimalAudio();
  const url = REAL_AUDIO_URLS[key];
  const fallback = () => {
    if (key === "firetruck") { playTone(660,0.22,"sawtooth",0.11); setTimeout(()=>playTone(880,0.22,"sawtooth",0.11),240); }
    else if (key === "bus") { playTone(392,0.16,"square",0.11); setTimeout(()=>playTone(392,0.2,"square",0.11),220); }
    else if (key === "train") { playTone(310,0.4,"sawtooth",0.09); playTone(370,0.4,"sawtooth",0.09); }
    else playSfx("pop");
    setTimeout(() => speakText(AUDIO_FALLBACK_LINES[key] || ("This is the " + key + "!"), 0.92, 1.15), 260);
  };
  if (!url || (IS_IOS && (url.endsWith(".ogg") || url.endsWith(".oga") || url.endsWith(".flac")))) { fallback(); return; }
  try {
    const el = new Audio();
    el.crossOrigin = "anonymous"; el.src = url; el.volume = 1.0;
    currentAudioEl = el;
    let done = false;
    const onFail = () => { if (!done) { done = true; fallback(); } };
    el.onerror = onFail;
    const p = el.play();
    if (p && p.then) p.then(() => { done = true; audioStopTimer = setTimeout(stopCurrentAnimalAudio, 3200); }).catch(onFail);
  } catch(e) { fallback(); }
}

function launchConfetti(pastel){
  const c = document.getElementById("confettiCanvas");
  if (!c) return;
  c.style.display = "block"; c.width = window.innerWidth; c.height = window.innerHeight;
  const ctx = c.getContext("2d");
  const cols = pastel ? ["#FB7185","#F472B6","#A78BFA","#FBBF24","#34D399","#60A5FA"] : ["#3B82F6","#10B981","#F59E0B","#EC4899","#8B5CF6","#FACC15"];
  const pts = Array.from({length:75}, (_,i)=>({ x:Math.random()*c.width, y:-20-Math.random()*120, r:5+Math.random()*6, vx:(Math.random()-0.5)*3.5, vy:2.8+Math.random()*4.5, rot:Math.random()*360, vr:(Math.random()-0.5)*10, col:cols[i%cols.length] }));
  let f = 0;
  function step(){
    ctx.clearRect(0,0,c.width,c.height);
    pts.forEach(p=>{ p.x+=p.vx; p.y+=p.vy; p.rot+=p.vr; ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.rot*Math.PI/180); ctx.fillStyle=p.col; ctx.fillRect(-p.r/2,-p.r/2,p.r,p.r*0.65); ctx.restore(); });
    if (++f < 85) requestAnimationFrame(step); else { ctx.clearRect(0,0,c.width,c.height); c.style.display="none"; }
  }
  requestAnimationFrame(step);
}

// Screen-time monitor (with Parent PIN override: +15 min or Exit)
function startScreenTimeWatcher(){
  if (screenTimeTick) clearInterval(screenTimeTick);
  screenTimeTick = setInterval(() => {
    if (typeof document !== "undefined" && document.hidden) return; // Do not count backgrounded time
    const td = todayStr();
    if (activeUserIdx >= 0 && activeUserIdx < 4) {
      const st = state.students[activeUserIdx];
      if (st.usedDate !== td) { st.usedDate = td; st.usedMinToday = 0; st.extraMinToday = 0; }
      st.usedMinToday++;
      saveState();
      const cap = (st.timeLimitMin || 0) + (st.extraMinToday || 0);
      if (st.timeLimitMin > 0 && st.usedMinToday >= cap) showTimeLockOverlay(st.name);
    } else if (activeUserIdx === 99) {
      if (state.tripleUsedDate !== td) { state.tripleUsedDate = td; state.tripleUsedMinToday = 0; state.tripleExtraMinToday = 0; }
      state.tripleUsedMinToday++;
      saveState();
      const tCap = (state.settings.tripleTimeLimitMin || 0) + (state.tripleExtraMinToday || 0);
      if (state.settings.tripleTimeLimitMin > 0 && state.tripleUsedMinToday >= tCap) openDoor("t_sleepy");
    }
  }, 60000);
}

function showTimeLockOverlay(who){
  const el = document.getElementById("timeLockModal");
  if (!el) return;
  document.getElementById("timeLockWho").textContent = "Great job today, " + who + "! Time for a healthy break.";
  el.classList.add("open");
}
window.parentOverrideTime = function(action){
  openPinModal("Parent PIN to Unlock", state.adminPinHash, () => {
    document.getElementById("timeLockModal").classList.remove("open");
    if (action === "add15") {
      if (activeUserIdx >= 0 && activeUserIdx < 4) {
        const st = state.students[activeUserIdx];
        st.extraMinToday = (st.extraMinToday || 0) + 15;
      } else if (activeUserIdx === 99) {
        state.tripleExtraMinToday = (state.tripleExtraMinToday || 0) + 15;
      }
      saveState();
      showToast("+15 minutes added for today only!", "#059669");
    } else {
      resetSessionUIState();
      activeUserIdx = -1; screenStack = ["gate"]; renderApp();
    }
  });
};

// =========================================================================
// 5. TOAST + NAVIGATION POLICY (3-TAP ONLY IN TRIPLE I; INSTANT ELSEWHERE)
// =========================================================================
let toastTimer = null;
function showToast(msg, bg){
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg; t.style.background = bg || "#1E293B"; t.classList.add("show");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2300);
}

let tripleBackTaps = 0, tripleBackTimer = null;

window.goBackInstant = function(){
  playSfx("tap");
  clearActiveTimers();
  stopCurrentAnimalAudio();
  closeWordDrawer();
  if (screenStack.length > 1) {
    screenStack.pop();
    if (curScreen() === "door_stage" && doorHistory.length > 0) {
      currentDoor = doorHistory.pop();
    }
    if (curScreen() === "gate") { activeUserIdx = -1; resetSessionUIState(); }
    renderApp();
  }
};

window.goHomeInstant = function(){
  playSfx("tap");
  clearActiveTimers();
  stopCurrentAnimalAudio();
  closeWordDrawer();
  if (activeUserIdx >= 0 && activeUserIdx < 4) {
    if (curScreen() === "student_modes") {
      // Prevent accidental logout
      openConfirmSwitch();
    } else {
      doorHistory = []; vbDrillMode = false;
      screenStack = ["gate", "student_modes"];
      renderApp();
    }
  } else {
    activeUserIdx = -1;
    screenStack = ["gate"];
    renderApp();
  }
};

function openConfirmSwitch(){
  const st = state.students[activeUserIdx];
  if (!st) { activeUserIdx = -1; screenStack = ["gate"]; renderApp(); return; }
  document.getElementById("confirmMsg").textContent = "Leave " + st.name + "'s profile and return to the 3-Door Gate?";
  document.getElementById("confirmModal").classList.add("open");
}
window.confirmSwitchYes = function(){
  document.getElementById("confirmModal").classList.remove("open");
  resetSessionUIState(); activeUserIdx = -1; screenStack = ["gate"]; renderApp();
};
window.confirmSwitchNo = function(){ document.getElementById("confirmModal").classList.remove("open"); };

window.handleTripleBack = function(){
  playSfx("tap");
  if (curScreen() === "triple_doors") {
    openPinModal("Parent PIN to Exit Triple I Force", state.adminPinHash, () => {
      resetSessionUIState(); activeUserIdx = -1; screenStack = ["gate"]; renderApp();
    });
    return;
  }
  tripleBackTaps++;
  if (tripleBackTimer) clearTimeout(tripleBackTimer);
  tripleBackTimer = setTimeout(() => { tripleBackTaps = 0; }, 2500);
  if (tripleBackTaps < 3) {
    const left = 3 - tripleBackTaps;
    showToast("Tap Back " + left + " more time" + (left>1?"s":"") + " (" + tripleBackTaps + "/3)", "#9D174D");
    return;
  }
  tripleBackTaps = 0;
  clearActiveTimers();
  stopCurrentAnimalAudio();
  if (screenStack.length > 1) screenStack.pop();
  renderApp();
};

window.toggleManualFullscreen = function(){
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(()=>{});
    else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(()=>{});
  } catch(e){}
};

// =========================================================================
// 6. PIN MODAL (WITH 3-WRONG-PIN AUTO-RETURN TO GATE!)
// =========================================================================
let pinTarget = "", pinBuffer = "", pinOnSuccess = null;
const PIN_LOCK_KEY = "aiia_pin_lock_v9";
function getPinLockState(){
  try { return JSON.parse(localStorage.getItem(PIN_LOCK_KEY) || "{}") || {}; } catch(e){ return {}; }
}
function setPinLockState(obj){
  try { localStorage.setItem(PIN_LOCK_KEY, JSON.stringify(obj)); } catch(e){}
}

function openPinModal(title, expectedPin, onSuccess, badgeHtml){
  const lk = getPinLockState();
  const remMs = (lk.lockUntil || 0) - Date.now();
  if (remMs > 0) {
    showToast("PIN locked for " + Math.ceil(remMs / 1000) + "s — ask a parent", "#DC2626");
    return;
  }
  pinTarget = String(expectedPin);
  pinBuffer = ""; pinOnSuccess = onSuccess;
  document.getElementById("pinTitle").textContent = title;
  document.getElementById("pinBadge").innerHTML = badgeHtml || "";
  document.getElementById("pinError").textContent = "";
  updatePinDots();
  document.getElementById("pinModal").classList.add("open");
}
window.closePinModal = function(){ document.getElementById("pinModal").classList.remove("open"); pinBuffer = ""; };
function updatePinDots(){ document.querySelectorAll("#pinDots span").forEach((d,i)=>d.classList.toggle("filled", i < pinBuffer.length)); }

window.pinPress = function(ch){
  const lk = getPinLockState();
  if ((lk.lockUntil || 0) > Date.now()) {
    document.getElementById("pinError").textContent = "Locked — wait " + Math.ceil((lk.lockUntil - Date.now()) / 1000) + "s";
    return;
  }
  playSfx("tap");
  if (ch === "C") { pinBuffer = ""; updatePinDots(); return; }
  if (ch === "B") { pinBuffer = pinBuffer.slice(0,-1); updatePinDots(); return; }
  if (pinBuffer.length >= 4) return;
  pinBuffer += String(ch);
  updatePinDots();
  if (pinBuffer.length === 4) {
    if (verifyPin(pinBuffer, pinTarget)) {
      playSfx("ok");
      setPinLockState({ fails: 0, lockUntil: 0 });
      const cb = pinOnSuccess;
      window.closePinModal();
      if (cb) cb();
    } else {
      playSfx("no");
      const fails = Number(lk.fails || 0) + 1;
      pinBuffer = "";
      updatePinDots();
      if (fails >= 3) {
        setPinLockState({ fails: 0, lockUntil: Date.now() + 30000 });
        window.closePinModal();
        showToast("3 wrong PINs — 30s cooldown active", "#DC2626");
        resetSessionUIState();
        activeUserIdx = -1;
        screenStack = ["gate"];
        renderApp();
      } else {
        setPinLockState({ fails, lockUntil: 0 });
        document.getElementById("pinError").textContent = "Wrong PIN (" + fails + "/3 attempts)";
      }
    }
  }
};

// =========================================================================
// 7. UNIVERSAL WORD-TAP-TO-TRANSLATE (EN <-> SI) — OFF IN TIMED QUIZZES
// =========================================================================
function makeTappableText(text){
  const dict = (window.AIIA_CONTENT && window.AIIA_CONTENT.dict) || {};
  return String(text || "").split(/(\s+)/).map(tok => {
    const clean = tok.toLowerCase().replace(/[^a-z]/g, "");
    if (!clean) return escapeHtml(tok);
    const has = !!dict[clean];
    return `<span class="tap-word ${has?'has-def':''}" onclick="openWordDrawer('${clean}','${escapeJs(tok.trim())}')">${escapeHtml(tok)}</span>`;
  }).join("");
}

window.openWordDrawer = function(clean, raw){
  speakText(raw, 0.88, 1.0);
  const dict = (window.AIIA_CONTENT && window.AIIA_CONTENT.dict) || {};
  const entry = dict[clean];
  const dr = document.getElementById("wordDrawer");
  if (!dr) return;
  const showSi = state.settings.bilingualSinhala && activeUserIdx !== 99;
  dr.innerHTML = entry ? `
    <div class="wd-inner">
      <div>
        <strong class="wd-word">${escapeHtml(raw)}</strong>
        ${showSi && entry.si ? `<span class="si-badge">${escapeHtml(entry.si)}</span>` : ""}
        <div class="wd-def">${escapeHtml(entry.en || entry.def || "")}</div>
      </div>
      <div class="wd-acts">
        <button class="opt-btn active" onclick="saveVocabWord('${escapeJs(clean)}','${escapeJs(entry.en||"")}','${escapeJs(entry.si||"")}')">${state.settings.hideXpForKids !== false ? "⭐ Save to Vault" : "⭐ Save (+5 XP)"}</button>
        <button class="opt-btn" onclick="closeWordDrawer()">✕</button>
      </div>
    </div>
  ` : `
    <div class="wd-inner">
      <div><strong class="wd-word">${escapeHtml(raw)}</strong> — Pronounced aloud! Tap underlined words for full English + Sinhala definitions.</div>
      <button class="opt-btn" onclick="closeWordDrawer()">✕</button>
    </div>
  `;
  dr.classList.add("open");
};
window.closeWordDrawer = function(){ const dr = document.getElementById("wordDrawer"); if (dr) dr.classList.remove("open"); };

window.saveVocabWord = function(w, en, si){
  const st = state.students[activeUserIdx];
  if (!st) return;
  if (!st.savedWords.some(x => x.w === w)) {
    st.savedWords.push({ w, en, si });
    st.xp += 5; st.updatedAt = Date.now();
    checkBadges(st); saveState(); playSfx("ok");
    showToast(state.settings.hideXpForKids !== false ? ("Saved '" + w + "' to Word Vault!") : ("Saved '" + w + "' (+5 XP)!"), "#059669");
  } else showToast("Already in Word Bank!", "#334155");
};

// =========================================================================
// 8. TWO-WAY LIVE CLOUD SYNC (PUSH + PULL + TIMESTAMP MERGE)
// =========================================================================
function enqueueSync(type, payload){
  state.syncQueue.push({ ts: new Date().toISOString(), user: activeUserIdx>=0&&activeUserIdx<4 ? state.students[activeUserIdx].id : "TRIPLE_I", type, payload });
  if (state.syncQueue.length > 200) state.syncQueue = state.syncQueue.slice(-200);
  saveState();
  pushCloudSync(false);
}

let syncInFlight = false;

function applyCloudMeta(data){
  if (!data || typeof data !== "object") return;
  if (Array.isArray(data.students)) mergeCloudStudents(data.students);
  if (Array.isArray(data.customQs)) mergeCustomQs(data.customQs);
  if (Array.isArray(data.hostSessions)) {
    const hm = {};
    (state.hostSessions || []).concat(data.hostSessions).forEach(h => { if (h && h.id) hm[h.id] = h; });
    state.hostSessions = Object.values(hm).slice(-100);
  }
  if (typeof data.tripleStars === "number") state.tripleStars = Math.max(state.tripleStars || 0, data.tripleStars);
  if (typeof data.tasbihCount === "number") state.tasbihCount = Math.max(state.tasbihCount || 0, data.tasbihCount);
}

function pushCloudSync(manual){
  const url = (state.settings.sheetsUrl || "").trim();
  if (!url) { if (manual) showToast("Add Code.gs Web App URL in Master Admin first", "#B45309"); return Promise.resolve(false); }
  if (!navigator.onLine) { if (manual) showToast("Offline: " + state.syncQueue.length + " queued for Wi-Fi", "#334155"); return Promise.resolve(false); }
  if (syncInFlight && !manual) return Promise.resolve(false);
  syncInFlight = true;
  const batch = state.syncQueue.slice();
  const sentCount = batch.length;
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ app: "AIIA_FORCE_v9_0_2", action: "push", token: (state.settings.syncToken || "").trim(), device: navigator.platform || "Web", state, batch })
  }).then(r => r.json()).then(res => {
    if (res && res.ok) {
      // Remove only the items that were included in this batch (keep anything enqueued mid-flight)
      state.syncQueue = state.syncQueue.slice(sentCount);
      state.lastSync = new Date().toLocaleTimeString();
      if (res.state) applyCloudMeta(res.state);
      saveState();
      if (manual) showToast("Two-Way Cloud Sync Complete!", "#059669");
      updateSyncPill();
      return true;
    } else if (manual && res && res.error) {
      showToast("Sync error: " + res.error, "#DC2626");
    }
    return false;
  }).catch(() => {
    if (manual) showToast("Sync queued — check Code.gs deployment", "#B45309");
    return false;
  }).finally(() => { syncInFlight = false; });
}

function pullCloudSync(manual){
  const url = (state.settings.sheetsUrl || "").trim();
  if (!url || !navigator.onLine) return Promise.resolve(false);
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ app: "AIIA_FORCE_v9_0_2", action: "pull", token: (state.settings.syncToken || "").trim() })
  }).then(r => r.json()).then(data => {
    if (data && data.ok && Array.isArray(data.students)) {
      applyCloudMeta(data);
      state.lastSync = new Date().toLocaleTimeString();
      saveState();
      if (manual) { showToast("Pulled latest progress from Cloud!", "#059669"); renderApp(); }
      updateSyncPill();
      return true;
    } else if (manual && data && data.error) {
      showToast("Pull error: " + data.error, "#DC2626");
    }
    return false;
  }).catch(() => {
    if (manual) showToast("Pull failed — check Code.gs URL & token", "#B45309");
    return false;
  });
}

function mergeCloudStudents(cloudList){
  const byId = new Map();
  (Array.isArray(cloudList) ? cloudList : []).forEach(c => { if (c && c.id) byId.set(c.id, c); });
  state.students = state.students.map(local => {
    const c = byId.get(local.id);
    if (!c) return local;
    const base = (c.updatedAt || 0) > (local.updatedAt || 0) ? Object.assign({}, local, c) : Object.assign({}, c, local);
    base.id = local.id;
    base.seenIds = Object.assign({}, local.seenIds || {}, c.seenIds || {});
    base.completedUnits = Object.assign({}, local.completedUnits || {}, c.completedUnits || {});
    base.flaggedUnits = Object.assign({}, local.flaggedUnits || {}, c.flaggedUnits || {});
    base.currentTerm = Math.max(Number(local.currentTerm || 1), Number(c.currentTerm || 1));
    const vb = Object.assign({}, local.vocabBoxes || {});
    Object.keys(c.vocabBoxes || {}).forEach(k => { vb[k] = Math.max(Number(vb[k] || 1), Number(c.vocabBoxes[k] || 1)); });
    base.vocabBoxes = vb;
    const seenGd = new Set();
    base.goodDeeds = (local.goodDeeds || []).concat(c.goodDeeds || []).filter(g => {
      if (!g || !g.id || seenGd.has(g.id)) return false;
      seenGd.add(g.id); return true;
    }).slice(-120);
    base.savedWords = dedupeSavedWords((local.savedWords || []).concat(c.savedWords || []));
    base.badges = Array.from(new Set((local.badges || []).concat(c.badges || [])));
    base.dailyDates = Array.from(new Set((local.dailyDates || []).concat(c.dailyDates || [])));
    base.duaDone = Object.assign({}, local.duaDone || {}, c.duaDone || {});
    delete base.pin;
    return base;
  });
}

function mergeCustomQs(cloudQs){
  const map = {};
  (state.customQs || []).concat(cloudQs || []).forEach(q => { if (q && q.id) map[q.id] = q; });
  state.customQs = Object.values(map);
}

window.addEventListener("online", () => { updateSyncPill(); pullCloudSync(false).finally(() => pushCloudSync(false)); });
window.addEventListener("offline", updateSyncPill);
function updateSyncPill(){
  const el = document.getElementById("syncPill");
  if (!el) return;
  const on = navigator.onLine, q = state.syncQueue.length;
  el.textContent = on ? (q ? "Online • " + q + " queued" : "Online • Ready") : ("Offline Ready" + (q ? " • " + q + " queued" : ""));
  el.className = "sync-pill " + (on ? "online" : "offline");
}

// =========================================================================
// 9. PER-STUDENT PROGRESS & BADGES
// =========================================================================
function recordStudentAnswer(sIdx, q, isCorrect, ms){
  if (sIdx < 0 || sIdx > 3) return;
  const st = state.students[sIdx];
  st.total++; st.totalMs += Math.min(ms || 4000, 45000);
  const tp = q[2] || "General";
  if (!st.topicStats[tp]) st.topicStats[tp] = { c:0, t:0 };
  st.topicStats[tp].t++;
  if (isCorrect) {
    st.correct++; st.topicStats[tp].c++; st.streak++;
    st.xp += state.settings.doublePoints ? 20 : 10;
    st.mistakes = st.mistakes.filter(id => id !== q[0]);
  } else {
    st.streak = 0;
    if (!st.mistakes.includes(q[0])) st.mistakes.push(q[0]);
  }
  st.updatedAt = Date.now();
  checkBadges(st);
  saveState();
}
function checkBadges(st){
  const g = id => { if (!st.badges.includes(id)) st.badges.push(id); };
  if (st.xp >= 100) g("xp_100");
  if (st.xp >= 500) g("xp_500");
  if (st.streak >= 5) g("streak_5");
  if (st.savedWords.length >= 5) g("vocab_5");
}
function getWeakestTopic(st){
  let worst = "None yet", min = 101;
  Object.keys(st.topicStats || {}).forEach(k => {
    const o = st.topicStats[k];
    if (o.t >= 2) { const a = Math.round((o.c/o.t)*100); if (a < min) { min = a; worst = k + " (" + a + "%)"; } }
  });
  return worst;
}

// =========================================================================
// 10. MAIN RENDER ROUTER
// =========================================================================
function renderApp(){
  const root = document.getElementById("appRoot");
  if (!root) return;
  const sc = curScreen();
  if (sc === "gate") renderThreeDoorGate(root);
  else if (sc === "grade_select") renderGradeStudentSelect(root);
  else if (sc === "student_modes") (window.renderV9StudentHome ? window.renderV9StudentHome(root) : renderStudentModes(root));
  else if (sc === "mode_hub") renderModeHub(root);
  else if (sc === "triple_doors") renderTripleIDoors(root);
  else if (sc === "triple_sub") renderTripleSubDoors(root);
  else if (sc === "door_stage") renderDoorStage(root);
  updateSyncPill();
}

// -------------------------------------------------------------------------
// SCREEN 1: 3-DOOR MAIN ENTRY GATE (WITH TODDLER-SAFE 2s HOLD ON VAULTS)
// -------------------------------------------------------------------------
let holdTimer = null, holdTriggered = false;

function renderThreeDoorGate(root){
  root.innerHTML = `
    <div class="gate-wrap orient-bg">
      <header class="top-bar">
        <div class="brand">
          <span class="brand-logo">⚡</span>
          <div>
            <h1>AIIA FORCE <span class="ver">v9.0.2</span></h1>
            <p class="sub">Sri Lanka Bilingual Learning • Shafi'i Values • Offline PWA</p>
          </div>
        </div>
        <div class="top-actions">
          <span id="syncPill" class="sync-pill">Offline Ready</span>
          <button class="btn-admin" onclick="openParentHostStudio()">🎙️ Host</button>
          <button class="btn-admin" onclick="openMasterAdmin()">⚙️ Admin</button>
        </div>
      </header>
      <div class="gate-3-grid">
        <button class="hero-triple-door" onclick="enterTripleIForce()">
          <img src="${getPhotoSrc('jungle_scene')}" alt="Triple I Force">
          <div class="ht-overlay">
            <span class="ht-badge">AGES 3, 4 &amp; 6 • 100% ENGLISH ONLY</span>
            <h2>🌸 TRIPLE I FORCE</h2>
            <p>Spoken English Booklets • Real Photo Worlds • Calm Learning Studio</p>
            <div class="ht-cta">▶ Tap to Enter (No PIN!)</div>
          </div>
        </button>

        <div class="vault-col">
          <button class="study-vault vault-g7" oncontextmenu="return false"
            onpointerdown="startVaultHold(7,this,event)" onpointerup="cancelVaultHold(this)" onpointerleave="cancelVaultHold(this)" onpointercancel="cancelVaultHold(this)">
            <div class="vault-prog"></div>
            <div class="vault-inner">
              <span class="vault-tag">DOOR 1 • GRADE 7 (2027)</span>
              <h3>📘 Grade 7 Force</h3>
              <p>A1 &amp; I1 • NIE Term Syllabus • Zero Grade 5 Content</p>
              <div class="vault-lock">🔒 Press &amp; Hold 2s (Big Kids Only)</div>
            </div>
          </button>

          <button class="study-vault vault-g5" oncontextmenu="return false"
            onpointerdown="startVaultHold(5,this,event)" onpointerup="cancelVaultHold(this)" onpointerleave="cancelVaultHold(this)" onpointercancel="cancelVaultHold(this)">
            <div class="vault-prog"></div>
            <div class="vault-inner">
              <span class="vault-tag">DOOR 2 • GRADE 5 (2027)</span>
              <h3>🎓 Grade 5 Force</h3>
              <p>A2 &amp; I2 • Grade 5 Subjects &amp; Scholarship Prep</p>
              <div class="vault-lock">🔒 Press &amp; Hold 2s (Big Kids Only)</div>
            </div>
          </button>
        </div>
      </div>
    </div>
  `;
}

window.startVaultHold = function(grade, el, ev){
  if (ev && ev.preventDefault) ev.preventDefault();
  holdTriggered = false;
  el.classList.add("holding");
  clearTimeout(holdTimer);
  holdTimer = setTimeout(() => {
    holdTriggered = true;
    el.classList.remove("holding");
    playSfx("ok");
    activeGradeDoor = grade;
    pushScreen("grade_select");
  }, 1500);
};
window.cancelVaultHold = function(el){
  if (!el.classList.contains("holding")) return;
  clearTimeout(holdTimer);
  el.classList.remove("holding");
  if (!holdTriggered) {
    playSfx("tap");
    showToast("For Big Kids Only! Press & hold for 2 seconds to open.", "#1E293B");
  }
};

window.enterTripleIForce = function(){
  closeWordDrawer();
  playSfx("win");
  activeUserIdx = 99;
  screenStack = ["gate", "triple_doors"];
  speakText("Welcome to Triple I Force! Choose a door to learn!", 0.9, 1.12);
  renderApp();
};

window.openParentHostStudio = function(){ openPinModal("Parent Host Studio PIN", state.adminPinHash, () => { openDoor("v9_host_studio"); }); };
window.openMasterAdmin = function(){
  playSfx("tap");
  openPinModal("Master Admin PIN", state.adminPinHash, () => {
    currentDoor = "admin";
    pushScreen("door_stage");
  });
};

// -------------------------------------------------------------------------
// SCREEN 2: GRADE 7 (A1/I1) OR GRADE 5 (A2/I2) STRICT STUDENT SELECTOR
// -------------------------------------------------------------------------
function renderGradeStudentSelect(root){
  const list = state.students.map((st, idx) => ({ st, idx })).filter(x => x.st.grade === activeGradeDoor);
  root.innerHTML = `
    <div class="fs-stage orient-bg">
      <div class="stage-bar">
        <button class="btn-back" onclick="goBackInstant()">⬅ Back</button>
        <h2 class="stage-title">${activeGradeDoor === 7 ? "📘 Grade 7 Force (A1 & I1)" : "🎓 Grade 5 Force (A2 & I2)"}</h2>
        <button class="btn-back" onclick="goHomeInstant()">🏠 Home</button>
      </div>
      <div class="setup-body">
        <p class="muted" style="text-align:center;margin-bottom:16px">Select your profile and enter your personal 4-digit PIN.</p>
        <div class="two-student-grid">
          ${list.map(({st, idx}) => {
            const acc = st.total ? Math.round((st.correct/st.total)*100) : 0;
            return `
              <button class="login-card" style="background:${st.bg}" onclick="loginStudent(${idx})">
                <div class="lc-badge">GRADE ${st.grade} • 2027</div>
                <div class="lc-avatar">${st.name}</div>
                <div class="lc-name">${st.name}</div>
                <div class="lc-meta">${state.settings.hideXpForKids !== false ? ("🎯 " + acc + "% • 🔥 " + st.streak + " Streak") : ("⭐ " + st.xp + " XP • 🎯 " + acc + "% • 🔥 " + st.streak)}</div>
                <div class="lc-lock">🔒 Enter Personal PIN</div>
              </button>
            `;
          }).join("")}
        </div>
      </div>
    </div>
  `;
}

window.loginStudent = function(idx){
  const st = state.students[idx];
  const badge = `<span class="grade-pill" style="background:${escapeHtml(st.color)};font-size:0.9rem">${escapeHtml(st.name)} — Grade ${st.grade}</span>`;
  openPinModal("Enter PIN for " + st.name, st.pinHash, () => {
    resetSessionUIState();
    activeUserIdx = idx;
    pullCloudSync(false);
    screenStack = ["gate", "student_modes"];
    renderApp();
  }, badge);
};

// -------------------------------------------------------------------------
// SCREEN 3: INTENT-BASED 4-MODE ENTRY ("WHAT TIME IS IT?")
// -------------------------------------------------------------------------
function renderStudentModes(root){
  const st = state.students[activeUserIdx];
  const acc = st.total ? Math.round((st.correct/st.total)*100) : 0;
  const modes = [
    { id:"study", icon:"📚", title:"Study Time", sub: st.grade === 5 ? "Daily Warm-Up • G5 Subjects • Scholarship Prep • Shafi'i Pack • Stories" : "Daily Warm-Up • 20 Bilingual Stories • Shafi'i Wudu/Salah/Duas • Weak-Spot Clinic", col:"linear-gradient(135deg,#047857,#10B981)" },
    { id:"game", icon:"🎮", title:"Game Time", sub:"6 Single-Focus Bilingual Game Doors (Flashcards, Spelling, Sentences, Syn/Ant, Maths, Grammar)", col:"linear-gradient(135deg,#BE185D,#EC4899)" },
    { id:"arena", icon:"⚔️", title:"Fun / Arena Time", sub:"1P Solo • 2P Classmate Battle • 4P Cross-Grade Battle (with G5 Handicap!) • 10–40s Timers", col:"linear-gradient(135deg,#1D4ED8,#3B82F6)" },
    { id:"exam", icon:"📝", title:"Exam Time", sub:"Grade " + st.grade + " Timed MCQ Papers • Downloadable Written Papers • Trophies & Word Bank", col:"linear-gradient(135deg,#6D28D9,#8B5CF6)" }
  ];
  root.innerHTML = `
    <div class="doors-wrap orient-bg">
      <header class="top-bar">
        <div class="brand">
          <button class="btn-back" onclick="goHomeInstant()">🔄 Switch</button>
          <div>
            <h2>Salam, ${st.name}! <span class="grade-pill" style="background:${st.color}">Grade ${st.grade}</span></h2>
            <p class="sub">⭐ ${st.xp} XP • 🔥 ${st.streak} • 🎯 ${acc}%</p>
          </div>
        </div>
        <div class="top-actions">
          <button class="btn-back" onclick="toggleManualFullscreen()" title="Fullscreen">⛶</button>
          <span id="syncPill" class="sync-pill">Offline Ready</span>
        </div>
      </header>
      ${st.mission ? `<div class="mission-banner">🎯 <strong>Today's Mission:</strong> ${escapeHtml(st.mission)}</div>` : ""}
      <div class="mode-heading">What time is it right now?</div>
      <div class="four-modes-grid">
        ${modes.map(m => `
          <button class="door-card" style="background:${m.col}" onclick="openModeHub('${m.id}')">
            <div class="door-icon">${m.icon}</div>
            <h3>${m.title}</h3>
            <p>${m.sub}</p>
            <div class="door-enter">Enter ${m.title} →</div>
          </button>
        `).join("")}
      </div>
    </div>
  `;
}

window.openModeHub = function(m){
  playSfx("pop");
  activeMode = m;
  if (m === "arena") { currentDoor = "quiz_arena"; pushScreen("door_stage"); return; }
  pushScreen("mode_hub");
};

// -------------------------------------------------------------------------
// SCREEN 4: SUB-DOORS INSIDE STUDY / GAME / EXAM TIME
// -------------------------------------------------------------------------
function renderModeHub(root){
  const st = state.students[activeUserIdx];
  let title = "", doors = [];
  if (activeMode === "study") {
    title = "📚 Study Time — Grade " + st.grade;
    const doneCnt = Object.keys(st.completedUnits || {}).length;
    doors = [
      { id:"syllabus_hub", icon:"📅", title:"Term 1 / 2 / 3 Syllabus & Books", sub:doneCnt + " lessons completed • Drive Textbooks + Weekly Check-In", col:"linear-gradient(135deg,#1D4ED8,#3B82F6)" },
      { id:"daily_warmup", icon:"☀️", title:"Daily 5-Min Warm-Up", sub:"3 Bilingual Focus Words (EN+SI) + Streak Calendar", col:"linear-gradient(135deg,#0284C7,#38BDF8)" },
      { id:"shafii_hub", icon:"🕌", title:"Shafi'i Wudu, Salah & Duas", sub:"Verified 6-Fard Wudu • Step-by-Step Salah • Duas & 33x Tasbih", col:"linear-gradient(135deg,#065F46,#10B981)" },
      { id:"deeds_jar", icon:"🏺", title:"Islamic Good Deeds Jar", sub:(st.goodDeeds||[]).length + " glowing stars logged • Daily Shafi'i Adab Reflection", col:"linear-gradient(135deg,#0F766E,#14B8A6)" },
      { id:"vocab_bank", icon:"🧠", title:"Visual Vocabulary Memory Bank", sub:"Leitner 3-Box Spaced Repetition • Bilingual EN + SI Drill", col:"linear-gradient(135deg,#7C3AED,#A855F7)" },
      { id:"sports_hub", icon:"🏉", title:"Sports Academy (Rugby • Football • Cricket)", sub:"Official Rules, Scoring, Positions, Bilingual Terms & Quiz", col:"linear-gradient(135deg,#B45309,#F59E0B)" },
      { id:"stories", icon:"📖", title:"Tap-to-Learn Stories", sub:"20 Graded Bilingual Stories • Tap Any Word (EN + SI)", col:"linear-gradient(135deg,#6D28D9,#8B5CF6)" },
      { id:"weak_clinic", icon:"🩺", title:"Weak-Spot Clinic", sub:st.mistakes.length + " mistakes waiting • Adaptive Repair & Print Sheet", col:"linear-gradient(135deg,#B45309,#F59E0B)" }
    ];
    if (st.grade === 5) {
      doors.push({ id:"g5_subjects", icon:"📗", title:"Grade 5 Subjects Track", sub:"Standard G5 Maths, Environment, Sinhala, English & Islam", col:"linear-gradient(135deg,#0F766E,#14B8A6)" });
      doors.push({ id:"g5_scholarship", icon:"🏅", title:"Grade 5 Scholarship Prep", sub:"Separate Sri Lanka Scholarship Paper I (IQ) & Paper II", col:"linear-gradient(135deg,#B91C1C,#F97316)" });
    }
  } else if (activeMode === "game") {
    title = "🎮 Game Time — 6 Single-Focus Doors";
    doors = [
      { id:"game_flashcards", icon:"🃏", title:"Bilingual Flashcards", sub:"Tap to flip • EN + Sinhala + Pronunciation", col:"linear-gradient(135deg,#1D4ED8,#3B82F6)" },
      { id:"game_spelling", icon:"🐝", title:"Spelling Bee", sub:"Listen & spell exact English words", col:"linear-gradient(135deg,#B45309,#F59E0B)" },
      { id:"game_sentences", icon:"🧩", title:"Sentence Builder", sub:"Arrange words into accurate English sentences", col:"linear-gradient(135deg,#047857,#10B981)" },
      { id:"game_synant", icon:"🔄", title:"Synonyms & Antonyms", sub:"2x2 fast word-relationship builder", col:"linear-gradient(135deg,#6D28D9,#8B5CF6)" },
      { id:"game_maths", icon:"🔢", title:"Mental Maths Sprint", sub:"Grade " + st.grade + " quick calculation grid", col:"linear-gradient(135deg,#BE185D,#EC4899)" },
      { id:"game_grammar", icon:"✍️", title:"Grammar Fix-It", sub:"Spot and repair tricky English grammar errors", col:"linear-gradient(135deg,#0E7490,#06B6D4)" }
    ];
  } else {
    title = "📝 Exam Time — Grade " + st.grade;
    doors = [
      { id:"exam_sim", icon:"⏱️", title:"Timed MCQ Exam Simulator", sub:"Grade " + st.grade + " Full & Subject-Focused Mock Papers", col:"linear-gradient(135deg,#1D4ED8,#3B82F6)" },
      { id:"written_papers", icon:"🖨️", title:"Download Written Exam Papers", sub:"Non-MCQ Structured Papers (Print / Save PDF + Drive)", col:"linear-gradient(135deg,#047857,#10B981)" },
      { id:"mistake_sheet", icon:"📋", title:"Printable Mistake Review Sheet", sub:st.mistakes.length + " missed items ready • Bilingual EN + SI Print/PDF", col:"linear-gradient(135deg,#BE185D,#EC4899)" },
      { id:"trophies", icon:"🏆", title:"Trophies & Word Bank", sub:st.badges.length + "/8 Badges • " + st.savedWords.length + " Saved Bilingual Words", col:"linear-gradient(135deg,#B45309,#F59E0B)" }
    ];
  }

  root.innerHTML = `
    <div class="fs-stage orient-bg">
      ${studentBar(title)}
      <div class="doors-grid">
        ${doors.map(d => `
          <button class="door-card compact-door" style="background:${d.col}" onclick="openDoor('${d.id}')">
            <div class="door-icon">${d.icon}</div>
            <h3>${d.title}</h3>
            <p>${d.sub}</p>
            <div class="door-enter">Open Full-Screen →</div>
          </button>
        `).join("")}
      </div>
    </div>
  `;
}

function studentBar(title, rightHtml){
  return `
    <div class="stage-bar">
      <div style="display:flex;gap:6px">
        <button class="btn-back" onclick="goBackInstant()">⬅ Back</button>
        <button class="btn-back" onclick="goHomeInstant()">🏠 Home</button>
      </div>
      <h2 class="stage-title">${title}</h2>
      <div class="stage-right">${rightHtml || ""}</div>
    </div>
  `;
}

function tripleBar(title, rightHtml){
  return `
    <div class="stage-bar kids-bar">
      <button class="btn-kids-back" onclick="handleTripleBack()">⬅ 3x</button>
      <h2 class="stage-title kids-title">${title}</h2>
      <div class="stage-right">${rightHtml || ""}</div>
    </div>
  `;
}

window.openDoor = function(id){
  playSfx("pop");
  currentDoor = id;
  if (state.settings.autoFullscreen) window.toggleManualFullscreen();
  pushScreen("door_stage");
};

// -------------------------------------------------------------------------
// SCREEN 5: TRIPLE I FORCE — 3 CLEAN GIRLS' WORLD DOORS (ZERO STICKERS!)
// -------------------------------------------------------------------------
function renderTripleIDoors(root){
  const mainDoors = [
    { id:"booklets", photo:"sun", title:"Spoken English Booklets", sub:"Tap Real Photos • Daily Actions & Verbs!", badge:"CLASSROOM", col:"linear-gradient(135deg,#FB7185,#FDBA74)" },
    { id:"worlds", photo:"jungle_scene", title:"Explore Real Worlds", sub:"6 Real-Photo Panoramas • Real Animal Sounds!", badge:"6 WORLDS", col:"linear-gradient(135deg,#A78BFA,#F472B6)" },
    { id:"studio", photo:"parrot", title:"Learn & Music Studio", sub:"ABC Tracing • Puzzles • Photo Cards • Xylophone", badge:"AGES 3-4", col:"linear-gradient(135deg,#34D399,#60A5FA)" },
    { id:"phonics_direct", photo:"book", title:"Phonics & Early Readers", sub:"CVC Word Blending • Digraphs (sh/ch/th/ee)", badge:"AGES 5-6 PHONICS", col:"linear-gradient(135deg,#F59E0B,#FB7185)" }
  ];
  root.innerHTML = `
    <div class="triple-home">
      <header class="triple-bar">
        <div class="brand">
          <span style="font-size:1.9rem">🌸</span>
          <div>
            <h1>TRIPLE I FORCE</h1>
            <p style="margin:0;font-size:0.8rem;color:#9D174D;font-weight:800">Ages 3, 4 &amp; 6 • Calm English Learning World</p>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <div class="star-pill">⭐ ${state.tripleStars}</div>
          <button class="btn-parent-lock" style="background:#312E81;color:#FDE68A" onclick="openDoor('t_sleepy')">🌙 Sleepy World</button>
          <button class="btn-parent-lock" onclick="handleTripleBack()">🔒 Parent Exit</button>
        </div>
      </header>
      <div class="triple-3-grid">
        ${mainDoors.map(d => `
          <button class="triple-door" onclick="${d.id==='phonics_direct' ? "openDoor('t_phonics')" : `openTripleGroup('${d.id}')`}">
            <img src="${getPhotoSrc(d.photo)}" alt="${d.title}">
            <div class="td-overlay">
              <span class="td-badge" style="background:${d.col};color:#fff">${d.badge}</span>
              <h3>${d.title}</h3>
              <p>${d.sub}</p>
            </div>
          </button>
        `).join("")}
      </div>
    </div>
  `;
}

window.openTripleGroup = function(grp){
  playSfx("pop");
  tripleSubGroup = grp;
  pushScreen("triple_sub");
};

function renderTripleSubDoors(root){
  let title = "", items = [];
  if (tripleSubGroup === "booklets") {
    title = "📖 Spoken English Booklets";
    items = (window.AIIA_CONTENT.booklets || []).map(b => ({ id:"tb_" + b.id, photo:b.cover, title:b.title, sub:b.pages.length + " Real-Photo Action Sentences", badge:"LISTEN & SPEAK" }));
  } else if (tripleSubGroup === "worlds") {
    title = "🌍 Explore Real Worlds";
    items = [
      { id:"tw_jungle", photo:"jungle_scene", title:"Wild Jungle", sub:"10 Real Wild Animals", badge:"SEEK & FIND" },
      { id:"tw_farm", photo:"farm_scene", title:"Farm & Vehicles", sub:"11 Farm Friends & Trucks", badge:"EXPLORE" },
      { id:"tw_ocean", photo:"ocean_scene", title:"Ocean & Beach", sub:"Whale, Dolphin, Turtle & Boat", badge:"EXPLORE" },
      { id:"tw_home", photo:"home_scene", title:"Home & Fruits", sub:"Apple, Mango, Clock & Book", badge:"EXPLORE" },
      { id:"tw_garden", photo:"garden_scene", title:"Garden & Sky", sub:"Butterfly, Rose, Rainbow & Bee", badge:"EXPLORE" },
      { id:"tw_city", photo:"city_scene", title:"City Helpers", sub:"Doctor, Teacher, Police & Bus", badge:"EXPLORE" }
    ];
  } else {
    title = "🎨 Learn & Music Studio";
    items = [
      { id:"t_trace", photo:"parrot", title:"ABC & 123 Tracing", sub:"Finger Tracing with Phonics", badge:"WRITE" },
      { id:"t_cards", photo:"elephant", title:"Real Photo Word Cards", sub:"Word, Real Sound & Sentence", badge:"CARDS" },
      { id:"t_puzzle", photo:"lion", title:"4-Piece Photo Puzzles", sub:"Real Animal Puzzles + Peek", badge:"PUZZLE" },
      { id:"t_balloons", photo:"peacock", title:"Balloon Pop Phonics", sub:"Pop ABC Letters, 123 & Colors", badge:"PHONICS" },
      { id:"t_phone", photo:"dog", title:"Animal Phone & Xylophone", sub:"Call Animals & Play Music!", badge:"MUSIC" },
      { id:"t_soundquiz", photo:"cow", title:"Listen & Match Quiz", sub:"Hear Real Sound & Tap Photo", badge:"LISTEN" }
    ];
  }
  root.innerHTML = `
    <div class="triple-home">
      ${tripleBar(title, `<span class="star-pill">⭐ ${state.tripleStars}</span>`)}
      <div class="triple-sub-grid">
        ${items.map(d => `
          <button class="triple-door sub-door" onclick="openDoor('${d.id}')">
            <img src="${getPhotoSrc(d.photo)}" alt="${d.title}">
            <div class="td-overlay">
              <span class="td-badge">${d.badge}</span>
              <h3>${d.title}</h3>
              <p>${d.sub}</p>
            </div>
          </button>
        `).join("")}
      </div>
    </div>
  `;
}

// =========================================================================
// 11. DOOR STAGE DISPATCHER
// =========================================================================
function renderDoorStage(root){
  clearActiveTimers();
  const d = currentDoor || "";
  if (d === "syllabus_hub") renderSyllabusHub(root, "all");
  else if (d === "daily_warmup") renderDailyWarmup(root);
  else if (d === "shafii_hub") renderShafiiHub(root);
  else if (d === "stories") renderStoriesDoor(root);
  else if (d === "weak_clinic") { clinicTopicForce = ""; clinicTitle = "🩺 Weak-Spot Clinic"; renderWeakClinic(root); }
  else if (d === "quick_practice") renderWeakClinic(root);
  else if (d === "mistake_sheet") renderMistakeReviewSheet(root);
  else if (d === "sports_hub") renderSportsHub(root);
  else if (d === "vocab_bank") renderVocabBank(root);
  else if (d === "deeds_jar") renderDeedsJar(root);
  else if (d === "g5_subjects") renderSyllabusHub(root, "subjects");
  else if (d === "g5_scholarship") renderSyllabusHub(root, "scholarship");
  else if (d.indexOf("game_") === 0) renderSingleGame(root, d.slice(5));
  else if (d === "quiz_arena") renderQuizSetup(root);
  else if (d === "exam_sim") renderExamSetup(root);
  else if (d === "written_papers") renderWrittenPapers(root);
  else if (d === "trophies") renderTrophiesDoor(root);
  else if (d === "admin") renderAdminDoor(root);
  else if (d.indexOf("tb_") === 0) renderSpokenBooklet(root, d.slice(3));
  else if (d.indexOf("tw_") === 0) renderTripleWorld(root, d.slice(3));
  else if (d === "t_trace") renderTripleTracing(root);
  else if (d === "t_cards") renderTripleCards(root);
  else if (d === "t_puzzle") renderTriplePuzzle(root);
  else if (d === "t_balloons") renderTripleBalloons(root);
  else if (d === "t_phone") renderTriplePhoneXylo(root);
  else if (d === "t_soundquiz") renderTripleSoundQuiz(root);
  else if (d === "v9_packs_hub" && window.renderV9PacksHub) window.renderV9PacksHub(root);
  else if (d === "v9_spatial_iq" && window.renderV9SpatialIQ) window.renderV9SpatialIQ(root);
  else if (d === "v9_award_cabinet" && window.renderV9AwardCabinet) window.renderV9AwardCabinet(root);
  else if (d === "v9_host_studio" && window.renderV9HostStudio) window.renderV9HostStudio(root);
  else if (d === "v9_pack_manager" && window.renderV9PackManager) window.renderV9PackManager(root);
  else if (d === "v9_shadowing" && window.renderV9Shadowing) window.renderV9Shadowing(root);
  else if (d === "v9_lexicon" && window.renderV9Lexicon) window.renderV9Lexicon(root);
  else if (d === "t_phonics" && window.renderTriplePhonics) window.renderTriplePhonics(root);
  else if (d === "t_sleepy" && window.renderTripleSleepyWorld) window.renderTripleSleepyWorld(root);
}

// =========================================================================
// 12. BUG-01 FIXED: DAILY 5-MIN WARM-UP (FULL ENGLISH WORD + AUDIO + EN + SI)
// =========================================================================
function renderDailyWarmup(root){
  const st = state.students[activeUserIdx] || state.students[0];
  const fcs = window.AIIA_CONTENT.flashcards || [];
  const dayNum = Math.floor(Date.now() / 86400000);
  const words = [0,1,2].map(i => fcs[(dayNum * 3 + i) % fcs.length]);
  const showSi = state.settings.bilingualSinhala;
  const td = todayStr();
  const doneToday = st.dailyDates.includes(td);
  const now = new Date(), yr = now.getFullYear(), mo = now.getMonth();
  const daysInMo = new Date(yr, mo + 1, 0).getDate();
  const monthPrefix = yr + "-" + String(mo+1).padStart(2,"0") + "-";
  const completedCount = st.dailyDates.filter(d => d.indexOf(monthPrefix) === 0).length;

  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("☀️ Daily 5-Minute Warm-Up", `<span class="pill-info">🔥 ${st.dailyDates.length} Days</span>`)}
      <div class="setup-body">
        <div class="setup-card">
          <h3>Step 1: Today's 3 Bilingual Focus Words</h3>
          <div class="daily-word-stack">
            ${words.map(w => {
              const wordTxt = w.front || w.word || w.w || w.enWord || "Word";
              const enDef = w.back || w.en || w.def || "";
              const siDef = w.si || "";
              return `
                <div class="daily-word-card">
                  <div class="dwc-top">
                    <strong class="dwc-en">${escapeHtml(wordTxt)}</strong>
                    <button class="btn-mini-spk" onclick="speakText('${escapeJs(wordTxt + ". " + enDef)}',0.88,1)">🔊 Listen</button>
                  </div>
                  <div class="dwc-def">${escapeHtml(enDef)}</div>
                  ${showSi && siDef ? `<div style="margin-top:6px"><span class="si-badge" style="margin:0">${escapeHtml(siDef)}</span></div>` : ""}
                </div>
              `;
            }).join("")}
          </div>
          <button class="btn-launch full-w" onclick="completeDailyWarmup()">
            ${doneToday ? "✅ Warm-Up Completed Today! (+ Practice 5 Weak-Spot Qs)" : (state.settings.hideXpForKids !== false ? "🚀 Complete Warm-Up & Start 5-Q Sprint" : "🚀 Complete Warm-Up (+25 XP) & Start 5-Q Sprint")}
          </button>
        </div>

        <div class="setup-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
            <h3 style="margin:0">📅 Monthly Streak Calendar</h3>
            <span class="pill-info">${completedCount} / ${daysInMo} days this month</span>
          </div>
          <div class="cal-grid">
            ${Array.from({length:daysInMo}, (_,i) => {
              const dStr = monthPrefix + String(i+1).padStart(2,"0");
              const isDone = st.dailyDates.includes(dStr);
              const isTd = dStr === td;
              return `<div class="cal-cell ${isDone?'done':''} ${isTd?'today':''}">${i+1}</div>`;
            }).join("")}
          </div>
        </div>
      </div>
    </div>
  `;
}

window.completeDailyWarmup = function(){
  const st = state.students[activeUserIdx];
  const td = todayStr();
  if (st && !st.dailyDates.includes(td)) {
    st.dailyDates.push(td); st.xp += 25; st.updatedAt = Date.now();
    checkBadges(st); saveState();
    enqueueSync("daily_warmup", { date: td });
    playSfx("win"); launchConfetti(false);
  }
  currentDoor = "weak_clinic";
  renderApp();
};

// =========================================================================
// 13. VERIFIED SHAFI'I WUDU, SALAH & DAILY DUAS + 33x TASBIH HUB
// =========================================================================
let shafiiTab = "wudu";

function renderShafiiHub(root){
  const pack = window.AIIA_CONTENT.shafii;
  const st = state.students[activeUserIdx] || state.students[0];
  let body = "";

  if (shafiiTab === "wudu") {
    body = `
      <div class="setup-card">
        <h3>${escapeHtml(pack.wudu.title)}</h3>
        <p class="muted">${makeTappableText(pack.wudu.note)}</p>
        <div class="review-list">
          ${pack.wudu.steps.map(s => `
            <div class="rev-item shafii-step">
              <div class="sh-head"><span class="sh-badge ${s.type.indexOf('FARD')===0?'fard':''}">${s.type}</span><strong>${s.num}. ${escapeHtml(s.name)}</strong></div>
              ${s.arabic ? `<div class="ar-txt">${s.arabic}</div>` : ""}
              ${s.trans ? `<div class="trans-txt">${escapeHtml(s.trans)}</div>` : ""}
              <p style="margin:6px 0 0">${makeTappableText(s.detail)}</p>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  } else if (shafiiTab === "salah") {
    body = `
      <div class="setup-card">
        <h3>${escapeHtml(pack.salah.title)}</h3>
        <div class="review-list" style="margin-bottom:14px">
          ${pack.salah.prayers.map(p => `<div class="rev-item"><strong>${p.name}</strong> — <span style="color:#34D399">${p.fard}</span> • <span class="muted">${p.sunnah}</span></div>`).join("")}
        </div>
        <div class="review-list">
          ${pack.salah.steps.map(s => `
            <div class="rev-item shafii-step">
              <div class="sh-head"><strong>Step ${s.num}: ${escapeHtml(s.name)}</strong><button class="btn-mini-spk" onclick="speakText('${escapeJs(s.name + ". " + s.detail)}',0.88,1)">🔊</button></div>
              ${s.arabic ? `<div class="ar-txt">${s.arabic}</div>` : ""}
              <div class="trans-txt">${escapeHtml(s.trans)}</div>
              <p style="margin:6px 0 0">${makeTappableText(s.detail)}</p>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  } else if (shafiiTab === "duas") {
    const doneCnt = pack.duas.filter(d => st.duaDone[d.id]).length;
    body = `
      <div class="setup-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
          <h3 style="margin:0">🤲 Daily Masnoon Duas (Hisnul Muslim)</h3>
          <span class="pill-info">Memorized: ${doneCnt}/${pack.duas.length}</span>
        </div>
        <div class="review-list">
          ${pack.duas.map(d => `
            <div class="rev-item shafii-step">
              <div class="sh-head">
                <strong>${escapeHtml(d.title)} <span class="muted">(${d.cat})</span></strong>
                <div style="display:flex;gap:6px">
                  <button class="btn-mini-spk" onclick="speakText('${escapeJs(d.title + ". " + d.en)}',0.86,1)">🔊</button>
                  <button class="opt-btn ${st.duaDone[d.id]?'active':''}" style="padding:4px 10px;font-size:0.78rem" onclick="toggleDuaDone('${d.id}')">${st.duaDone[d.id]?'✅ Memorized':'Mark Done'}</button>
                </div>
              </div>
              <div class="ar-txt">${d.arabic}</div>
              <div class="trans-txt">${escapeHtml(d.trans)}</div>
              <div style="margin-top:4px">${makeTappableText(d.en)}</div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  } else {
    body = `
      <div class="setup-card" style="text-align:center">
        <h3>📿 Post-Salah 33x Zikr / Tasbih Counter</h3>
        <p class="muted">SubhanAllah (33) • Alhamdulillah (33) • Allahu Akbar (33)</p>
        <div class="tasbih-num">${state.tasbihCount} / 33</div>
        <div class="opt-row" style="justify-content:center">
          <button class="btn-launch" style="margin:0;min-width:180px" onclick="tapTasbih()">Tap +1</button>
          <button class="opt-btn" onclick="state.tasbihCount=0;saveState();renderApp()">🔄 Reset</button>
        </div>
      </div>
      <div class="setup-card">
        <h3>📖 Essential Short Surahs &amp; Ayat al-Kursi</h3>
        <div class="review-list">
          ${pack.surahs.map(s => `
            <div class="rev-item shafii-step">
              <div class="sh-head">
                <strong>${escapeHtml(s.name)}</strong>
                <button class="opt-btn ${st.duaDone[s.id]?'active':''}" style="padding:4px 10px;font-size:0.78rem" onclick="toggleDuaDone('${s.id}')">${st.duaDone[s.id]?'✅ Memorized':'Mark Done'}</button>
              </div>
              <div class="muted" style="font-size:0.82rem">${escapeHtml(s.verses)}</div>
              <div class="ar-txt" style="margin-top:8px">${s.arabic}</div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("🕌 Shafi'i Islamic Learning Hub", `<span class="pill-info">Tap English words for EN+SI</span>`)}
      <div class="setup-body">
        <div class="seg-4">
          <button class="opt-btn ${shafiiTab==='wudu'?'active':''}" onclick="shafiiTab='wudu';renderApp()">💧 Wudu</button>
          <button class="opt-btn ${shafiiTab==='salah'?'active':''}" onclick="shafiiTab='salah';renderApp()">🕌 Salah</button>
          <button class="opt-btn ${shafiiTab==='duas'?'active':''}" onclick="shafiiTab='duas';renderApp()">🤲 Duas</button>
          <button class="opt-btn ${shafiiTab==='surahs'?'active':''}" onclick="shafiiTab='surahs';renderApp()">📿 Surahs &amp; Zikr</button>
        </div>
        ${body}
      </div>
    </div>
  `;
}

window.toggleDuaDone = function(id){
  const st = state.students[activeUserIdx];
  if (!st) return;
  st.duaDone[id] = !st.duaDone[id];
  if (st.duaDone[id]) { st.xp += 10; playSfx("ok"); }
  st.updatedAt = Date.now(); saveState(); renderApp();
};
window.tapTasbih = function(){
  haptic(15); playSfx("tap");
  state.tasbihCount = (state.tasbihCount + 1) % 34;
  if (state.tasbihCount === 33) { playSfx("ok"); showToast("33x Complete! MashaAllah!", "#059669"); }
  saveState(); renderApp();
};

// =========================================================================
// 14. QUIZ ARENA (10s/20s/30s/40s TIMERS, 2P CLASSMATE, 4P + G5 HANDICAP)
// =========================================================================
let arenaCfg = { mode: "1p", timer: 20, topic: "ALL", rounds: 10 };
let arenaState = null;

function renderQuizSetup(root){
  const st = state.students[activeUserIdx] || state.students[0];
  const strictG = arenaCfg.mode === "4p" ? "cross" : st.grade;
  const availQs = getAllQuestions().filter(q => strictG === "cross" ? (q[2].indexOf("G5")!==0 && q[2].indexOf("G7")!==0) : (q[1] === strictG || q[1] === 0));
  const topics = ["ALL"].concat(Array.from(new Set(availQs.map(q => q[2]))).sort());
  if (!topics.includes(arenaCfg.topic)) arenaCfg.topic = "ALL";
  const mate = state.students.find(x => x.grade === st.grade && x.id !== st.id);

  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("⚔️ Quiz Arena", `<span class="pill-info">${availQs.length} Unique Qs</span>`)}
      <div class="setup-body">
        <div class="setup-card">
          <h3>1. Battle Format</h3>
          <div class="grid-2x2">
            <button class="opt-btn ${arenaCfg.mode==='1p'?'active':''}" onclick="arenaCfg.mode='1p';renderApp()">👤 1P Solo (${st.name})</button>
            <button class="opt-btn ${arenaCfg.mode==='2p'?'active':''}" onclick="arenaCfg.mode='2p';renderApp()">⚔️ 2P Classmate (${st.name} vs ${mate?mate.name:''})</button>
            <button class="opt-btn ${arenaCfg.mode==='4p'?'active':''}" onclick="arenaCfg.mode='4p';renderApp()">🏆 4P Cross-Grade (A1, I1, A2, I2)</button>
            <button class="opt-btn" disabled style="opacity:0.75">⚖️ G5 Handicap: ${state.settings.g5Handicap ? 'ON (+5s & 1.25x)' : 'OFF'}</button>
          </div>
          <h3>2. Topic (${arenaCfg.mode==='4p' ? 'Shared English & GK' : 'Grade ' + st.grade + ' Strict Syllabus'})</h3>
          <select class="sel-input full-w" onchange="arenaCfg.topic=this.value">
            ${topics.map(t => `<option value="${escapeHtml(t)}" ${arenaCfg.topic===t?'selected':''}>${escapeHtml(t)}</option>`).join("")}
          </select>
          <h3>3. Question Timer (Word-Tap OFF in Timed Quiz)</h3>
          <div class="seg-4">
            ${[10,20,30,40].map(sec => `<button class="opt-btn ${arenaCfg.timer===sec?'active':''}" onclick="arenaCfg.timer=${sec};renderApp()">⏱ ${sec}s</button>`).join("")}
          </div>
          <h3>4. Number of Questions</h3>
          <div class="seg-3">
            ${[10,15,20].map(r => `<button class="opt-btn ${arenaCfg.rounds===r?'active':''}" onclick="arenaCfg.rounds=${r};renderApp()">${r} Qs</button>`).join("")}
          </div>
          <button class="btn-launch full-w" onclick="startArenaCountdown()">🚀 Launch Arena Battle!</button>
        </div>
      </div>
    </div>
  `;
}

window.startArenaCountdown = function(){
  const st = state.students[activeUserIdx] || state.students[0];
  let indices = [activeUserIdx >= 0 && activeUserIdx < 4 ? activeUserIdx : 0];
  if (arenaCfg.mode === "2p") {
    const mateIdx = state.students.findIndex(x => x.grade === st.grade && x.id !== st.id);
    if (mateIdx >= 0) indices.push(mateIdx);
  } else if (arenaCfg.mode === "4p") {
    indices = [0, 1, 2, 3];
  }
  const strictG = arenaCfg.mode === "4p" ? "cross" : st.grade;
  const qs = pickZeroRepeatQuestions(arenaCfg.rounds, arenaCfg.topic, strictG, indices[0]);
  const players = indices.map(sIdx => ({
    sIdx, name: state.students[sIdx].name, grade: state.students[sIdx].grade, color: state.students[sIdx].color,
    score: 0, answered: false, lastResult: "",
    extraSec: (arenaCfg.mode === "4p" && state.settings.g5Handicap && state.students[sIdx].grade === 5) ? 5 : 0
  }));
  arenaState = { qs, idx: 0, players, timeLeft: arenaCfg.timer, qStartMs: Date.now(), shuffledOpts: [], missed: [] };
  const root = document.getElementById("appRoot");
  root.innerHTML = `<div class="countdown-screen"><div id="cdNum" class="cd-num">3</div></div>`;
  let c = 3; playTone(440,0.14,"triangle",0.2);
  const iv = setInterval(() => {
    c--;
    const el = document.getElementById("cdNum");
    if (c > 0) { if (el) el.textContent = String(c); playTone(520+(3-c)*80,0.14,"triangle",0.2); }
    else if (c === 0) { if (el) el.textContent = "GO!"; playSfx("ok"); }
    else { clearInterval(iv); loadArenaQuestion(); }
  }, 600);
  activeIntervals.push(iv);
};

function loadArenaQuestion(){
  clearActiveTimers();
  if (arenaState.idx >= arenaState.qs.length) { renderArenaPodium(); return; }
  const q = arenaState.qs[arenaState.idx];
  const opts = q[4].map((txt,i) => ({ txt, isCorrect: i === 0 }));
  shuffleArr(opts);
  arenaState.shuffledOpts = opts;
  const maxExtra = Math.max.apply(null, arenaState.players.map(p => p.extraSec));
  arenaState.timeLeft = arenaCfg.timer + maxExtra;
  arenaState.baseTime = arenaCfg.timer;
  arenaState.qStartMs = Date.now();
  arenaState.players.forEach(p => { p.answered = false; p.lastResult = ""; });
  renderArenaBoard();
  const iv = setInterval(() => {
    arenaState.timeLeft--;
    document.querySelectorAll(".arena-timer").forEach(el => {
      const pi = Number(el.getAttribute("data-pi") || 0);
      const p = arenaState.players[pi];
      const pLeft = Math.max(0, arenaState.timeLeft - (maxExtra - (p ? p.extraSec : 0)));
      el.textContent = "⏱ " + pLeft + "s";
    });
    if (arenaState.timeLeft <= 0) { clearInterval(iv); arenaState.idx++; loadArenaQuestion(); }
  }, 1000);
  activeIntervals.push(iv);
}

function renderArenaBoard(){
  const root = document.getElementById("appRoot");
  const q = arenaState.qs[arenaState.idx];
  const n = arenaState.players.length;
  const gridClass = n === 1 ? "arena-1p" : n === 2 ? "arena-2p" : "arena-4p";
  const maxExtra = Math.max.apply(null, arenaState.players.map(p => p.extraSec));
  const panels = arenaState.players.map((p, pi) => {
    const rot = (n === 2 && pi === 0) || (n === 4 && pi < 2);
    const pLeft = Math.max(0, arenaState.timeLeft - (maxExtra - p.extraSec));
    return `
      <div class="arena-pane ${rot?'rot-180':''}" style="border-color:${p.color}">
        <div class="ap-head" style="background:${p.color}">
          <span>${p.name} (G${p.grade})${p.extraSec?' ⚖️':''} • ${p.score}</span>
          <span>Q${arenaState.idx+1}/${arenaState.qs.length}</span>
          <span class="arena-timer" data-pi="${pi}">⏱ ${pLeft}s</span>
        </div>
        <div class="ap-q">${escapeHtml(q[3])}</div>
        <div class="ap-opts">
          ${arenaState.shuffledOpts.map((o, oi) => `
            <button class="ap-opt ${p.answered ? (o.isCorrect?'opt-ok':'opt-dim') : ''}" ${p.answered?'disabled':''} onclick="answerArena(${pi},${oi})">${escapeHtml(o.txt)}</button>
          `).join("")}
        </div>
        ${p.lastResult ? `<div class="ap-fb">${escapeHtml(p.lastResult)}</div>` : ""}
      </div>
    `;
  }).join("");
  root.innerHTML = `
    <div class="arena-shell">
      <button class="arena-exit-fab" onclick="goBackInstant()">⬅ Exit</button>
      <div class="arena-grid ${gridClass}">${panels}</div>
    </div>
  `;
}

window.answerArena = function(pi, oi){
  const p = arenaState.players[pi];
  if (!p || p.answered) return;
  const maxExtra = Math.max.apply(null, arenaState.players.map(pl => pl.extraSec));
  const pLeft = Math.max(0, arenaState.timeLeft - (maxExtra - p.extraSec));
  if (pLeft <= 0) { p.answered = true; p.lastResult = "⏱ Time up!"; renderArenaBoard(); return; }
  const q = arenaState.qs[arenaState.idx], o = arenaState.shuffledOpts[oi];
  p.answered = true;
  if (o.isCorrect) {
    let pts = Math.max(10, arenaState.timeLeft * 2) * (state.settings.doublePoints ? 2 : 1);
    if (p.extraSec > 0) pts = Math.round(pts * 1.25);
    p.score += pts; p.lastResult = "✅ +" + pts + " pts"; playSfx("ok");
  } else {
    p.lastResult = "❌ " + q[4][0]; playSfx("no");
    if (!arenaState.missed.includes(q)) arenaState.missed.push(q);
  }
  recordStudentAnswer(p.sIdx, q, o.isCorrect, Date.now() - arenaState.qStartMs);
  renderArenaBoard();
  if (arenaState.players.every(pl => pl.answered)) {
    clearActiveTimers();
    arenaNextTimer = setTimeout(() => { arenaNextTimer = null; arenaState.idx++; loadArenaQuestion(); }, 850);
  }
};

function renderArenaPodium(){
  clearActiveTimers(); playSfx("win"); launchConfetti(false);
  const sorted = arenaState.players.slice().sort((a,b) => b.score - a.score);
  if (sorted[0]) { const ws = state.students[sorted[0].sIdx]; if (ws && !ws.badges.includes("first_win")) { ws.badges.push("first_win"); saveState(); } }
  enqueueSync("quiz_arena", { winner: sorted[0]?.name, scores: sorted.map(p => ({ n:p.name, s:p.score })) });
  const root = document.getElementById("appRoot");
  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("🏆 Arena Winner Podium")}
      <div class="setup-body">
        <div class="setup-card" style="text-align:center">
          <div style="font-size:3.5rem">👑</div>
          <h2>${sorted[0].name} Wins!</h2>
          <div class="podium-list">
            ${sorted.map((p,i) => `<div class="podium-row" style="border-left:6px solid ${p.color}"><span>#${i+1} ${p.name} (G${p.grade})</span><strong>${p.score} pts</strong></div>`).join("")}
          </div>
          <button class="btn-launch full-w" onclick="startArenaCountdown()">🔄 Play Again</button>
        </div>
        ${arenaState.missed.length ? `
          <div class="setup-card">
            <h3>📖 Review Missed Questions (Tap any word for EN + SI!)</h3>
            <div class="review-list">
              ${arenaState.missed.map(q => `<div class="rev-item"><div>${makeTappableText(q[3])}</div><div style="color:#34D399;margin-top:4px">✅ ${makeTappableText(q[4][0])}</div>${q[5]?`<div class="muted">${makeTappableText(q[5])}</div>`:""}</div>`).join("")}
            </div>
          </div>
        ` : ""}
      </div>
    </div>
  `;
}

// =========================================================================
// 15. GRADE-STRICT EXAM SIMULATOR (BUG-04 FIXED) + DOWNLOADABLE WRITTEN PAPERS
// =========================================================================
let examState = null;

function renderExamSetup(root){
  const st = state.students[activeUserIdx] || state.students[0];
  const isG5 = st.grade === 5;
  const fullPapers = isG5 ? [
    { c:25, m:20, t:"ALL", title:"🎓 Grade 5 Scholarship Full Mock", sub:"25 Hard Qs • 20 Min • Grade 5 Syllabus Only" },
    { c:20, m:15, t:"G5 Scholarship IQ", title:"🧠 Grade 5 Scholarship IQ Paper", sub:"20 Logic & Pattern Qs • 15 Min" }
  ] : [
    { c:40, m:30, t:"ALL", title:"📘 Grade 7 Full Term Test Paper", sub:"40 Hard Qs • 30 Min • Grade 7 NIE Syllabus Only" },
    { c:20, m:15, t:"G7 NIE Science & Geo", title:"🔬 Grade 7 Science & Geography Paper", sub:"20 NIE Qs • 15 Min" }
  ];
  const mocks = [
    { c:15, m:12, t:"Maths Challenge", title:"🔢 Maths Mock" },
    { c:15, m:12, t:"English Vocab", title:"📚 English Mock" },
    { c:15, m:12, t:"Islamic & Values", title:"🕌 Islamic Mock" },
    { c:15, m:12, t:isG5 ? "G5 Environment & SL" : "English Grammar", title:isG5 ? "🌿 Environment Mock" : "✍️ Grammar Mock" }
  ];

  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("📝 Grade " + st.grade + " Exam Simulator")}
      <div class="setup-body">
        <div class="setup-card">
          <h3>Full Timed Papers (Grade ${st.grade} Only)</h3>
          <div class="compact-stack">
            ${fullPapers.map(p => `
              <button class="compact-exam-card" onclick="startExam(${p.c},${p.m},'${escapeJs(p.t)}','${escapeJs(p.title)}')">
                <strong>${p.title}</strong><span>${p.sub}</span>
              </button>
            `).join("")}
          </div>
          <h3>Subject-Focused Mock Papers</h3>
          <div class="grid-2x2">
            ${mocks.map(m => `
              <button class="compact-exam-card sub-mock" onclick="startExam(${m.c},${m.m},'${escapeJs(m.t)}','${escapeJs(m.title)}')">
                <strong>${m.title}</strong><span>${m.c} Qs • ${m.m} Min</span>
              </button>
            `).join("")}
          </div>
        </div>
      </div>
    </div>
  `;
}

window.startExam = function(count, mins, topic, label){
  const st = state.students[activeUserIdx] || state.students[0];
  const qs = pickZeroRepeatQuestions(count, topic, st.grade, activeUserIdx).map(q => {
    const opts = q[4].map((t,i) => ({ txt:t, isCorrect:i===0 }));
    shuffleArr(opts);
    return { q, opts, chosen:-1, flagged:false };
  });
  examState = { label, items: qs, idx: 0, secLeft: mins * 60, submitted: false };
  renderExamRunner();
  const iv = setInterval(() => {
    if (!examState || examState.submitted) { clearInterval(iv); return; }
    examState.secLeft--;
    const el = document.getElementById("examClock");
    if (el) el.textContent = formatMMSS(examState.secLeft);
    if (examState.secLeft <= 0) { clearInterval(iv); submitExam(); }
  }, 1000);
  activeIntervals.push(iv);
};

function renderExamRunner(){
  const root = document.getElementById("appRoot");
  const cur = examState.items[examState.idx];
  const ansCnt = examState.items.filter(x => x.chosen >= 0).length;
  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("📝 " + examState.label, `<span id="examClock" class="pill-warn">${formatMMSS(examState.secLeft)}</span><button class="btn-submit-exam" onclick="submitExam()">Submit (${ansCnt}/${examState.items.length})</button>`)}
      <div class="exam-layout">
        <div class="exam-main">
          <div class="exam-q-head">
            <span class="pill-info">Q${examState.idx+1}/${examState.items.length} • ${escapeHtml(cur.q[2])}</span>
            <button class="opt-btn ${cur.flagged?'active':''}" onclick="toggleExamFlag()">${cur.flagged?'🚩 Flagged':'🏳 Flag'}</button>
          </div>
          <h3 class="exam-stem">${escapeHtml(cur.q[3])}</h3>
          <div class="exam-opts">
            ${cur.opts.map((o,i) => `<button class="exam-opt ${cur.chosen===i?'selected':''}" onclick="pickExamOpt(${i})"><span class="opt-letter">${String.fromCharCode(65+i)}</span> ${escapeHtml(o.txt)}</button>`).join("")}
          </div>
          <div class="exam-nav">
            <button class="opt-btn" ${examState.idx===0?'disabled':''} onclick="jumpExam(${examState.idx-1})">⬅ Prev</button>
            <button class="btn-launch" style="margin:0;padding:11px 22px" onclick="jumpExam(${Math.min(examState.items.length-1, examState.idx+1)})">Next ➡</button>
          </div>
        </div>
        <div class="exam-grid-box">
          <h4 style="margin:0 0 8px">Question Jump Grid</h4>
          <div class="jump-grid">
            ${examState.items.map((it,i) => `<button class="jg-btn ${i===examState.idx?'cur':''} ${it.chosen>=0?'ans':''} ${it.flagged?'flg':''}" onclick="jumpExam(${i})">${i+1}</button>`).join("")}
          </div>
        </div>
      </div>
    </div>
  `;
}

window.pickExamOpt = function(i){ playSfx("tap"); examState.items[examState.idx].chosen = i; renderExamRunner(); };
window.toggleExamFlag = function(){ examState.items[examState.idx].flagged = !examState.items[examState.idx].flagged; renderExamRunner(); };
window.jumpExam = function(i){ examState.idx = i; renderExamRunner(); };

window.submitExam = function(){
  clearActiveTimers();
  examState.submitted = true;
  let score = 0; const byTopic = {};
  examState.items.forEach(it => {
    const ok = it.chosen >= 0 && it.opts[it.chosen].isCorrect;
    if (ok) score++;
    const tp = it.q[2]; if (!byTopic[tp]) byTopic[tp] = { c:0, t:0 };
    byTopic[tp].t++; if (ok) byTopic[tp].c++;
    if (activeUserIdx >= 0 && activeUserIdx < 4) recordStudentAnswer(activeUserIdx, it.q, ok, 5000);
  });
  const pct = Math.round((score / examState.items.length) * 100);
  if (activeUserIdx >= 0 && activeUserIdx < 4) { const st = state.students[activeUserIdx]; if (!st.badges.includes("exam_pass")) st.badges.push("exam_pass"); saveState(); }
  enqueueSync("exam_sim", { label: examState.label, score, total: examState.items.length, pct });
  if (pct >= 70) { playSfx("win"); launchConfetti(false); }
  const missed = examState.items.filter(it => !(it.chosen >= 0 && it.opts[it.chosen].isCorrect));
  const root = document.getElementById("appRoot");
  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("🎓 Official Scorecard", `<span class="pill-info">${pct}%</span>`)}
      <div class="setup-body">
        <div class="setup-card">
          <h2>Score: ${score} / ${examState.items.length} (${pct}%)</h2>
          <div class="topic-bars">
            ${Object.keys(byTopic).map(k => { const p = Math.round((byTopic[k].c/byTopic[k].t)*100); return `<div class="tbar-row"><span>${escapeHtml(k)}</span><div class="tbar-track"><div class="tbar-fill" style="width:${p}%"></div></div><strong>${byTopic[k].c}/${byTopic[k].t}</strong></div>`; }).join("")}
          </div>
          <h3>Missed Questions (Tap any word for EN + SI!)</h3>
          <div class="review-list">
            ${missed.slice(0,15).map(it => `<div class="rev-item"><div>${makeTappableText(it.q[3])}</div><div style="color:#34D399">✅ ${makeTappableText(it.q[4][0])}</div>${it.q[5]?`<div class="muted">${makeTappableText(it.q[5])}</div>`:""}</div>`).join("") || "<p style='color:#34D399'>Perfect paper! Zero mistakes!</p>"}
          </div>
          <button class="opt-btn active" style="width:100%;padding:12px;margin-bottom:10px" onclick="openDoor('mistake_sheet')">🖨️ Open Printable Mistake Review Sheet</button>
          <button class="btn-launch full-w" onclick="renderExamSetup(document.getElementById('appRoot'))">📝 Take Another Paper</button>
        </div>
      </div>
    </div>
  `;
};

// --- DOWNLOADABLE NON-MCQ WRITTEN EXAM PAPERS (PRINT / SAVE PDF + DRIVE) ---
let activePaperObj = null;

function renderWrittenPapers(root){
  const st = state.students[activeUserIdx] || state.students[0];
  const cfg = (window.AIIA_CONTENT.writtenPapers || {})[String(st.grade)] || window.AIIA_CONTENT.writtenPapers["5"];
  if (activePaperObj) {
    root.innerHTML = `
      <div class="fs-stage">
        ${studentBar("🖨️ Printable Written Paper", `<button class="btn-submit-exam" onclick="window.print()">🖨️ Print / Save PDF</button>`)}
        <div class="setup-body">
          <div class="paper-sheet">
            <div class="paper-hdr">
              <div><strong>AIIA FORCE — Grade ${st.grade} Written Practice Paper</strong></div>
              <div>Student: ${st.name} • Date: _______________</div>
            </div>
            <h2>${escapeHtml(activePaperObj.title)}</h2>
            <p class="paper-meta">${escapeHtml(activePaperObj.meta)}</p>
            ${activePaperObj.sections.map(sec => `
              <div class="paper-sec">
                <h3>${escapeHtml(sec.h)}</h3>
                ${sec.q.map(line => `<p>${escapeHtml(line)}</p><div class="answer-lines"></div>`).join("")}
              </div>
            `).join("")}
          </div>
          <button class="opt-btn no-print" style="margin-top:12px" onclick="activePaperObj=null;renderApp()">⬅ Back to Paper List</button>
        </div>
      </div>
    `;
    return;
  }

  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("🖨️ Grade " + st.grade + " Written Papers")}
      <div class="setup-body">
        <div class="setup-card">
          <h3>Non-MCQ Structured Papers (Print or Save as PDF)</h3>
          <div class="compact-stack">
            ${cfg.papers.map((p,i) => `
              <button class="compact-exam-card" onclick="openWrittenPaper(${st.grade},${i})">
                <strong>📄 ${escapeHtml(p.title)}</strong>
                <span>${escapeHtml(p.meta)}</span>
              </button>
            `).join("")}
          </div>
          <h3 style="margin-top:18px">Google Drive Past Papers Folder</h3>
          <a class="btn-launch full-w" style="display:block;text-align:center;text-decoration:none" href="${cfg.driveUrl}" target="_blank" rel="noopener">📂 ${escapeHtml(cfg.driveLabel)}</a>
        </div>
      </div>
    </div>
  `;
}
window.openWrittenPaper = function(g, idx){
  activePaperObj = window.AIIA_CONTENT.writtenPapers[String(g)].papers[idx];
  renderApp();
};

// =========================================================================
// 16. WEAK-SPOT CLINIC, QUICK TOPIC PRACTICE, STORIES & 6 SINGLE-FOCUS GAMES
// =========================================================================
let clinicQ = null, clinicOpts = [], clinicAnswered = false, clinicFixed = 0, clinicTitle = "🩺 Weak-Spot Clinic", clinicTopicForce = null;

function startQuickTopicPractice(topic, title){
  clinicTopicForce = topic; clinicTitle = title;
  if (currentDoor && currentDoor !== "quick_practice") doorHistory.push(currentDoor);
  currentDoor = "quick_practice";
  pushScreen("door_stage");
}

function renderWeakClinic(root){
  const st = state.students[activeUserIdx] || state.students[0];
  let pool = [];
  if (clinicTopicForce) {
    const aliasMap = {
      "G7 Mathematics": ["G7 Mathematics", "Maths Challenge"],
      "G7 Science": ["G7 Science", "G7 NIE Science & Geo", "Science & World"],
      "G5 Mathematics": ["G5 Mathematics", "Maths Challenge"],
      "G7 History & Geo": ["G7 History & Geo", "G7 NIE Science & Geo"],
      "English Grammar": ["English Grammar", "English Vocab", "English Idioms & Traps"],
      "Islamic & Values": ["Islamic & Values"]
    };
    const allowed = aliasMap[clinicTopicForce] || [clinicTopicForce];
    pool = getAllQuestions().filter(q => allowed.includes(q[2]) && (q[1] === st.grade || q[1] === 0));
    if (pool.length === 0) pool = getAllQuestions().filter(q => q[2] === clinicTopicForce);
  } else {
    if (st.mistakes.length > 0) {
      const idSet = new Set(st.mistakes);
      pool = getAllQuestions().filter(q => idSet.has(q[0]));
    }
    if (pool.length === 0) pool = pickZeroRepeatQuestions(10, "ALL", st.grade, activeUserIdx);
  }
  clinicQ = pool[Math.floor(Math.random() * pool.length)];
  clinicOpts = clinicQ[4].map((t,i) => ({ txt:t, isCorrect:i===0 }));
  shuffleArr(clinicOpts);
  clinicAnswered = false;
  drawClinic(root, st);
}

function drawClinic(root, st){
  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar(clinicTitle, `<span class="pill-warn">${st.mistakes.length} in Clinic</span><button class="opt-btn" style="padding:6px 10px;font-size:.78rem" onclick="openDoor('mistake_sheet')">🖨️ Print Review</button>`)}
      <div class="setup-body">
        <div class="setup-card">
          <span class="pill-info">${escapeHtml(clinicQ[2])} • Grade ${st.grade}</span>
          <h3 class="exam-stem">${makeTappableText(clinicQ[3])}</h3>
          <div class="grid-2x2">
            ${clinicOpts.map((o,i) => `<button class="big-ans-btn ${clinicAnswered ? (o.isCorrect?'opt-ok':'opt-dim') : ''}" ${clinicAnswered?'disabled':''} onclick="answerClinic(${i})">${escapeHtml(o.txt)}</button>`).join("")}
          </div>
          <div id="clinicFb" style="margin-top:14px"></div>
          ${clinicAnswered ? `<button class="btn-launch full-w" onclick="renderWeakClinic(document.getElementById('appRoot'))">Next Question →</button>` : ""}
        </div>
      </div>
    </div>
  `;
}

window.answerClinic = function(i){
  if (clinicAnswered) return;
  clinicAnswered = true;
  const st = state.students[activeUserIdx] || state.students[0];
  const ok = clinicOpts[i].isCorrect;
  recordStudentAnswer(activeUserIdx, clinicQ, ok, 4000);
  if (ok) { playSfx("ok"); clinicFixed++; if (clinicFixed >= 3 && !st.badges.includes("clinic_fix")) { st.badges.push("clinic_fix"); saveState(); } }
  else playSfx("no");
  drawClinic(document.getElementById("appRoot"), st);
  const fb = document.getElementById("clinicFb");
  if (fb) fb.innerHTML = (ok ? "<div class='fb-ok'>✅ Mastered!</div>" : "<div class='fb-no'>❌ Correct: " + escapeHtml(clinicQ[4][0]) + "</div>") +
    (clinicQ[5] ? "<div class='muted' style='margin-top:6px'>💡 " + makeTappableText(clinicQ[5]) + "</div>" : "");
};

// --- TAP-TO-LEARN STORIES (20 GRADED BILINGUAL TEXTS + STICKY WORD DRAWER) ---
let activeStoryIdx = 0, storyRate = 0.88;

let showStorySi = true;
function renderStoriesDoor(root){
  const st = state.students[activeUserIdx] || null;
  const allStories = Array.isArray(window.AIIA_CONTENT && window.AIIA_CONTENT.stories) ? window.AIIA_CONTENT.stories : [];
  const stories = allStories.filter(item => {
    if (!item || typeof item !== "object" || !item.title) return false;
    if (st && item.grade && Number(item.grade) !== Number(st.grade)) return false;
    return true;
  });
  if (!stories.length) {
    root.innerHTML = `<div class="fs-stage">${studentBar("📖 Tap-to-Learn Stories")}<div class="setup-body"><div class="setup-card"><p>No Grade ${st ? st.grade : ""} stories loaded.</p></div></div></div>`;
    return;
  }
  if (activeStoryIdx >= stories.length) activeStoryIdx = 0;
  const s = stories[activeStoryIdx];
  const hasSi = Array.isArray(s.si_paragraphs) && s.si_paragraphs.length > 0;
  const showSi = state.settings.bilingualSinhala && showStorySi && hasSi;
  const quizzes = Array.isArray(s.quizzes) ? s.quizzes : (s.quiz ? (Array.isArray(s.quiz) ? s.quiz : [s.quiz]) : []);
  const gradeBadge = s.grade ? ("Grade " + s.grade) : "All Grades";
  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("📖 Tap-to-Learn Stories", `${hasSi && state.settings.bilingualSinhala ? `<button class="opt-btn ${showStorySi?'active':''}" onclick="showStorySi=!showStorySi;renderApp()">සිං ${showStorySi?'ON':'OFF'}</button>` : ""}<button class="opt-btn" onclick="storyRate=storyRate<0.85?0.95:0.75;renderApp()">⏱ ${storyRate}x</button>`)}
      <div class="setup-body">
        <div class="story-tabs-scroll">
          ${stories.map((it,i) => `<button class="opt-btn ${i===activeStoryIdx?'active':''}" onclick="activeStoryIdx=${i};renderApp()">${it.grade?('G'+it.grade+' • '):''}${escapeHtml(it.title)}</button>`).join("")}
        </div>
        <div class="story-card">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <span class="pill-info">${escapeHtml(gradeBadge)}</span>
            <span class="pill-info">${escapeHtml(s.value || "Islamic Values")} • ${escapeHtml(s.level || "Graded")}</span>
          </div>
          <h2 style="margin:10px 0">${escapeHtml(s.title)}</h2>
          <button class="opt-btn active" onclick="speakText('${escapeJs(s.title + ". " + (s.paragraphs||[]).join(" "))}',storyRate,1)">🔊 Read Whole Story</button>
          <div class="story-text">
            ${(s.paragraphs||[]).map((p,pi) => `
              <div style="margin-bottom:12px">
                <p class="story-p">${makeTappableText(p)} <button class="btn-mini-spk" onclick="speakText('${escapeJs(p)}',storyRate,1)">🔊</button></p>
                ${showSi && s.si_paragraphs[pi] ? `<p class="si-badge" style="display:block;margin-top:4px;font-size:.9rem;line-height:1.5">${escapeHtml(s.si_paragraphs[pi])}</p>` : ""}
              </div>
            `).join("")}
          </div>
          ${quizzes.length ? `
            <div class="story-check">
              <h4>Quick Comprehension Check (${quizzes.length} ${quizzes.length===1?'Question':'Questions'})</h4>
              ${quizzes.map((qz, qi) => {
                const opts = qz.opts || qz.o || [];
                const ansIdx = typeof qz.ans === "number" ? qz.ans : (typeof qz.a === "number" ? qz.a : 0);
                return `
                  <div style="margin-bottom:14px;padding-bottom:12px;border-bottom:1px solid rgba(255,255,255,.1)">
                    <p style="font-weight:700;margin:0 0 8px">${qi+1}. ${makeTappableText(qz.q || "")}</p>
                    <div class="grid-2x2">${opts.map((o,oi) => `<button class="opt-btn" onclick="checkStoryQ(${qi},${oi},${ansIdx})">${escapeHtml(o)}</button>`).join("")}</div>
                    <div id="storyQuizFb_${qi}" style="margin-top:8px"></div>
                  </div>
                `;
              }).join("")}
            </div>
          ` : ""}
        </div>
      </div>
    </div>
  `;
}
window.checkStoryQ = function(qi, oi, ans){
  const fb = document.getElementById("storyQuizFb_" + qi);
  if (oi === ans) {
    playSfx("ok");
    const st = state.students[activeUserIdx]; if (st) { st.xp += 15; if (!st.badges.includes("story_1")) st.badges.push("story_1"); saveState(); }
    if (fb) fb.innerHTML = state.settings.hideXpForKids !== false ? "<div class='fb-ok'>✅ Excellent comprehension!</div>" : "<div class='fb-ok'>✅ Excellent comprehension! +15 XP</div>";
  } else { playSfx("no"); if (fb) fb.innerHTML = "<div class='fb-no'>Read that paragraph again and try once more!</div>"; }
};

// --- 6 SEPARATE SINGLE-FOCUS FULL-SCREEN BILINGUAL GAME DOORS (MOB-05 FIXED) ---
let gIdx = 0, fcFlipped = false, sentBuiltIdx = [], mmState = null;

function detShuffle(arr, seed){
  const out = arr.map((v, i) => ({ v, origIdx: i }));
  let s = (seed * 9301 + 49297) % 233280;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = s % (i + 1);
    const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
  }
  return out;
}

function renderSingleGame(root, kind){
  const fcs = window.AIIA_CONTENT.flashcards || [];
  const sents = window.AIIA_CONTENT.sentences || [];
  const syns = window.AIIA_CONTENT.synAnt || [];
  const grams = window.AIIA_CONTENT.grammarFix || [];
  const showSi = state.settings.bilingualSinhala;
  let title = "", body = "";

  if (kind === "flashcards") {
    title = "🃏 Bilingual Flashcards";
    const c = fcs[gIdx % fcs.length] || {};
    const wordTxt = c.front || c.word || "Word";
    const enDef = c.back || c.en || "";
    const siDef = c.si || "";
    const cat = c.cat || "Vocabulary";
    body = `
      <div class="setup-card" style="text-align:center">
        <div class="pill-info">Card ${(gIdx%fcs.length)+1} / ${fcs.length} • ${escapeHtml(cat)}</div>
        <div class="flashcard" onclick="fcFlipped=!fcFlipped;renderApp()">
          <h2>${escapeHtml(wordTxt)}</h2>
          ${fcFlipped ? `<p style="color:#38BDF8;font-size:1.08rem;line-height:1.5">${escapeHtml(enDef)}</p>${showSi && siDef ? `<span class="si-badge" style="font-size:1.1rem">${escapeHtml(siDef)}</span>` : ""}` : `<p class="muted">Tap card to reveal English${showSi?' + Sinhala':''} meaning!</p>`}
        </div>
        <div class="grid-2x2">
          <button class="opt-btn" onclick="speakText('${escapeJs(wordTxt)}',0.86,1)">🔊 Listen</button>
          <button class="btn-launch" style="margin:0" onclick="gIdx++;fcFlipped=false;renderApp()">Next Card →</button>
        </div>
      </div>
    `;
  } else if (kind === "spelling") {
    title = "🐝 Bilingual Spelling Bee";
    const c = fcs[gIdx % fcs.length] || {};
    const wordTxt = c.front || c.word || "";
    const enDef = c.back || c.en || "";
    const siDef = c.si || "";
    body = `
      <div class="setup-card" style="text-align:center">
        <div class="pill-info">Word ${(gIdx%fcs.length)+1} / ${fcs.length} • ${wordTxt.length} letters</div>
        <p style="font-size:1.05rem;line-height:1.5;margin:12px 0">${escapeHtml(enDef)}</p>
        ${showSi && siDef ? `<div style="margin-bottom:10px"><span class="si-badge">${escapeHtml(siDef)}</span></div>` : ""}
        <button class="opt-btn active" style="margin-bottom:12px" onclick="speakText('${escapeJs(wordTxt)}',0.82,1)">🔊 Hear Word</button>
        <input id="spellInp" class="text-input full-w" placeholder="Type exact English spelling..." autocomplete="off">
        <div class="grid-2x2" style="margin-top:12px">
          <button class="btn-launch" style="margin:0" onclick="checkSpelling('${escapeJs(wordTxt)}')">✅ Check</button>
          <button class="opt-btn" onclick="gIdx++;renderApp()">Skip →</button>
        </div>
        <div id="spellFb" style="margin-top:10px"></div>
      </div>
    `;
  } else if (kind === "sentences") {
    title = "🧩 Sentence Builder";
    const sc = sents[gIdx % sents.length] || { words: [] };
    const words = sc.words || (sc.answer ? sc.answer.split(" ") : []);
    const target = sc.answer || words.join(" ");
    const shuffled = detShuffle(words, gIdx + 17);
    const builtWords = sentBuiltIdx.map(idx => words[idx]);
    const rem = shuffled.filter(item => !sentBuiltIdx.includes(item.origIdx));
    body = `
      <div class="setup-card">
        <div class="pill-info" style="margin-bottom:8px">Sentence ${(gIdx%sents.length)+1} / ${sents.length}</div>
        ${showSi && sc.si ? `<div style="margin-bottom:8px"><span class="si-badge">${escapeHtml(sc.si)}</span></div>` : ""}
        <p class="muted">${escapeHtml(sc.hint || "Tap the scrambled words in the right English order:")}</p>
        <div class="sent-drop">${builtWords.length ? builtWords.map((w,bi)=>`<button class="word-chip active" onclick="sentBuiltIdx.splice(${bi},1);playSfx('tap');renderApp()">${escapeHtml(w)}</button>`).join(" ") : "<span class='muted'>Tap words below...</span>"}</div>
        <div class="opt-row" style="margin-top:12px">${rem.map(item=>`<button class="word-chip" onclick="sentBuiltIdx.push(${item.origIdx});playSfx('tap');renderApp()">${escapeHtml(item.v)}</button>`).join("")}</div>
        <div class="seg-3" style="margin-top:14px">
          <button class="opt-btn" onclick="sentBuiltIdx=[];renderApp()">🔄 Clear</button>
          <button class="btn-launch" style="margin:0;padding:10px" onclick="checkSentence('${escapeJs(target)}')">✅ Check</button>
          <button class="opt-btn" onclick="gIdx++;sentBuiltIdx=[];renderApp()">Next →</button>
        </div>
        <div id="sentFb" style="margin-top:10px"></div>
      </div>
    `;
  } else if (kind === "synant") {
    title = "🔄 Synonyms & Antonyms";
    const it = syns[gIdx % syns.length] || { opts: [] };
    const shuffled = detShuffle(it.opts || [], gIdx + 31);
    const ansStr = typeof it.ans === "number" ? (it.opts[it.ans] || "") : String(it.ans || "");
    const correctPos = Math.max(0, shuffled.findIndex(x => x.v === ansStr));
    body = `
      <div class="setup-card" style="text-align:center">
        <span class="pill-info">${escapeHtml(it.mode || "Vocabulary")} • ${(gIdx%syns.length)+1}/${syns.length}</span>
        <h2 style="margin:14px 0 6px">${makeTappableText(it.q || it.prompt || it.word || "")}</h2>
        ${showSi && it.si ? `<div style="margin-bottom:12px"><span class="si-badge">${escapeHtml(it.si)}</span></div>` : ""}
        <div class="grid-2x2">
          ${shuffled.map((x,i) => `<button class="big-ans-btn" onclick="checkQuickMcq(${i},${correctPos},'${escapeJs(ansStr)}','')">${escapeHtml(x.v)}</button>`).join("")}
        </div>
        <div id="qMcqFb" style="margin-top:12px"></div>
      </div>
    `;
  } else if (kind === "grammar") {
    title = "✍️ Grammar Fix-It";
    const it = grams[gIdx % grams.length] || { opts: [] };
    const promptTxt = it.bad || it.q || it.sentence || "";
    const shuffled = detShuffle(it.opts || [], gIdx + 47);
    const ansStr = typeof it.ans === "number" ? (it.opts[it.ans] || "") : String(it.ans || "");
    const correctPos = Math.max(0, shuffled.findIndex(x => x.v === ansStr));
    body = `
      <div class="setup-card">
        <span class="pill-info">Spot &amp; Fix Grammar • ${(gIdx%grams.length)+1}/${grams.length}</span>
        <h3 class="exam-stem">${makeTappableText(promptTxt)}</h3>
        <div class="grid-2x2">
          ${shuffled.map((x,i) => `<button class="big-ans-btn" onclick="checkQuickMcq(${i},${correctPos},'${escapeJs(ansStr)}','${escapeJs(it.tip||"")}')">${escapeHtml(x.v)}</button>`).join("")}
        </div>
        <div id="qMcqFb" style="margin-top:12px"></div>
      </div>
    `;
  } else {
    title = "🔢 Mental Maths Sprint";
    if (!mmState) mmState = genMentalMath();
    body = `
      <div class="setup-card" style="text-align:center">
        <span class="pill-info">Fast Calculation</span>
        <h2 style="font-size:2.4rem;margin:18px 0">${mmState.expr} = ?</h2>
        <div class="grid-2x2">
          ${mmState.opts.map(v => `<button class="big-ans-btn" style="font-size:1.5rem" onclick="checkMentalMath(${v})">${v}</button>`).join("")}
        </div>
        <div id="qMcqFb" style="margin-top:12px"></div>
      </div>
    `;
  }

  root.innerHTML = `<div class="fs-stage">${studentBar(title)}<div class="setup-body center-v">${body}</div></div>`;
}

function genMentalMath(){
  const st = state.students[activeUserIdx] || state.students[0];
  const a = 6 + Math.floor(Math.random() * (st.grade === 7 ? 24 : 14));
  const b = 4 + Math.floor(Math.random() * (st.grade === 7 ? 15 : 10));
  const op = Math.random() > 0.45 ? "×" : "+";
  const ans = op === "×" ? a * b : a + b;
  const set = new Set([ans]);
  while (set.size < 4) set.add(Math.max(1, ans + (Math.floor(Math.random()*11) - 5)));
  const opts = Array.from(set); shuffleArr(opts);
  return { expr: a + " " + op + " " + b, ans, opts };
}

window.checkMentalMath = function(v){
  const fb = document.getElementById("qMcqFb");
  if (v === mmState.ans) {
    playSfx("ok"); if (activeUserIdx>=0&&activeUserIdx<4){ state.students[activeUserIdx].xp+=8; saveState(); }
    if (fb) fb.innerHTML = "<div class='fb-ok'>✅ Correct! +8 XP</div>";
    safeTimeout(()=>{ mmState = genMentalMath(); renderApp(); }, 700);
  } else { playSfx("no"); if (fb) fb.innerHTML = "<div class='fb-no'>Answer: " + mmState.ans + "</div>"; }
};
window.checkQuickMcq = function(i, ans, ansTxt, tip){
  const fb = document.getElementById("qMcqFb");
  const tipHtml = tip ? ("<div class='muted' style='margin-top:6px'>💡 " + escapeHtml(tip) + "</div>") : "";
  if (i === ans) {
    playSfx("ok"); if (activeUserIdx>=0&&activeUserIdx<4){ state.students[activeUserIdx].xp+=10; saveState(); }
    if (fb) fb.innerHTML = "<div class='fb-ok'>✅ Spot on! +10 XP</div>" + tipHtml;
    safeTimeout(()=>{ gIdx++; renderApp(); }, 1050);
  } else { playSfx("no"); if (fb) fb.innerHTML = "<div class='fb-no'>Correct: " + escapeHtml(ansTxt) + "</div>" + tipHtml; }
};
window.checkSpelling = function(ans){
  const val = (document.getElementById("spellInp")?.value || "").trim().toLowerCase();
  const fb = document.getElementById("spellFb");
  if (val === ans.toLowerCase()) { playSfx("ok"); if (activeUserIdx>=0&&activeUserIdx<4){ state.students[activeUserIdx].xp+=10; saveState(); } if (fb) fb.innerHTML="<div class='fb-ok'>✅ Perfect! +10 XP</div>"; safeTimeout(()=>{gIdx++;renderApp();},900); }
  else { playSfx("no"); if (fb) fb.innerHTML="<div class='fb-no'>Correct: <strong>"+escapeHtml(ans)+"</strong></div>"; }
};
window.checkSentence = function(ans){
  const sents = window.AIIA_CONTENT.sentences || [];
  const sc = sents[gIdx % sents.length] || { words: [] };
  const words = sc.words || (sc.answer ? sc.answer.split(" ") : []);
  const built = sentBuiltIdx.map(idx => words[idx]).join(" ");
  const fb = document.getElementById("sentFb");
  if (built.toLowerCase() === ans.toLowerCase()) { playSfx("ok"); speakText(ans,0.9,1); if (activeUserIdx>=0&&activeUserIdx<4){ state.students[activeUserIdx].xp+=15; saveState(); } if (fb) fb.innerHTML="<div class='fb-ok'>✅ Brilliant! +15 XP</div>"; }
  else { playSfx("no"); if (fb) fb.innerHTML="<div class='fb-no'>Target: "+escapeHtml(ans)+"</div>"; }
};

function renderTrophiesDoor(root){
  const st = state.students[activeUserIdx] || state.students[0];
  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("🏆 Trophies & Word Bank", state.settings.hideXpForKids !== false ? `<span class="pill-info">🏅 ${st.badges.length} Badges</span>` : `<span class="pill-info">⭐ ${st.xp} XP</span>`)}
      <div class="setup-body">
        <div class="setup-card">
          <h3>Achievement Badges (${st.badges.length}/${BADGES_DEF.length})</h3>
          <div class="badges-grid">${BADGES_DEF.map(b=>`<div class="badge-card ${st.badges.includes(b.id)?'unlocked':''}"><div class="b-ic">${b.icon}</div><strong>${b.name}</strong><p>${b.desc}</p></div>`).join("")}</div>
          <h3 style="margin-top:20px">Saved Bilingual Word Bank (${st.savedWords.length})</h3>
          <div class="review-list">${st.savedWords.map(w=>`<div class="rev-item" style="display:flex;justify-content:space-between;align-items:center"><div><strong>${escapeHtml(w.w)}</strong> ${w.si?`<span class="si-badge">${escapeHtml(w.si)}</span>`:""} — ${escapeHtml(w.en)}</div><button class="btn-mini-spk" onclick="speakText('${escapeJs(w.w)}',0.88,1)">🔊</button></div>`).join("") || "<p class='muted'>Tap words in Stories or Shafi'i Guide to save them!</p>"}</div>
        </div>
      </div>
    </div>
  `;
}

// =========================================================================
// 17. TRIPLE I FORCE v8.6 MODULES (100% ENGLISH ONLY, CALM PASTEL, REAL PHOTOS)
// =========================================================================

// --- A. SPOKEN ENGLISH CLASSROOM BOOKLETS (ACTION VERBS + REAL PHOTOS) ---
let bookletPageIdx = 0;
function renderSpokenBooklet(root, bid){
  const b = (window.AIIA_CONTENT.booklets || []).find(x => x.id === bid) || window.AIIA_CONTENT.booklets[0];
  const pg = b.pages[bookletPageIdx % b.pages.length];
  root.innerHTML = `
    <div class="fs-stage triple-home">
      ${tripleBar("📖 " + b.title, `<span class="star-pill">${(bookletPageIdx%b.pages.length)+1}/${b.pages.length}</span>`)}
      <div class="kids-card-stage">
        <button class="kids-big-btn" onclick="bookletPageIdx=(bookletPageIdx-1+${b.pages.length})%${b.pages.length};renderApp()">⬅</button>
        <div class="real-photo-card" onclick="speakBookletPage('${escapeJs(pg.verb)}','${escapeJs(pg.sentence)}')">
          <span class="verb-pill">✨ Action: ${escapeHtml(pg.verb)}</span>
          <img src="${getPhotoSrc(pg.photo)}" alt="${escapeHtml(pg.verb)}">
          <p class="booklet-sent">${escapeHtml(pg.sentence)}</p>
          <div class="tap-hint">🔊 Tap Photo or Sentence to Listen &amp; Repeat!</div>
        </div>
        <button class="kids-big-btn" onclick="bookletPageIdx=(bookletPageIdx+1)%${b.pages.length};renderApp()">➡</button>
      </div>
    </div>
  `;
  speakText(pg.sentence, 0.85, 1.12);
}
window.speakBookletPage = function(verb, sent){
  playSfx("pop");
  speakText(verb + "! " + sent, 0.85, 1.12);
};

// --- B. 6 REAL-PHOTO PANORAMA WORLDS (BUG-03 LANDSCAPE FIT + MOB-01 ZOOM/PAN) ---
let worldMode = "explore", worldZoom = false, worldTapCounts = {}, worldTarget = null, worldActive = null;

function renderTripleWorld(root, which){
  const map = {
    jungle: { title:"Wild Jungle", img:"jungle_scene", items: window.AIIA_CONTENT.jungleHotspots },
    farm: { title:"Farm & Vehicles", img:"farm_scene", items: window.AIIA_CONTENT.farmHotspots },
    ocean: { title:"Ocean & Beach", img:"ocean_scene", items: window.AIIA_CONTENT.oceanHotspots },
    home: { title:"Home & Fruits", img:"home_scene", items: window.AIIA_CONTENT.homeHotspots },
    garden: { title:"Garden & Sky", img:"garden_scene", items: window.AIIA_CONTENT.gardenHotspots },
    city: { title:"City Helpers", img:"city_scene", items: window.AIIA_CONTENT.cityHotspots }
  };
  const w = map[which] || map.jungle;
  if (worldMode === "quest" && (!worldTarget || !w.items.some(x => x.id === worldTarget.id))) {
    worldTarget = w.items[Math.floor(Math.random() * w.items.length)];
    setTimeout(() => speakText("Can you find the " + worldTarget.name + "?", 0.88, 1.15), 250);
  }
  root.innerHTML = `
    <div class="fs-stage triple-home">
      ${tripleBar(w.title, `
        <button class="kids-chip ${worldMode==='explore'?'active':''}" onclick="worldMode='explore';worldTarget=null;renderApp()">🔍</button>
        <button class="kids-chip ${worldMode==='quest'?'active':''}" onclick="worldMode='quest';worldTarget=null;renderApp()">🎯 Find</button>
        <button class="kids-chip ${worldZoom?'active':''}" onclick="worldZoom=!worldZoom;renderApp()">${worldZoom?'Fit':'Zoom'}</button>
        <span class="star-pill">⭐ ${state.tripleStars}</span>
      `)}
      ${worldMode === "quest" && worldTarget ? `<div class="quest-pill" onclick="speakText('Find the ${escapeJs(worldTarget.name)}!',0.88,1.15)">🔊 Find the <strong>${worldTarget.name}</strong>!</div>` : ""}
      <div class="panorama-wrap ${worldZoom?'zoom-pan':''}">
        <div class="panorama-box ${worldZoom?'zoomed':''}">
          <img class="panorama-img" src="${getPhotoSrc(w.img)}" alt="${w.title}">
          ${w.items.map(it => `
            <button class="hotspot-pin ${worldActive && worldActive.id===it.id ? 'active':''}" style="left:${it.x}%;top:${it.y}%" onclick="tapWorldItem('${which}','${it.id}')" aria-label="${it.name}">
              <span class="pin-pulse"></span><span class="pin-dot"></span>
            </button>
          `).join("")}
        </div>
      </div>
      ${worldActive ? `
        <div class="scene-info-card">
          <img src="${getPhotoSrc(worldActive.id)}" alt="${worldActive.name}">
          <div style="flex:1"><h3>${worldActive.name}</h3><p>${worldActive.sentence}</p></div>
          <button class="kids-chip active" onclick="playRealAnimalSound('${worldActive.id}')">🔊</button>
        </div>
      ` : ""}
    </div>
  `;
}

window.tapWorldItem = function(which, id){
  const allMaps = { jungle:window.AIIA_CONTENT.jungleHotspots, farm:window.AIIA_CONTENT.farmHotspots, ocean:window.AIIA_CONTENT.oceanHotspots, home:window.AIIA_CONTENT.homeHotspots, garden:window.AIIA_CONTENT.gardenHotspots, city:window.AIIA_CONTENT.cityHotspots };
  const items = allMaps[which] || [];
  const it = items.find(x => x.id === id);
  if (!it) return;
  worldActive = it;
  if (worldMode === "quest" && worldTarget) {
    if (it.id === worldTarget.id) {
      state.tripleStars++; saveState(); playSfx("win"); launchConfetti(true); playRealAnimalSound(it.id);
      setTimeout(() => {
        speakText("Wonderful! You found the " + it.name + "!", 0.92, 1.18);
        const others = items.filter(x => x.id !== it.id);
        worldTarget = others[Math.floor(Math.random() * others.length)];
        setTimeout(() => { renderApp(); speakText("Now find the " + worldTarget.name + "!", 0.88, 1.15); }, 1500);
      }, 650);
    } else { playSfx("tap"); speakText("That is the " + it.name + "! Find the " + worldTarget.name + "!", 0.9, 1.1); }
    renderApp(); return;
  }
  const c = (worldTapCounts[id] || 0) + 1; worldTapCounts[id] = c;
  if (c === 1) { playSfx("pop"); speakText(it.name, 0.86, 1.15); }
  else if (c === 2) playRealAnimalSound(it.id);
  else if (c % 2 === 1) speakText(it.sentence, 0.86, 1.12);
  else playRealAnimalSound(it.id);
  renderApp();
};

// --- C. ABC & 123 FINGER TRACING STUDIO ---
const TRACE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890".split("");
const PHONICS = { A:"A is for Apple!", B:"B is for Butterfly!", C:"C is for Cat!", D:"D is for Dolphin!", E:"E is for Elephant!", F:"F is for Frog!", G:"G is for Garden!", H:"H is for Horse!", I:"I is for Island!", J:"J is for Jungle!", K:"K is for Kite!", L:"L is for Lion!", M:"M is for Mango!", N:"N is for Nest!", O:"O is for Owl!", P:"P is for Peacock!", Q:"Q is for Queen!", R:"R is for Rainbow!", S:"S is for Sun!", T:"T is for Tiger!", U:"U is for Umbrella!", V:"V is for Van!", W:"W is for Whale!", X:"X is for Xylophone!", Y:"Y is for Yellow!", Z:"Z is for Zoo!", "1":"One!", "2":"Two!", "3":"Three!", "4":"Four!", "5":"Five!", "6":"Six!", "7":"Seven!", "8":"Eight!", "9":"Nine!", "0":"Zero!" };
let traceIdx = 0, traceColor = "#EC4899";

function renderTripleTracing(root){
  const ch = TRACE_CHARS[traceIdx], ph = PHONICS[ch] || ch;
  const cols = ["#EC4899","#FB7185","#A78BFA","#38BDF8","#34D399","#F59E0B"];
  root.innerHTML = `
    <div class="fs-stage triple-home">
      ${tripleBar("✏️ ABC & 123 Tracing", `<span class="star-pill">⭐ ${state.tripleStars}</span>`)}
      <div class="trace-wrap">
        <div class="trace-top">
          <button class="kids-big-btn" onclick="traceIdx=(traceIdx-1+${TRACE_CHARS.length})%${TRACE_CHARS.length};renderApp()">⬅</button>
          <div class="trace-phonics" onclick="speakText('${escapeJs(ph)}',0.86,1.15)">🔊 ${ph}</div>
          <button class="kids-big-btn" onclick="traceIdx=(traceIdx+1)%${TRACE_CHARS.length};renderApp()">➡</button>
        </div>
        <div class="trace-canvas-box"><canvas id="traceCanvas" width="520" height="330"></canvas></div>
        <div class="trace-tools">
          ${cols.map(c=>`<button class="crayon-btn ${traceColor===c?'active':''}" style="background:${c}" onclick="setTraceColor('${c}',this)"></button>`).join("")}
          <button class="kids-chip" onclick="initTraceCanvas()">🧽 Clear</button>
          <button class="kids-chip active" onclick="finishTrace()">⭐ Done!</button>
        </div>
      </div>
    </div>
  `;
  initTraceCanvas();
  speakText(ph, 0.86, 1.15);
}
window.finishTrace = function(){ state.tripleStars++; saveState(); playSfx("win"); launchConfetti(true); safeTimeout(()=>{ traceIdx=(traceIdx+1)%TRACE_CHARS.length; renderApp(); }, 1000); };
window.initTraceCanvas = function(){
  const cv = document.getElementById("traceCanvas"); if (!cv) return;
  const ctx = cv.getContext("2d"), ch = TRACE_CHARS[traceIdx];
  ctx.clearRect(0,0,cv.width,cv.height);
  ctx.font = "900 240px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#FCE7F3"; ctx.fillText(ch, cv.width/2, cv.height/2 + 8);
  ctx.strokeStyle = "#F472B6"; ctx.lineWidth = 4; ctx.setLineDash([10,10]); ctx.strokeText(ch, cv.width/2, cv.height/2 + 8); ctx.setLineDash([]);
  let draw = false;
  const pt = e => { const r = cv.getBoundingClientRect(), t = e.touches ? e.touches[0] : e; return { x:(t.clientX-r.left)*(cv.width/r.width), y:(t.clientY-r.top)*(cv.height/r.height) }; };
  const s = e => { e.preventDefault(); draw = true; const p = pt(e); ctx.beginPath(); ctx.moveTo(p.x,p.y); };
  const m = e => { if (!draw) return; e.preventDefault(); const p = pt(e); ctx.lineTo(p.x,p.y); ctx.strokeStyle = traceColor; ctx.lineWidth = 22; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke(); };
  const u = () => { draw = false; };
  clearTraceListeners();
  activeTraceMouseUp = u;
  window.addEventListener("mouseup", u);
  cv.onmousedown = s; cv.onmousemove = m; cv.ontouchstart = s; cv.ontouchmove = m; cv.ontouchend = u;
};

// --- D. REAL PHOTO WORD CARDS, 4-PIECE PUZZLES (MOB-02), BALLOONS, PHONE & SOUND QUIZ ---
let tCardIdx = 0, tCardTaps = 0;
function getAllTripleItems(){
  return [].concat(window.AIIA_CONTENT.jungleHotspots, window.AIIA_CONTENT.farmHotspots, window.AIIA_CONTENT.oceanHotspots, window.AIIA_CONTENT.homeHotspots, window.AIIA_CONTENT.gardenHotspots, window.AIIA_CONTENT.cityHotspots);
}
function renderTripleCards(root){
  const all = getAllTripleItems(), c = all[tCardIdx % all.length];
  root.innerHTML = `
    <div class="fs-stage triple-home">
      ${tripleBar("📷 Real Photo Cards", `<span class="star-pill">${(tCardIdx%all.length)+1}/${all.length}</span>`)}
      <div class="kids-card-stage">
        <button class="kids-big-btn" onclick="tCardIdx=(tCardIdx-1+${all.length})%${all.length};tCardTaps=0;renderApp()">⬅</button>
        <div class="real-photo-card" onclick="tapPhotoCard('${c.id}','${escapeJs(c.name)}','${escapeJs(c.sentence)}')">
          <img src="${getPhotoSrc(c.id)}" alt="${c.name}">
          <h2>${c.name}</h2>
          <p>${c.sentence}</p>
          <div class="tap-hint">👆 Tap: 1x Name • 2x Real Sound • 3x Sentence</div>
        </div>
        <button class="kids-big-btn" onclick="tCardIdx=(tCardIdx+1)%${all.length};tCardTaps=0;renderApp()">➡</button>
      </div>
    </div>
  `;
}
window.tapPhotoCard = function(id, name, sent){
  tCardTaps++;
  if (tCardTaps === 1) { playSfx("pop"); speakText(name,0.85,1.15); }
  else if (tCardTaps === 2) playRealAnimalSound(id);
  else if (tCardTaps % 2 === 1) speakText(sent,0.86,1.12);
  else playRealAnimalSound(id);
};

// MOB-02 FIXED: 4-Piece Real-Photo Puzzles with Peek Thumbnail & Move Counter
let puzPhoto = "elephant", puzOrder = [1,0,3,2], puzSel = -1, puzMoves = 0, puzPeek = false;
function renderTriplePuzzle(root){
  const choices = ["elephant","lion","peacock","dolphin","butterfly","firetruck"];
  const solved = puzOrder.every((v,i) => v === i);
  root.innerHTML = `
    <div class="fs-stage triple-home">
      ${tripleBar("🧩 4-Piece Photo Puzzle", `<span class="star-pill">Moves: ${puzMoves}</span>`)}
      <div class="puzzle-wrap">
        <div class="seg-3" style="max-width:440px;width:100%">
          ${choices.map(k => `<button class="kids-chip ${puzPhoto===k?'active':''}" onclick="startNewPuzzle('${k}')">${k[0].toUpperCase()+k.slice(1)}</button>`).join("")}
        </div>
        <div class="puzzle-board">
          ${puzOrder.map((tile, pos) => {
            const x = (tile % 2) * 100, y = Math.floor(tile / 2) * 100;
            return `<button class="puz-tile ${puzSel===pos?'sel':''}" style="background-image:url('${getPhotoSrc(puzPhoto)}');background-position:${x}% ${y}%" onclick="tapPuzTile(${pos})"></button>`;
          }).join("")}
        </div>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center">
          <button class="kids-chip" onclick="puzPeek=!puzPeek;renderApp()">👀 ${puzPeek?'Hide':'Peek'} Photo</button>
          <button class="kids-chip active" onclick="nextPuzzlePhoto()">Next Photo Puzzle →</button>
        </div>
        ${puzPeek ? `<img src="${getPhotoSrc(puzPhoto)}" style="width:140px;border-radius:14px;border:3px solid #fff">` : ""}
        ${solved ? `<div class="quest-pill" style="background:#10B981">🌟 Amazing! Puzzle Solved!</div>` : ""}
      </div>
    </div>
  `;
}
window.startNewPuzzle = function(k){ puzPhoto = k; puzOrder = [1,3,0,2]; puzSel = -1; puzMoves = 0; puzPeek = false; renderApp(); };
window.nextPuzzlePhoto = function(){ const c = ["elephant","lion","peacock","dolphin","butterfly","firetruck"]; startNewPuzzle(c[(c.indexOf(puzPhoto)+1)%c.length]); };
window.tapPuzTile = function(pos){
  playSfx("tap");
  if (puzSel < 0) { puzSel = pos; renderApp(); return; }
  if (puzSel === pos) { puzSel = -1; renderApp(); return; }
  const tmp = puzOrder[puzSel]; puzOrder[puzSel] = puzOrder[pos]; puzOrder[pos] = tmp;
  puzSel = -1; puzMoves++;
  if (puzOrder.every((v,i)=>v===i)) { state.tripleStars++; saveState(); playSfx("win"); launchConfetti(true); speakText("Great job! You solved the " + puzPhoto + " puzzle!", 0.9, 1.18); }
  renderApp();
};

// Balloon Pop Phonics
let bMode = "ABC", bTarget = "A", bList = [];
function renderTripleBalloons(root){
  const pool = bMode === "ABC" ? "ABCDEFGHIJKLMNOPQRSTUV".split("") : bMode === "123" ? ["1","2","3","4","5","6","7","8","9","10"] : ["Pink","Purple","Blue","Green","Yellow","Orange"];
  const cmap = { Pink:"#EC4899", Purple:"#A855F7", Blue:"#3B82F6", Green:"#10B981", Yellow:"#EAB308", Orange:"#F97316" };
  const pal = ["#FB7185","#A78BFA","#60A5FA","#34D399","#FBBF24","#F472B6"];
  shuffleArr(pool); bList = pool.slice(0,6); bTarget = bList[Math.floor(Math.random()*bList.length)];
  const promptTxt = bMode === "COLORS" ? ("Pop the " + bTarget + " balloon!") : ("Pop " + bTarget + "!");
  speakText(promptTxt, 0.88, 1.16);
  root.innerHTML = `
    <div class="fs-stage triple-home">
      ${tripleBar("🎈 Balloon Pop", `
        <button class="kids-chip ${bMode==='ABC'?'active':''}" onclick="bMode='ABC';renderApp()">ABC</button>
        <button class="kids-chip ${bMode==='123'?'active':''}" onclick="bMode='123';renderApp()">123</button>
        <button class="kids-chip ${bMode==='COLORS'?'active':''}" onclick="bMode='COLORS';renderApp()">Colors</button>
      `)}
      <div class="quest-pill" onclick="speakText('${escapeJs(promptTxt)}',0.88,1.16)">🔊 ${promptTxt}</div>
      <div class="balloon-sky">
        ${bList.map((v,i)=>`<button class="balloon-btn" style="background:${bMode==='COLORS'?(cmap[v]||pal[i]):pal[i%pal.length]};animation-delay:${i*0.16}s" onclick="popBalloon('${escapeJs(v)}',this)">${v}</button>`).join("")}
      </div>
    </div>
  `;
}
window.popBalloon = function(v, btn){
  if (v === bTarget) { playSfx("pop"); playSfx("ok"); btn.style.opacity="0"; state.tripleStars++; saveState(); launchConfetti(true); speakText("Yay! " + v + "!",0.92,1.2); safeTimeout(()=>renderApp(),950); }
  else { playSfx("tap"); speakText("That is " + v + "! Find " + bTarget + "!",0.88,1.12); }
};

// Animal Phone & Rainbow Xylophone
function renderTriplePhoneXylo(root){
  const callers = ["elephant","lion","cow","dog","cat","rooster"];
  const notes = [ {n:"C",f:261.6,c:"#FB7185"}, {n:"D",f:293.7,c:"#FDBA74"}, {n:"E",f:329.6,c:"#FDE047"}, {n:"F",f:349.2,c:"#86EFAC"}, {n:"G",f:392.0,c:"#7DD3FC"}, {n:"A",f:440.0,c:"#C4B5FD"}, {n:"B",f:493.9,c:"#F9A8D4"}, {n:"C2",f:523.3,c:"#FB7185"} ];
  root.innerHTML = `
    <div class="fs-stage triple-home">
      ${tripleBar("📞 Animal Phone & Xylophone", `<span class="star-pill">⭐ ${state.tripleStars}</span>`)}
      <div class="setup-body">
        <div class="phone-grid">
          ${callers.map(k => `<button class="phone-btn" onclick="callAnimal('${k}')"><img src="${getPhotoSrc(k)}" alt="${k}"><span>📞 ${k[0].toUpperCase()+k.slice(1)}</span></button>`).join("")}
        </div>
        <div class="xylo-row">
          ${notes.map(nt => `<button class="xylo-key" style="background:${nt.c}" onclick="playTone(${nt.f},0.4,'triangle',0.24);haptic(14)">${nt.n}</button>`).join("")}
        </div>
      </div>
    </div>
  `;
}
window.callAnimal = function(k){
  playTone(620,0.12,"sine",0.16); setTimeout(()=>playTone(820,0.12,"sine",0.16),130);
  setTimeout(()=>{ playRealAnimalSound(k); speakText("Hello! I am the " + k + "!", 0.9, 1.16); }, 350);
};

// Listen & Match Real Sound Quiz
let sqTarget = null, sqChoices = [];
function renderTripleSoundQuiz(root){
  const soundable = getAllTripleItems().filter(x => REAL_AUDIO_URLS[x.id]);
  shuffleArr(soundable); sqChoices = soundable.slice(0,3); sqTarget = sqChoices[Math.floor(Math.random()*sqChoices.length)];
  root.innerHTML = `
    <div class="fs-stage triple-home">
      ${tripleBar("🔊 Listen & Match Quiz", `<span class="star-pill">⭐ ${state.tripleStars}</span>`)}
      <div class="setup-body" style="text-align:center">
        <button class="btn-listen-big" onclick="playRealAnimalSound('${sqTarget.id}')">🔊 Tap to Hear the Real Animal!</button>
        <div class="sq-photo-grid">
          ${sqChoices.map(c=>`<button class="sq-photo-btn" onclick="pickSoundQuiz('${c.id}')"><img src="${getPhotoSrc(c.id)}" alt="${c.name}"><span>${c.name}</span></button>`).join("")}
        </div>
      </div>
    </div>
  `;
  setTimeout(()=>playRealAnimalSound(sqTarget.id), 350);
}
window.pickSoundQuiz = function(id){
  if (id === sqTarget.id) { state.tripleStars++; saveState(); playSfx("win"); launchConfetti(true); speakText("Yes! That is the " + sqTarget.name + "!",0.92,1.18); safeTimeout(()=>renderApp(),1300); }
  else { playSfx("no"); speakText("Listen again!",0.9,1.1); setTimeout(()=>playRealAnimalSound(sqTarget.id),550); }
};

// =========================================================================
// 18. MASTER ADMIN PANEL (HASHED PIN — WEEKLY SUMMARY EXPORT, CLOUD SYNC, ROLES)
// =========================================================================
function renderAdminDoor(root){
  const s = state.settings;
  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("⚙️ Master Admin v9.0.2", `<button class="opt-btn active" onclick="copyWeeklySummary()">📋 Copy Weekly Summary</button>`)}
      <div class="admin-grid">
        <div class="setup-card">
          <h3>📊 Per-Student Analytics, Missions, PINs &amp; Time Limits</h3>
          <div class="analytics-list">
            ${state.students.map((st,i) => {
              const acc = st.total ? Math.round((st.correct/st.total)*100) : 0;
              return `
                <div class="an-card" style="border-left:5px solid ${st.color}">
                  <div class="an-head"><strong>${st.name} (G${st.grade})</strong><span>⭐ ${st.xp} XP • 🎯 ${acc}% • 🩺 ${st.mistakes.length} clinic • ⏱ ${st.usedMinToday}m</span></div>
                  <div class="muted" style="font-size:0.8rem;margin:3px 0">Weakest: ${escapeHtml(getWeakestTopic(st))} • Seen Qs: ${Object.keys(st.seenIds||{}).length} • 📅 ${Object.keys(st.completedUnits||{}).length} Units • 🧠 ${Object.values(st.vocabBoxes||{}).filter(b=>b===3).length} Vocab • 🏺 ${(st.goodDeeds||[]).length} Deeds</div>
                  <div class="an-row">
                    <input class="text-input" id="mis_${i}" value="${escapeHtml(st.mission||'')}" placeholder="Today's Mission...">
                    <input class="text-input" style="max-width:74px" id="pin_${i}" value="" maxlength="4" placeholder="New PIN">
                    <input class="text-input" style="max-width:86px" id="lim_${i}" type="number" min="0" value="${st.timeLimitMin||0}" title="Daily limit (min, 0=off)">
                    <button class="opt-btn active" onclick="saveStudentAdmin(${i})">Save</button>
                    <button class="opt-btn" onclick="promoteStudentGrade(${i})" title="Promote to next grade (keeps Lifelong Vault)">🎓 Promote</button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>

        <div class="setup-card">
          <h3>🎛️ Master Switches &amp; Device-Role Sticky Boot</h3>
          <div class="an-row" style="margin-bottom:10px">
            <select class="sel-input" id="roleSel" onchange="state.settings.deviceRole=this.value;saveState();showToast('Device Role Saved!','#059669')">
              <option value="shared" ${s.deviceRole==='shared'?'selected':''}>Shared Family Device (3-Door Gate)</option>
              <option value="triple" ${s.deviceRole==='triple'?'selected':''}>Dedicated Triple I Force Tablet</option>
              <option value="g5" ${s.deviceRole==='g5'?'selected':''}>Dedicated Grade 5 Device</option>
              <option value="g7" ${s.deviceRole==='g7'?'selected':''}>Dedicated Grade 7 Device</option>
            </select>
            <input class="text-input" style="max-width:120px" id="tLimInp" type="number" min="0" value="${s.tripleTimeLimitMin||0}" placeholder="Triple I min">
          </div>
          <div class="toggle-list">
            ${[
              ["bilingualSinhala","Bilingual Sinhala Definitions (G5 & G7)"],
              ["readAloud","English Read-Aloud"],
              ["g5Handicap","4P Cross-Grade Fair Handicap for Grade 5 (+5s & 1.25x)"],
              ["hideXpForKids","Zero-XP Kid Interface (Hide raw XP from kids; keep stats in Admin)"],
              ["examSeason","Exam Season Toggle (Adapts Today’s Mission to Exam Revision)"],
              ["doublePoints","Double Internal Mastery Points"],
              ["autoFullscreen","Auto Browser Fullscreen on Door Open (OFF recommended on Android)"]
            ].map(([k,lbl]) => `<label class="toggle-row"><span>${lbl}</span><input type="checkbox" ${s[k]?'checked':''} onchange="state.settings['${k}']=this.checked;saveState();showToast('Saved!','#059669')"></label>`).join("")}
          </div>
          <h3 style="margin-top:14px">☁️ Two-Way Cloud Sync (Code.gs v8) &amp; Admin PIN</h3>
          <div class="an-row">
            <input class="text-input" style="max-width:96px" id="adminPinInp" value="" maxlength="4" placeholder="New Admin PIN">
            <input class="text-input" id="sheetsUrlInp" value="${escapeHtml(s.sheetsUrl||'')}" placeholder="Google Apps Script Web App URL">
            <input class="text-input" style="max-width:150px" id="syncTokenInp" type="password" value="${escapeHtml(s.syncToken||'')}" placeholder="Sync Token (optional)">
            <button class="opt-btn active" onclick="saveMasterSystem()">Save</button>
          </div>
          <div class="opt-row" style="margin-top:10px">
            <button class="opt-btn active" onclick="pushCloudSync(true)">⬆️ Push Sync</button>
            <button class="opt-btn active" onclick="pullCloudSync(true)">⬇️ Pull Cloud</button>
            <button class="opt-btn active" onclick="openDoor('v9_pack_manager')">📦 Offline Pack Manager</button>
            <button class="opt-btn active" onclick="openDoor('v9_host_studio')">🎙️ Parent Host Studio</button>
            <button class="opt-btn" onclick="cacheAllRealSounds()">🔊 Cache Offline Sounds</button>
            <button class="opt-btn" onclick="exportBackupJson()">💾 Export JSON</button>
            <button class="opt-btn" onclick="document.getElementById('importFile').click()">📂 Import JSON</button>
            <input type="file" id="importFile" accept=".json" style="display:none" onchange="importBackupJson(event)">
          </div>
          <div id="cacheStatus" class="muted" style="margin-top:8px;font-size:0.82rem">Queue: ${state.syncQueue.length} • Last sync: ${state.lastSync || "Not yet"}</div>
        </div>
        <div class="setup-card" style="grid-column:1/-1">
          <h3>📝 Custom Question Manager (${(state.customQs||[]).length} Saved)</h3>
          <div class="an-row" style="margin-bottom:8px;flex-wrap:wrap">
            <select class="sel-input" id="cqGrade" style="max-width:120px">
              <option value="7">Grade 7</option>
              <option value="5">Grade 5</option>
            </select>
            <input class="text-input" id="cqTopic" style="max-width:180px" placeholder="Subject / Topic (e.g. Science)">
            <input class="text-input" id="cqPrompt" placeholder="Question text...">
          </div>
          <div class="an-row" style="margin-bottom:8px;flex-wrap:wrap">
            <input class="text-input" id="cqOpt0" placeholder="Option A">
            <input class="text-input" id="cqOpt1" placeholder="Option B">
            <input class="text-input" id="cqOpt2" placeholder="Option C">
            <input class="text-input" id="cqOpt3" placeholder="Option D">
          </div>
          <div class="an-row" style="margin-bottom:10px;flex-wrap:wrap">
            <select class="sel-input" id="cqAns" style="max-width:150px">
              <option value="0">Correct: Option A</option>
              <option value="1">Correct: Option B</option>
              <option value="2">Correct: Option C</option>
              <option value="3">Correct: Option D</option>
            </select>
            <input class="text-input" id="cqSi" placeholder="Optional Sinhala hint / explanation...">
            <button class="opt-btn active" onclick="saveCustomQ()">➕ Add Question</button>
          </div>
          <div class="analytics-list" style="max-height:220px;overflow:auto">
            ${(state.customQs||[]).length ? (state.customQs||[]).map((q, qi) => `
              <div class="an-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <div style="font-size:0.84rem"><strong>G${q.grade} • ${escapeHtml(q.topic||'Custom')}</strong>: ${escapeHtml(q.q)}</div>
                <button class="opt-btn" onclick="deleteCustomQ(${qi})">🗑️</button>
              </div>
            `).join("") : `<div class="muted" style="font-size:0.84rem">No custom questions yet. Added questions automatically join that grade's quizzes and sync to Google Sheets.</div>`}
          </div>
        </div>

      </div>
    </div>
  `;
}

window.copyWeeklySummary = function(){
  const lines = ["AIIA FORCE v9.0.2 — Weekly Family Progress Summary (" + todayStr() + ")"];
  state.students.forEach(st => {
    const acc = st.total ? Math.round((st.correct/st.total)*100) : 0;
    lines.push("• " + st.name + " (G" + st.grade + "): " + st.xp + " XP | " + acc + "% acc (" + st.correct + "/" + st.total + ") | Units " + Object.keys(st.completedUnits||{}).length + " | Vocab " + Object.values(st.vocabBoxes||{}).filter(b=>b===3).length + " | Deeds " + (st.goodDeeds||[]).length + " | Clinic " + st.mistakes.length + " | Weakest: " + getWeakestTopic(st));
  });
  lines.push("• Triple I Force (Ages 3-6): " + state.tripleStars + " Learning Stars");
  const txt = lines.join("\n");
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(() => showToast("Weekly Summary copied to clipboard!", "#059669")).catch(() => fallbackCopy(txt));
  } else fallbackCopy(txt);
};
function fallbackCopy(txt){
  const ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select();
  try { document.execCommand("copy"); showToast("Weekly Summary copied!", "#059669"); } catch(e){}
  document.body.removeChild(ta);
}

window.saveStudentAdmin = function(i){
  state.students[i].mission = document.getElementById("mis_"+i)?.value || "";
  const p = (document.getElementById("pin_"+i)?.value || "").replace(/\D/g,"");
  if (p.length === 4) { state.students[i].pinHash = hashPin(p); delete state.students[i].pin; }
  state.students[i].timeLimitMin = Math.max(0, Number(document.getElementById("lim_"+i)?.value || 0));
  state.students[i].updatedAt = Date.now();
  saveState(); showToast("Updated " + state.students[i].name + "!", "#059669");
};
window.saveMasterSystem = function(){
  const p = (document.getElementById("adminPinInp")?.value || "").replace(/\D/g,"");
  if (p.length === 4) { state.adminPinHash = hashPin(p); delete state.adminPin; }
  state.settings.sheetsUrl = (document.getElementById("sheetsUrlInp")?.value || "").trim();
  state.settings.syncToken = (document.getElementById("syncTokenInp")?.value || "").trim();
  state.settings.tripleTimeLimitMin = Math.max(0, Number(document.getElementById("tLimInp")?.value || 0));
  saveState(); showToast("Master Settings Saved!", "#059669");
};

window.saveCustomQ = function(){
  const grade = Number(document.getElementById("cqGrade")?.value || 7);
  const topic = (document.getElementById("cqTopic")?.value || "Custom").trim();
  const q = (document.getElementById("cqPrompt")?.value || "").trim();
  const opts = [0,1,2,3].map(i => (document.getElementById("cqOpt"+i)?.value || "").trim());
  const ans = Number(document.getElementById("cqAns")?.value || 0);
  const si = (document.getElementById("cqSi")?.value || "").trim();
  if (!q || opts.some(o => !o)) { showToast("Fill question and all 4 options", "#B45309"); return; }
  state.customQs = state.customQs || [];
  state.customQs.push({ id: "cq_" + Date.now(), grade, topic, q, o: opts, a: ans, si });
  saveState();
  enqueueSync("custom_q_add", { grade, topic });
  showToast("Custom question added for Grade " + grade + "!", "#059669");
  renderApp();
};
window.deleteCustomQ = function(idx){
  if (!Array.isArray(state.customQs)) return;
  state.customQs.splice(idx, 1);
  saveState();
  showToast("Custom question removed", "#334155");
  renderApp();
};

window.cacheAllRealSounds = async function(){
  const stEl = document.getElementById("cacheStatus");
  if (!("caches" in window)) { showToast("Offline cache works on live HTTPS GitHub Pages", "#B45309"); return; }
  const urls = Object.values(REAL_AUDIO_URLS); let ok = 0;
  try {
    const cache = await caches.open(window.AIIA_CONFIG.audioCache);
    for (const u of urls) {
      try { const res = await fetch(u, { mode:"cors" }); if (res.ok) { await cache.put(u, res); ok++; } } catch(e){}
      if (stEl) stEl.textContent = "Caching real sounds: " + ok + "/" + urls.length;
    }
    showToast("Cached " + ok + "/" + urls.length + " real sounds!", "#059669");
  } catch(e) { showToast("Connect to Wi-Fi on GitHub Pages to cache sounds", "#B45309"); }
};
window.exportBackupJson = function(){
  const a = document.createElement("a");
  const blobUrl = URL.createObjectURL(new Blob([JSON.stringify(state,null,2)], { type:"application/json" }));
  a.href = blobUrl;
  a.download = "AIIA_FORCE_V9.0.2_Backup.json"; a.click();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
  showToast("Backup JSON downloaded!", "#059669");
};
window.importBackupJson = function(ev){
  const f = ev.target.files && ev.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => { try { const o = JSON.parse(r.result); if (o && Array.isArray(o.students)) { localStorage.setItem(STORAGE_KEY, JSON.stringify(o)); state = loadState(); saveState(); showToast("Backup imported & upgraded to v9.0.2!", "#059669"); renderApp(); } } catch(e){ showToast("Invalid JSON", "#DC2626"); } };
  r.readAsText(f);
};

// =========================================================================
// 19. UTILITIES, KEYBOARD SHORTCUTS & DIRECT URL ROLE BOOT
// =========================================================================
function shuffleArr(a){ for (let i=a.length-1; i>0; i--) { const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } }
function escapeHtml(s){ return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
function escapeJs(s){ return String(s||"").replace(/\\/g,"\\\\").replace(/'/g,"\\'").replace(/"/g,"&quot;").replace(/\r?\n/g," "); }
function formatMMSS(sec){ const s = Math.max(0, sec); return String(Math.floor(s/60)).padStart(2,"0") + ":" + String(s%60).padStart(2,"0"); }

window.pushCloudSync = pushCloudSync;
window.pullCloudSync = pullCloudSync;

// Desktop keyboard support (1-4 for options)
document.addEventListener("keydown", e => {
  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
  if (["1","2","3","4"].includes(e.key)) {
    const idx = Number(e.key) - 1;
    const btns = document.querySelectorAll(".exam-opt, .big-ans-btn");
    if (btns[idx] && !btns[idx].disabled) btns[idx].click();
  }
});

window.addEventListener("load", () => {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(()=>{});
  const params = new URLSearchParams(window.location.search || "");
  const modeParam = (params.get("mode") || state.settings.deviceRole || "shared").toLowerCase();
  if (modeParam === "triple") { activeUserIdx = 99; screenStack = ["gate", "triple_doors"]; }
  else if (modeParam === "g7") { activeGradeDoor = 7; screenStack = ["gate", "grade_select"]; }
  else if (modeParam === "g5") { activeGradeDoor = 5; screenStack = ["gate", "grade_select"]; }
  renderApp();
  restoreFromIDBIfNeeded();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(()=>{});
  startScreenTimeWatcher();
  pullCloudSync(false);
});


// =========================================================================
// v8.6 ENGINE 1: DRIVE BOOKS & TERM 1 / TERM 2 / TERM 3 SYLLABUS TRACKER
// + WEEKLY CHECK-IN + PREVIOUS-WEEK REVISION & NEXT-WEEK PREVIEW
// =========================================================================
let sylTermFilter = 0;
let sylSubjFilter = "ALL";
let sylTrackFilter = "all";
let sylManualOpen = false;

function getStudentSyllabusSubjects(grade, track){
  const gData = (window.AIIA_CONTENT.syllabus || {})[String(grade)];
  if (!gData) return [];
  let subs = gData.subjects || [];
  if (grade === 5 && track === "subjects") subs = subs.filter(s => s.track === "subjects");
  else if (grade === 5 && track === "scholarship") subs = subs.filter(s => s.track === "scholarship");
  return subs;
}

function getFlattenedUnits(subs){
  const list = [];
  subs.forEach(s => {
    (s.units || []).forEach(u => list.push({ subj: s, unit: u }));
  });
  return list;
}

function renderSyllabusHub(root, track){
  if (track) sylTrackFilter = track;
  const st = state.students[activeUserIdx] || state.students[0];
  if (!st.completedUnits) st.completedUnits = {};
  const subs = getStudentSyllabusSubjects(st.grade, sylTrackFilter);
  const allFlat = getFlattenedUnits(subs);
  const doneItems = allFlat.filter(x => !!st.completedUnits[x.unit.id]);
  const pendingItems = allFlat.filter(x => !st.completedUnits[x.unit.id]);
  const pct = allFlat.length ? Math.round((doneItems.length / allFlat.length) * 100) : 0;

  const recentDone = doneItems.slice().sort((a,b) => (st.completedUnits[b.unit.id] || 0) - (st.completedUnits[a.unit.id] || 0)).slice(0, 3);
  const nextUp = pendingItems.slice(0, 3);
  const promptUnit = nextUp[0] || null;

  if (sylSubjFilter !== "ALL" && !subs.some(s => s.id === sylSubjFilter)) sylSubjFilter = "ALL";
  if (sylSubjFilter !== "ALL" && !subs.some(s => s.id === sylSubjFilter)) sylSubjFilter = "ALL";
  const visibleSubs = subs.filter(s => sylSubjFilter === "ALL" || s.id === sylSubjFilter);
  const titleLabel = st.grade === 5
    ? (sylTrackFilter === "scholarship" ? "🏅 Grade 5 Scholarship Prep (Term 1–3)" : (sylTrackFilter === "subjects" ? "📗 Grade 5 Subjects (Term 1–3)" : "📅 Grade 5 Syllabus & Drive Books"))
    : "📅 Grade 7 Official NIE Syllabus (Term 1–3)";

  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar(titleLabel, `<span class="pill-info">${doneItems.length}/${allFlat.length} Done (${pct}%)</span>`)}
      <div class="setup-body">

        <div class="setup-card syl-checkin-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div>
              <h3 style="margin:0">🗓️ Weekly School Progress Check-In</h3>
              <p class="muted" style="margin:4px 0 0;font-size:.86rem">${st.lastCheckinDate ? ("Last check-in: " + st.lastCheckinDate) : "Keep AIIA FORCE synced with what you finished at school!"}</p>
            </div>
            <button class="opt-btn ${sylManualOpen?'active':''}" onclick="toggleSylManual()">📋 ${sylManualOpen ? 'Close Manual Entry' : 'Manual Progress Entry'}</button>
          </div>
          <div class="syl-prog-bar"><div class="syl-prog-fill" style="width:${pct}%"></div></div>
          ${promptUnit ? `
            <div class="syl-prompt-box">
              <div style="font-weight:800;font-size:.98rem">Did you finish <em>${escapeHtml(promptUnit.subj.name)} — ${escapeHtml(promptUnit.unit.title)}</em> (Term ${promptUnit.unit.term}) at school?</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
                <button class="btn-launch" style="margin:0;padding:10px 16px;font-size:.88rem" onclick="markSylUnit('${promptUnit.unit.id}', true)">✅ Yes, Completed!</button>
                <button class="opt-btn" onclick="snoozeSylCheckin()">📖 Still Studying</button>
                <button class="opt-btn" onclick="startQuickTopicPractice('${escapeJs(promptUnit.unit.topic)}', '${escapeJs(promptUnit.unit.title)}')">🎯 Practice Now</button>
              </div>
            </div>
          ` : `<div class="fb-ok" style="margin-top:10px">🎉 Amazing! Every unit in this track is marked complete!</div>`}

          ${sylManualOpen ? `
            <div class="syl-manual-box">
              <div style="font-weight:800;margin-bottom:8px">Tap lessons you already completed at school:</div>
              <div class="syl-manual-grid">
                ${allFlat.map(x => {
                  const isDone = !!st.completedUnits[x.unit.id];
                  return `<button class="syl-chk-chip ${isDone?'done':''}" onclick="toggleSylUnit('${x.unit.id}')">${isDone?'✅':'⬜'} T${x.unit.term} • ${escapeHtml(x.subj.name)}: ${escapeHtml(x.unit.title)}</button>`;
                }).join("")}
              </div>
            </div>
          ` : ""}
        </div>

        <div class="syl-split-2">
          <div class="setup-card" style="margin-bottom:0">
            <h4 style="margin:0 0 8px;color:#FCD34D">🔁 Previous Week Revision</h4>
            ${recentDone.length ? recentDone.map(x => `
              <div class="syl-mini-row">
                <div>
                  <div style="font-weight:800;font-size:.9rem">${x.subj.icon} ${escapeHtml(x.unit.title)}</div>
                  <div class="muted" style="font-size:.78rem">${escapeHtml(x.subj.name)} • Term ${x.unit.term}</div>
                </div>
                <button class="opt-btn" style="padding:6px 10px;font-size:.78rem" onclick="startQuickTopicPractice('${escapeJs(x.unit.topic)}', 'Revision: ${escapeJs(x.unit.title)}')">Revise →</button>
              </div>
            `).join("") : `<p class="muted" style="font-size:.85rem;margin:0">Mark your first completed school lesson above to unlock automatic revision cards here.</p>`}
          </div>
          <div class="setup-card" style="margin-bottom:0">
            <h4 style="margin:0 0 8px;color:#38BDF8">🔭 Next Week Preview</h4>
            ${nextUp.length ? nextUp.map(x => `
              <div class="syl-mini-row">
                <div>
                  <div style="font-weight:800;font-size:.9rem">${x.subj.icon} ${escapeHtml(x.unit.title)}</div>
                  <div class="muted" style="font-size:.78rem">${escapeHtml(x.subj.name)} • Term ${x.unit.term}</div>
                </div>
                <a class="opt-btn" style="padding:6px 10px;font-size:.78rem;text-decoration:none" href="${x.subj.tbUrl}" target="_blank" rel="noopener">📘 Book ↗</a>
              </div>
            `).join("") : `<p class="muted" style="font-size:.85rem;margin:0">All upcoming units are complete!</p>`}
          </div>
        </div>

        <div class="setup-card" style="margin-top:14px">
          <div class="seg-row" style="margin-bottom:10px">
            ${[0,1,2,3].map(t => `<button class="opt-btn ${sylTermFilter===t?'active':''}" onclick="setSylTerm(${t})">${t===0?'All Terms':'Term '+t}</button>`).join("")}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="opt-btn ${sylSubjFilter==='ALL'?'active':''}" onclick="setSylSubj('ALL')">All Subjects</button>
            ${subs.map(s => `<button class="opt-btn ${sylSubjFilter===s.id?'active':''}" onclick="setSylSubj('${s.id}')">${s.icon} ${escapeHtml(s.name)}</button>`).join("")}
          </div>
        </div>

        ${visibleSubs.map(s => {
          const units = (s.units || []).filter(u => sylTermFilter === 0 || u.term === sylTermFilter);
          if (!units.length) return "";
          return `
            <div class="setup-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px">
                <h3 style="margin:0">${s.icon} ${escapeHtml(s.name)}</h3>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <a class="opt-btn" style="padding:6px 10px;font-size:.78rem;text-decoration:none" href="${s.tbUrl}" target="_blank" rel="noopener">📘 Textbook (Drive) ↗</a>
                  <a class="opt-btn" style="padding:6px 10px;font-size:.78rem;text-decoration:none" href="${s.tgUrl}" target="_blank" rel="noopener">📗 Teacher's Guide ↗</a>
                </div>
              </div>
              <div class="syl-unit-list">
                ${units.map(u => {
                  const isDone = !!st.completedUnits[u.id];
                  return `
                    <div class="syl-unit-card ${isDone?'unit-done':''}">
                      <div class="syl-u-top">
                        <span class="pill-info">Term ${u.term}</span>
                        <button class="syl-done-btn ${isDone?'done':''}" onclick="toggleSylUnit('${u.id}')">${isDone?'✅ Completed':'⬜ Mark Done'}</button>
                      </div>
                      <h4 style="margin:8px 0 6px;font-size:1.02rem">${escapeHtml(u.title)}</h4>
                      <p style="margin:0 0 6px;line-height:1.5;font-size:.92rem">${makeTappableText(u.en)}</p>
                      ${state.settings.bilingualSinhala ? `<p class="si-badge" style="margin:0 0 8px;display:block;font-size:.88rem">${escapeHtml(u.si)}</p>` : ""}
                      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-top:8px">
                        <div style="display:flex;gap:6px;flex-wrap:wrap">
                          ${(u.vocab || []).map(v => `<span class="vocab-chip">${makeTappableText(v)}</span>`).join("")}
                        </div>
                        <button class="opt-btn active" style="padding:6px 12px;font-size:.82rem" onclick="startQuickTopicPractice('${escapeJs(u.topic)}', '${escapeJs(u.title)}')">🎯 Practice Quiz</button>
                      </div>
                    </div>
                  `;
                }).join("")}
              </div>
            </div>
          `;
        }).join("")}

      </div>
    </div>
  `;
}

window.setSylTerm = function(t){ playSfx("tap"); sylTermFilter = t; renderSyllabusHub(document.getElementById("appRoot")); };
window.setSylSubj = function(id){ playSfx("tap"); sylSubjFilter = id; renderSyllabusHub(document.getElementById("appRoot")); };
window.toggleSylManual = function(){ playSfx("tap"); sylManualOpen = !sylManualOpen; renderSyllabusHub(document.getElementById("appRoot")); };
window.snoozeSylCheckin = function(){
  const st = state.students[activeUserIdx];
  if (st) { st.lastCheckinDate = todayStr(); saveState(); }
  showToast("Got it! Keep studying — check in again anytime.");
  renderSyllabusHub(document.getElementById("appRoot"));
};
window.markSylUnit = function(uid, val){
  const st = state.students[activeUserIdx];
  if (!st) return;
  if (!st.completedUnits) st.completedUnits = {};
  if (val) {
    st.completedUnits[uid] = Date.now();
    st.xp += 15;
    st.lastCheckinDate = todayStr();
    playSfx("win");
    showToast(state.settings.hideXpForKids !== false ? "✅ Lesson marked complete!" : "✅ Lesson marked complete (+15 XP)!");
  } else {
    delete st.completedUnits[uid];
    playSfx("tap");
  }
  st.updatedAt = Date.now();
  saveState();
  enqueueSync("syllabus_unit", { uid, done: !!val });
  renderSyllabusHub(document.getElementById("appRoot"));
};
window.toggleSylUnit = function(uid){
  const st = state.students[activeUserIdx];
  if (!st) return;
  const cur = !!(st.completedUnits && st.completedUnits[uid]);
  window.markSylUnit(uid, !cur);
};

// =========================================================================
// v8.6 ENGINE 2: PRINTABLE MISTAKE REVIEW SHEET (BILINGUAL EN + SI)
// =========================================================================
function renderMistakeReviewSheet(root){
  const st = state.students[activeUserIdx] || state.students[0];
  const allQs = getAllQuestions();
  const idSet = new Set(st.mistakes || []);
  const missedQs = allQs.filter(q => idSet.has(q[0]));

  root.innerHTML = `
    <div class="fs-stage">
      <div class="no-print">
        ${studentBar("📋 Printable Mistake Review Sheet", `<button class="btn-launch" style="margin:0;padding:8px 14px;font-size:.85rem" onclick="window.print()">🖨️ Print / Save PDF</button>`)}
      </div>
      <div class="setup-body">
        <div class="print-sheet-card">
          <div class="ps-head">
            <div>
              <h2 style="margin:0;color:#0F172A">AIIA FORCE — Mistake Review Sheet</h2>
              <div style="color:#475569;font-size:.9rem;margin-top:4px">Student: <strong>${escapeHtml(st.name)}</strong> • Grade ${st.grade} • Date: ${todayStr()} • Total to Review: ${missedQs.length}</div>
            </div>
            <button class="opt-btn no-print" style="background:#0F172A;color:#fff" onclick="window.print()">🖨️ Print / PDF</button>
          </div>
          ${missedQs.length === 0 ? `
            <div style="padding:24px;text-align:center;color:#065F46;background:#ECFDF5;border-radius:14px;margin-top:16px">
              <h3 style="margin:0 0 6px">🌟 Zero Unresolved Mistakes!</h3>
              <p style="margin:0">Whenever ${escapeHtml(st.name)} misses a question in Quiz Arena or Exam Simulator, it will automatically appear here with full bilingual explanations ready to print.</p>
            </div>
          ` : `
            <div class="ps-list">
              ${missedQs.map((q, idx) => `
                <div class="ps-item">
                  <div class="ps-qnum">Q${idx+1} • ${escapeHtml(q[2])} (Grade ${q[1] || st.grade})</div>
                  <div class="ps-stem">${makeTappableText(q[3])}</div>
                  <div class="ps-ans">✅ Correct Answer: <strong>${escapeHtml(q[4][0])}</strong></div>
                  ${q[5] ? `<div class="ps-tip">💡 Explanation: ${makeTappableText(q[5])}</div>` : ""}
                </div>
              `).join("")}
            </div>
          `}
        </div>
      </div>
    </div>
  `;
}

// Expose helpers globally for inline onclick handlers & automated QA
window.startQuickTopicPractice = startQuickTopicPractice;
window.renderApp = renderApp;
window.speakText = speakText;
window.playSfx = playSfx;
window.playTone = playTone;
window.playRealAnimalSound = playRealAnimalSound;
window.haptic = haptic;
window.renderWeakClinic = renderWeakClinic;
window.renderExamSetup = renderExamSetup;
window.saveState = saveState;

window.__AIIA_QA__ = {
  setUser: idx => { activeUserIdx = idx; },
  setStory: idx => { activeStoryIdx = idx; },
  setShafiiTab: tab => { shafiiTab = tab; },
  setMode: m => { activeMode = m; screenStack = ["gate", "student_modes", "mode_hub"]; renderApp(); },
  openGradeGate: g => { activeGradeDoor = g; screenStack = ["gate", "grade_select"]; renderApp(); },
  openDoor: d => window.openDoor(d),
  enterTripleI: () => { activeUserIdx = 99; screenStack = ["gate", "triple_doors"]; renderApp(); },
  openTripleSub: s => { tripleSubGroup = s; screenStack = ["gate", "triple_doors", "triple_sub"]; renderApp(); },
  openWrittenPaper: (g, i) => window.openWrittenPaper(g, i),
  startArenaTest: m => { window.openDoor("quiz_arena"); arenaCfg.mode = m || "1p"; window.startArenaCountdown(); },
  startExamTest: () => { window.openDoor("exam_sim"); window.startExam(10, 10, "ALL", "QA Mock"); },
  renderApp: () => renderApp()
};



// =========================================================================
// v8.6 ENGINE 1: SPORTS LEARNING ACADEMY (RUGBY UNION, FOOTBALL, CRICKET)
// =========================================================================
let activeSportId = "rugby";

function renderSportsHub(root){
  const st = state.students[activeUserIdx] || state.students[0];
  const sports = window.AIIA_CONTENT.sports || [];
  const sp = sports.find(s => s.id === activeSportId) || sports[0];
  if (!sp) return;

  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("🏉 Sports Learning Academy", `<button class="opt-btn active" style="padding:6px 12px;font-size:.82rem" onclick="startQuickTopicPractice('Sports & PE', 'Sports Academy Quiz')">🎯 Sports Quiz</button>`)}
      <div class="setup-body">
        <div class="seg-row" style="margin-bottom:14px">
          ${sports.map(s => `<button class="opt-btn ${s.id===sp.id?'active':''}" onclick="selectSport('${s.id}')">${s.icon} ${escapeHtml(s.name)}</button>`).join("")}
        </div>

        <div class="setup-card" style="background:${sp.color};border:none;overflow:hidden">
          <img class="sport-hero-img" src="${getPhotoSrc('sport_' + sp.id)}" alt="${escapeHtml(sp.name)}" loading="lazy">
          <div style="font-size:2rem;margin-top:6px">${sp.icon}</div>
          <h2 style="margin:6px 0 4px">${escapeHtml(sp.name)}</h2>
          <div style="opacity:.92;font-weight:700;margin-bottom:10px">${escapeHtml(sp.tagline)}</div>
          <p style="margin:0 0 8px;line-height:1.55">${makeTappableText(sp.overview_en)}</p>
          ${state.settings.bilingualSinhala ? `<div class="si-badge" style="background:rgba(0,0,0,.28);color:#fff;display:block">${escapeHtml(sp.overview_si)}</div>` : ""}
        </div>

        <div class="syl-split-2">
          <div class="setup-card" style="margin-bottom:0">
            <h3 style="margin:0 0 10px">🏆 Scoring System</h3>
            ${(sp.scoring || []).map(sc => `
              <div class="syl-mini-row" style="align-items:flex-start">
                <div>
                  <div style="font-weight:800">${escapeHtml(sc.name)}</div>
                  <div class="muted" style="font-size:.84rem;line-height:1.4">${makeTappableText(sc.desc)}</div>
                </div>
                <span class="pill-info" style="white-space:nowrap">${escapeHtml(sc.pts)}</span>
              </div>
            `).join("")}
          </div>

          <div class="setup-card" style="margin-bottom:0">
            <h3 style="margin:0 0 10px">👥 Field Positions & Roles</h3>
            ${(sp.positions || []).map(p => `
              <div class="syl-mini-row" style="align-items:flex-start">
                <div>
                  <div style="font-weight:800;color:#38BDF8">${escapeHtml(p.role)}</div>
                  <div class="muted" style="font-size:.84rem;line-height:1.4">${makeTappableText(p.desc)}</div>
                </div>
              </div>
            `).join("")}
          </div>
        </div>

        <div class="setup-card" style="margin-top:14px">
          <h3 style="margin:0 0 10px">📜 Essential Rules to Master</h3>
          <ul style="margin:0;padding-left:18px;line-height:1.65">
            ${(sp.rules || []).map(r => `<li style="margin-bottom:6px">${makeTappableText(r)}</li>`).join("")}
          </ul>
        </div>

        <div class="setup-card">
          <h3 style="margin:0 0 10px">🗣️ Key Bilingual Terminology</h3>
          <div class="syl-unit-list">
            ${(sp.terms || []).map(t => `
              <div class="syl-unit-card">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <strong style="font-size:1rem">${escapeHtml(t.en)}</strong>
                  <button class="opt-btn" style="padding:4px 8px;font-size:.78rem" onclick="speakText('${escapeJs(t.en)}', 0.9)">🔊</button>
                </div>
                ${state.settings.bilingualSinhala ? `<div class="si-badge" style="margin:6px 0;display:block;font-size:.84rem">${escapeHtml(t.si)}</div>` : ""}
                <div class="muted" style="font-size:.85rem;line-height:1.4">${makeTappableText(t.def)}</div>
              </div>
            `).join("")}
          </div>
        </div>

        <div class="setup-card" style="border-color:#10B981;background:rgba(6,78,59,.35)">
          <h3 style="margin:0 0 6px;color:#34D399">🌙 Islamic Sportsmanship (Adab)</h3>
          <p style="margin:0 0 12px;line-height:1.55">${makeTappableText(sp.adab)}</p>
          <button class="btn-launch full-w" onclick="startQuickTopicPractice('Sports & PE', '${escapeJs(sp.name)} Quiz')">🎯 Launch Sports Mastery Quiz →</button>
        </div>
      </div>
    </div>
  `;
}

window.selectSport = function(id){ playSfx("tap"); activeSportId = id; renderSportsHub(document.getElementById("appRoot")); };

// =========================================================================
// v8.6 ENGINE 2: VISUAL VOCABULARY MEMORY BANK (LEITNER 3-BOX SPACED REP)
// =========================================================================
let vbBoxFilter = 0; // 0=All, 1=Learning, 2=Reviewing, 3=Mastered
let vbDrillMode = false;
let vbDrillList = [];
let vbDrillIdx = 0;
let vbDrillFlipped = false;

function getStudentVocabList(st){
  const base = (window.AIIA_CONTENT.visualVocab || []).filter(v => v.grade === st.grade || v.grade === 0);
  // Also merge any custom words saved from Stories / Tap-to-Translate!
  const dict = window.AIIA_CONTENT.dict || {};
  const baseWords = new Set(base.map(v => String(v.word || "").toLowerCase()));
  const seenSaved = new Set();
  const extras = dedupeSavedWords(st.savedWords).filter(item => {
    const lw = item.w;
    if (!lw || baseWords.has(lw) || seenSaved.has(lw)) return false;
    seenSaved.add(lw); return true;
  }).map(item => {
    const d = dict[item.w] || {};
    return {
      id: "sw_" + item.w,
      grade: st.grade,
      cat: "Saved Words",
      icon: "⭐",
      word: item.w,
      en: item.en || d.en || "Saved from your Tap-to-Learn reading!",
      si: item.si || d.si || "",
      ex: d.ex || ("Practice using '" + item.w + "' in a sentence today.")
    };
  });
  return base.concat(extras);
}

function renderVocabBank(root){
  const st = state.students[activeUserIdx] || state.students[0];
  if (!st.vocabBoxes) st.vocabBoxes = {};
  const list = getStudentVocabList(st);
  const c1 = list.filter(v => (st.vocabBoxes[v.id] || 1) === 1).length;
  const c2 = list.filter(v => (st.vocabBoxes[v.id] || 1) === 2).length;
  const c3 = list.filter(v => (st.vocabBoxes[v.id] || 1) === 3).length;

  if (vbDrillMode && vbDrillList.length > 0) {
    const item = vbDrillList[vbDrillIdx];
    const box = st.vocabBoxes[item.id] || 1;
    root.innerHTML = `
      <div class="fs-stage">
        ${studentBar("🧠 Vocab Memory Drill (" + (vbDrillIdx+1) + "/" + vbDrillList.length + ")", `<button class="opt-btn" onclick="exitVocabDrill()">✕ Exit Drill</button>`)}
        <div class="setup-body">
          <div class="setup-card" style="text-align:center;padding:28px 20px">
            <span class="pill-info">${escapeHtml(item.cat)} • Box ${box}</span>
            <div style="font-size:3.2rem;margin:14px 0 8px">${item.icon}</div>
            <h1 style="margin:0 0 10px;font-size:2rem">${escapeHtml(item.word)}</h1>
            <button class="opt-btn" onclick="speakText('${escapeJs(item.word)}', 0.85)">🔊 Pronounce</button>
            ${!vbDrillFlipped ? `
              <div style="margin-top:22px">
                <button class="btn-launch full-w" onclick="flipVocabDrill()">👀 Reveal Meaning (EN + SI)</button>
              </div>
            ` : `
              <div style="margin-top:18px;text-align:left;background:rgba(15,23,42,.6);padding:16px;border-radius:14px">
                <div style="font-size:1.05rem;font-weight:700;margin-bottom:6px">${escapeHtml(item.en)}</div>
                ${state.settings.bilingualSinhala && item.si ? `<div class="si-badge" style="display:block;margin-bottom:8px">${escapeHtml(item.si)}</div>` : ""}
                <div class="muted" style="font-size:.9rem">💬 <em>${escapeHtml(item.ex)}</em></div>
              </div>
              <div style="display:flex;gap:10px;margin-top:16px">
                <button class="opt-btn" style="flex:1;padding:14px;border-color:#F59E0B" onclick="gradeVocabDrill(false)">🔄 Need Practice (Box 1)</button>
                <button class="btn-launch" style="flex:1;margin:0;padding:14px" onclick="gradeVocabDrill(true)">✅ I Know It! (Promote ↑)</button>
              </div>
            `}
          </div>
        </div>
      </div>
    `;
    return;
  }

  const filtered = list.filter(v => vbBoxFilter === 0 || (st.vocabBoxes[v.id] || 1) === vbBoxFilter);
  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("🧠 Visual Vocabulary Memory Bank", `<span class="pill-info">🏆 ${c3}/${list.length} Mastered</span>`)}
      <div class="setup-body">
        <div class="setup-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div>
              <h3 style="margin:0">Leitner 3-Box Spaced Repetition</h3>
              <p class="muted" style="margin:4px 0 0;font-size:.86rem">Promote words from Box 1 (Learning) → Box 2 (Reviewing) → Box 3 (Mastered)!</p>
            </div>
            <button class="btn-launch" style="margin:0;padding:10px 18px" onclick="startVocabDrill()">⚡ Practice Due Words (${c1+c2})</button>
          </div>
          <div class="seg-row" style="margin-top:14px">
            <button class="opt-btn ${vbBoxFilter===0?'active':''}" onclick="setVbBox(0)">All (${list.length})</button>
            <button class="opt-btn ${vbBoxFilter===1?'active':''}" onclick="setVbBox(1)">📦 Box 1: Learning (${c1})</button>
            <button class="opt-btn ${vbBoxFilter===2?'active':''}" onclick="setVbBox(2)">📘 Box 2: Reviewing (${c2})</button>
            <button class="opt-btn ${vbBoxFilter===3?'active':''}" onclick="setVbBox(3)">🏆 Box 3: Mastered (${c3})</button>
          </div>
        </div>

        <div class="syl-unit-list">
          ${filtered.map(v => {
            const box = st.vocabBoxes[v.id] || 1;
            return `
              <div class="syl-unit-card ${box===3?'unit-done':''}">
                <div class="syl-u-top">
                  <span class="pill-info">${v.icon} ${escapeHtml(v.cat)}</span>
                  <span class="vocab-chip">Box ${box}/3</span>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin:8px 0 4px">
                  <h4 style="margin:0;font-size:1.12rem">${escapeHtml(v.word)}</h4>
                  <button class="opt-btn" style="padding:4px 9px;font-size:.8rem" onclick="speakText('${escapeJs(v.word)}', 0.88)">🔊</button>
                </div>
                <p style="margin:0 0 6px;font-size:.88rem;line-height:1.45">${escapeHtml(v.en)}</p>
                ${state.settings.bilingualSinhala && v.si ? `<div class="si-badge" style="display:block;margin-bottom:6px;font-size:.84rem">${escapeHtml(v.si)}</div>` : ""}
                <div class="muted" style="font-size:.8rem;margin-bottom:10px">💬 <em>${escapeHtml(v.ex)}</em></div>
                <div style="display:flex;gap:6px">
                  <button class="opt-btn" style="flex:1;padding:6px;font-size:.78rem" onclick="moveVocabBox('${escapeJs(v.id)}', 1)">Box 1</button>
                  <button class="opt-btn" style="flex:1;padding:6px;font-size:.78rem" onclick="moveVocabBox('${escapeJs(v.id)}', 2)">Box 2</button>
                  <button class="opt-btn ${box===3?'active':''}" style="flex:1;padding:6px;font-size:.78rem" onclick="moveVocabBox('${escapeJs(v.id)}', 3)">🏆 Box 3</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    </div>
  `;
}

window.setVbBox = function(b){ playSfx("tap"); vbBoxFilter = b; renderVocabBank(document.getElementById("appRoot")); };
window.moveVocabBox = function(id, box){
  const st = state.students[activeUserIdx];
  if (!st) return;
  if (!st.vocabBoxes) st.vocabBoxes = {};
  st.vocabBoxes[id] = box;
  if (box === 3) { st.xp += 10; playSfx("win"); } else playSfx("tap");
  st.updatedAt = Date.now();
  saveState();
  enqueueSync("vocab_box", { id, box });
  renderVocabBank(document.getElementById("appRoot"));
};
window.startVocabDrill = function(){
  const st = state.students[activeUserIdx] || state.students[0];
  const list = getStudentVocabList(st);
  let due = list.filter(v => (st.vocabBoxes && st.vocabBoxes[v.id] || 1) < 3);
  if (!due.length) due = list.slice();
  shuffleArr(due);
  vbDrillList = due.slice(0, 10);
  vbDrillIdx = 0;
  vbDrillFlipped = false;
  vbDrillMode = true;
  playSfx("tap");
  renderVocabBank(document.getElementById("appRoot"));
};
window.exitVocabDrill = function(){ vbDrillMode = false; renderVocabBank(document.getElementById("appRoot")); };
window.flipVocabDrill = function(){ playSfx("tap"); vbDrillFlipped = true; renderVocabBank(document.getElementById("appRoot")); };
window.gradeVocabDrill = function(knew){
  const st = state.students[activeUserIdx];
  const item = vbDrillList[vbDrillIdx];
  if (st && item) {
    if (!st.vocabBoxes) st.vocabBoxes = {};
    const cur = st.vocabBoxes[item.id] || 1;
    const nextBox = knew ? Math.min(3, cur + 1) : 1;
    st.vocabBoxes[item.id] = nextBox;
    if (knew) { st.xp += 8; playSfx("ok"); } else playSfx("no");
    st.updatedAt = Date.now();
    saveState();
    enqueueSync("vocab_box", { id: item.id, box: nextBox });
  }
  vbDrillIdx++;
  vbDrillFlipped = false;
  if (vbDrillIdx >= vbDrillList.length) {
    vbDrillMode = false;
    playSfx("win");
    showToast("🎉 Memory Drill complete!");
  }
  renderVocabBank(document.getElementById("appRoot"));
};

// =========================================================================
// v8.6 ENGINE 3: ISLAMIC GOOD DEEDS REFLECTION JAR (SHAFI'I ADAB)
// =========================================================================
function renderDeedsJar(root){
  const st = state.students[activeUserIdx] || state.students[0];
  if (!Array.isArray(st.goodDeeds)) st.goodDeeds = [];
  const cfg = window.AIIA_CONTENT.goodDeedsJar || { prompts:[], presets:[] };
  const dayIdx = Math.floor(Date.now() / 86400000) % Math.max(1, cfg.prompts.length);
  const prompt = cfg.prompts[dayIdx] || "Every small good deed with a pure Niyyah fills your jar with light!";
  const td = todayStr();
  const todayCnt = st.goodDeeds.filter(g => g.date === td).length;
  const recent = st.goodDeeds.slice().reverse().slice(0, 15);

  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("🏺 Islamic Good Deeds Reflection Jar", `<span class="pill-info">✨ ${st.goodDeeds.length} Stars Total</span>`)}
      <div class="setup-body">

        <div class="syl-split-2" style="margin-top:0">
          <div class="setup-card jar-stage-card" style="margin-bottom:0;text-align:center">
            <div class="jar-lid"></div>
            <div class="jar-glass">
              ${st.goodDeeds.length === 0 ? `<div class="muted" style="margin:auto;font-size:.86rem">Log your first good deed to drop a glowing star inside!</div>` :
                st.goodDeeds.slice(-36).map(g => `<span class="jar-star" style="background:${escapeHtml(g.color||'#F59E0B')}" title="${escapeHtml(g.text)}">${escapeHtml(g.icon||'⭐')}</span>`).join("")
              }
            </div>
            <div style="margin-top:12px;font-weight:800;font-size:1.05rem;color:#FCD34D">${escapeHtml(st.name)}'s Barakah Jar • ${todayCnt} Today</div>
            <p class="muted" style="font-size:.84rem;margin:6px 0 0;line-height:1.45">🌙 ${escapeHtml(prompt)}</p>
          </div>

          <div class="setup-card" style="margin-bottom:0">
            <h3 style="margin:0 0 10px">✨ Log a Good Deed (1 Tap)</h3>
            <div class="deed-preset-grid">
              ${(cfg.presets || []).map(p => `
                <button class="deed-btn" onclick="addGoodDeed('${escapeJs(p.icon)}', '${escapeJs(p.label)}', '${escapeJs(p.color)}')">
                  <span style="font-size:1.3rem">${p.icon}</span>
                  <div>
                    <div style="font-weight:800;font-size:.86rem">${escapeHtml(p.label)}</div>
                    ${state.settings.bilingualSinhala ? `<div class="muted" style="font-size:.75rem">${escapeHtml(p.si)}</div>` : ""}
                  </div>
                </button>
              `).join("")}
            </div>
            <div style="display:flex;gap:8px;margin-top:12px">
              <input id="customDeedInput" class="pin-input" style="flex:1;text-align:left;padding:10px 12px;font-size:.9rem;letter-spacing:0" placeholder="Write your own good deed today..." maxlength="100">
              <button class="btn-launch" style="margin:0;padding:10px 16px" onclick="addCustomDeed()">+ Drop Star</button>
            </div>
          </div>
        </div>

        <div class="setup-card" style="margin-top:14px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
            <h3 style="margin:0">📜 Recent Good Deeds Journal</h3>
            <button class="opt-btn" onclick="copyDeedsSummary()">📋 Copy for Parents</button>
          </div>
          ${recent.length === 0 ? `<p class="muted" style="margin:0">No good deeds logged yet today — Bismillah, start with a kind word or Salah!</p>` : `
            <div class="deed-log-list">
              ${recent.map(g => `
                <div class="syl-mini-row">
                  <div style="display:flex;align-items:center;gap:10px">
                    <span class="jar-star" style="background:${escapeHtml(g.color||'#10B981')}">${escapeHtml(g.icon||'⭐')}</span>
                    <div>
                      <div style="font-weight:700;font-size:.92rem">${escapeHtml(g.text)}</div>
                      <div class="muted" style="font-size:.76rem">${escapeHtml(g.date)}</div>
                    </div>
                  </div>
                </div>
              `).join("")}
            </div>
          `}
        </div>
      </div>
    </div>
  `;
}

window.addGoodDeed = function(icon, text, color){
  const st = state.students[activeUserIdx];
  if (!st) return;
  if (!Array.isArray(st.goodDeeds)) st.goodDeeds = [];
  const entry = { id: "gd_" + Date.now() + "_" + Math.floor(Math.random()*999), date: todayStr(), icon: icon || "⭐", text: text, color: color || "#10B981" };
  st.goodDeeds.push(entry);
  st.xp += 10;
  st.updatedAt = Date.now();
  saveState();
  enqueueSync("good_deed", entry);
  playSfx("win");
  launchConfetti(false);
  showToast(state.settings.hideXpForKids !== false ? "✨ MashaAllah! Star added to your Barakah Jar!" : "✨ MashaAllah! Star added to your Barakah Jar (+10 XP)!");
  renderDeedsJar(document.getElementById("appRoot"));
};

window.addCustomDeed = function(){
  const inp = document.getElementById("customDeedInput");
  const val = inp ? inp.value.trim() : "";
  if (!val) { showToast("Write a short good deed first!"); return; }
  window.addGoodDeed("🌟", val, "#F59E0B");
};

window.copyDeedsSummary = function(){
  const st = state.students[activeUserIdx] || state.students[0];
  const deeds = (st.goodDeeds || []).slice(-10).reverse();
  const txt = "AIIA FORCE v9.0.2 — " + st.name + "'s Good Deeds Jar (" + (st.goodDeeds||[]).length + " total)\n" +
    deeds.map(d => "• [" + d.date + "] " + d.icon + " " + d.text).join("\n");
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(() => showToast("📋 Good Deeds summary copied!", "#059669")).catch(() => {
      const ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch(e){}
      document.body.removeChild(ta);
      showToast("📋 Good Deeds summary copied!", "#059669");
    });
  } else {
    const ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch(e){}
    document.body.removeChild(ta);
    showToast("📋 Good Deeds summary copied!", "#059669");
  }
};

window.setTraceColor = function(c, btn){
  traceColor = c; playSfx("tap");
  document.querySelectorAll(".crayon-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
};
