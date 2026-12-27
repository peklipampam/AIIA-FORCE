

'use strict';

// =========================================================================
// 0. SHARED RUNTIME CONFIG (SINGLE SOURCE OF TRUTH FOR VERSION & CACHES)
// =========================================================================
window.AIIA_CONFIG = {
  version: "9.3.0",
  storageKey: "aiia_force_v9_1_state",
  coreCache: "aiia-force-v9-3-0",      // changes with every release
  packsCache: "aiia-force-packs-v2",   // stays between releases, files are checked by sha256
  audioCache: "aiia-force-audio-v1"
};

// =========================================================================
// 1. 100% OFFLINE AUDIO ENGINE (ZERO RUNTIME EXTERNAL CDN CALLS) + HAPTICS
// =========================================================================
// Real sounds (public-domain recordings) live in audio/real_sounds.bin. Everything else uses a spoken line.
const REAL_SOUND_KEYS = ["dog","rooster","cow","frog","cat","sheep","airplane","train","firetruck","taxi","tractor","clock","rain_cloud","watering_can"];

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
  { id:"xp_100", icon:"⭐", name:"Rising Star", desc:"Answer 10 questions correctly" },
  { id:"xp_500", icon:"🌟", name:"Force Scholar", desc:"Answer 50 questions correctly" },
  { id:"streak_5", icon:"🔥", name:"5-Streak", desc:"5 correct answers in a row" },
  { id:"vocab_5", icon:"📚", name:"Word Collector", desc:"Save 5 bilingual words" },
  { id:"story_1", icon:"📖", name:"Story Explorer", desc:"Complete a Tap-to-Learn story" },
  { id:"exam_pass", icon:"🎓", name:"Exam Ready", desc:"Finish a timed Exam Simulator" },
  { id:"clinic_fix", icon:"🩺", name:"Mistake Healer", desc:"Fix 3 mistakes in Weak-Spot Clinic" }
];

// Local calendar date (UTC would still say "yesterday" before 05:30 in Sri Lanka)
function dateStr(d){ return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function todayStr(){ return dateStr(new Date()); }
function dayNumber(){ const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); }

function makeDefaultState(){
  return {
    version: window.AIIA_CONFIG.version,
    students: JSON.parse(JSON.stringify(DEFAULT_STUDENTS)),
    adminPinHash: "db70ebc4821680d3d8d243ca8119f7ddf72eada553b470f44faa9dda01ddf8bb",
    settings: {
      bilingualSinhala: true,
      readAloud: true,
      doublePoints: false,
      g5Handicap: true,
      autoFullscreen: false, // BUG-02 FIX: OFF by default so Android never spams fullscreen toast
      deviceRole: "shared", // shared | triple | g5 | g7 | games
      gateGames: true,       // "Family games" on the front page
      gameMin: 30,           // minutes of games a day on one tablet, 0 = no limit
      tripleTimeLimitMin: 0,
      sheetsUrl: "",
      syncToken: "",
      hideXpForKids: true,
      examSeason: false,
      packsOff: {},          // pack_id -> true when a parent hides it
      lexUnlockAll: false,   // parent override of unit-paced words
      questGoal: 20,
      questReward: "",
      calendar: "national",  // national | muslim (term dates)
      mutedClips: {},        // audio clips a parent marked as wrong
      autoPacks: true,
      familyAt: 0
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
  if (!p || typeof p !== "object") p = {}; // fresh installs get every field too
  const merged = Object.assign({}, def, p);
  merged.version = window.AIIA_CONFIG.version;
  // Migrate legacy plaintext adminPin -> adminPinHash and strip plaintext
  if (p.adminPinHash && isPinHash(p.adminPinHash)) merged.adminPinHash = p.adminPinHash;
  else if (p.adminPin && /^\d{4}$/.test(String(p.adminPin))) merged.adminPinHash = hashPin(String(p.adminPin));
  delete merged.adminPin;

  merged.settings = Object.assign({}, def.settings, p.settings || {});
  ["packsOff", "mutedClips"].forEach(k => { if (!merged.settings[k] || typeof merged.settings[k] !== "object") merged.settings[k] = {}; });
  merged.syncQueue = Array.isArray(p.syncQueue) ? p.syncQueue : [];
  merged.adminPinAt = Number(p.adminPinAt || 0);
  merged.errs = Array.isArray(p.errs) ? p.errs.slice(-15) : []; // stays on this tablet
  merged.devId = /^[a-z0-9]{2,8}$/.test(String(p.devId || "")) ? p.devId : Math.random().toString(36).slice(2, 6) || "tab1";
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
      seals: Object.assign({}, old.seals || {}),               // unit id -> time a real check was passed
      unitClock: Object.assign({}, old.unitClock || {}),       // unit id -> last change, so un-marking survives a sync
      mistakeClock: Object.assign({}, old.mistakeClock || {}), // question id -> +time (wrong) or -time (repaired)
      trustQueue: Array.isArray(old.trustQueue) ? old.trustQueue : [],
      vocabDue: Object.assign({}, old.vocabDue || {}),
      missionDay: old.missionDay && typeof old.missionDay === "object" ? old.missionDay : null,
      missionsDone: Number(old.missionsDone || 0),
      hostLevel: Object.assign({}, old.hostLevel || {}),
      langMode: ["both", "en", "si"].includes(old.langMode) ? old.langMode : "both",
      gate: !!old.gate,
      cfgAt: Number(old.cfgAt || 0),                           // time of the last change by a parent
      reward: String(old.reward || ""),
      rewardGoal: Number(old.rewardGoal || 5),
      door: old.door === 5 || old.door === 7 ? old.door : ds.grade,
      gradeHistory: Array.isArray(old.gradeHistory) ? old.gradeHistory : [],
      mindDone: Object.assign({}, old.mindDone || {}),         // legends and riddles finished
      readLog: Array.isArray(old.readLog) ? old.readLog : [],  // { id, d, min }
      examLog: Array.isArray(old.examLog) ? old.examLog : [],  // { id, k, d, s, t }
      read: Object.assign({}, old.read || {}),                 // unit id -> parts that were read (one bit for each part)
      asked: Object.assign({}, old.asked || {}),               // unit id -> its questions in the order in which they were asked
      rev: Object.assign({}, old.rev || {}),                   // unit id -> planned revision [stage, due, last]
      days: Object.assign({}, old.days || {}),                 // date -> tablet -> what was done that day
      famDays: Array.isArray(old.famDays) ? old.famDays : [],  // days with a finished family challenge
      lastCheckinDate: old.lastCheckinDate || "",
      currentTerm: Number(old.currentTerm || 1),
      extraMinToday: Number(old.extraMinToday || 0),
      vocabBoxes: Object.assign({}, old.vocabBoxes || {}),
      goodDeeds: Array.isArray(old.goodDeeds) ? old.goodDeeds : [],
      dailyDates: Array.isArray(old.dailyDates) ? old.dailyDates : [],
      mistakes: Array.isArray(old.mistakes) ? Array.from(new Set(old.mistakes.map(id => (window.AIIA_SAME || {})[id] || id))) : [],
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
      || localStorage.getItem("aiia_force_v9_0_2_state")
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
    if (!raw) return normalizeState({});
    const p = JSON.parse(raw);
    stateLoadedFromLS = true;
    return normalizeState(p);
  } catch (e) { return normalizeState({}); }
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
    saveToIDB(str);
    localStorage.setItem(STORAGE_KEY, str);
  } catch(e){}
}

let state = loadState(), errLock = false;
function noteError(m, src){
  if (errLock || !state) return; errLock = true;
  try { const txt = String(m || "error").slice(0, 160), at = (String(src || "").split("/").pop() || "app") + " • " + (curScreen() === "door_stage" ? currentDoor : curScreen()), L = state.errs = Array.isArray(state.errs) ? state.errs : [], last = L[L.length - 1]; if (!last || last.m !== txt || last.s !== at) { L.push({ t: Date.now(), m: txt, s: at }); state.errs = L.slice(-15); saveState(); } } catch(e){}
  errLock = false;
}
window.addEventListener("error", e => { if (e && e.message) noteError(e.message, (e.filename || "") + ":" + (e.lineno || 0)); });
window.addEventListener("unhandledrejection", e => { const r = e && e.reason; if (r && r.name !== "AbortError" && r.name !== "NotAllowedError") noteError(r.message || r, "promise"); });
let activeUserIdx = -1; // 0..3 = a student, 99 = Triple I Force, -1 = nobody
let activeGradeDoor = 0; // 7 or 5 when inside student selector
let screenStack = ["gate"]; // gate | grade_select | student_modes | triple_doors | triple_sub | door_stage
let currentDoor = null;
let tripleSubGroup = ""; // booklets | worlds | studio
let audioCtx = null;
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
  if (window.FG) window.FG.halt();
  activeIntervals.forEach(clearInterval); activeIntervals = [];
  activeTimeouts.forEach(clearTimeout); activeTimeouts = [];
  if (arenaNextTimer) { clearTimeout(arenaNextTimer); arenaNextTimer = null; }
  clearTraceListeners();
}
function resetSessionUIState(){
  doorHistory = [];
  sylTermFilter = 0; sylSubjFilter = "ALL"; sylTrackFilter = "all"; sylManualOpen = false;
  vbBoxFilter = 0; vbDrillMode = false;
  activePaperObj = null; clinicTopicForce = null; activeStoryIdx = 0; examState = null; clinicFixed = 0;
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
// Questions of the lesson packs. Id "pk:<unit>:<n>", so a mistake can be found again in the clinic.
const packTuples = new Map(), laterTuples = new Map(); // laterTuples: id -> term, for terms that have not begun
const eachTerm = (g, subject) => [1, 2, 3].map(t => g + " Term " + t + " " + subject);
function registerPackQuestions(pack){
  const si = pack.exam_medium === "si";
  (pack.units || []).forEach(u => (u.questions || []).forEach((q, i) => {
    const opts = (si && q.o_si) || q.o, order = [q.a].concat([0, 1, 2, 3].filter(k => k !== q.a));
    const topic = pack.track === "scholarship" ? "G5 Scholarship " + (pack.pack_id.indexOf("p2") > 0 ? "Paper II" : "Paper I") : "G" + pack.grade + " Term " + (pack.term || 1) + " " + pack.subject;
    laterTuples.set("pk:" + u.unit_id + ":" + i, Number(pack.term || 1));
    packTuples.set("pk:" + u.unit_id + ":" + i, ["pk:" + u.unit_id + ":" + i, pack.grade, topic, (si && q.q_si) || q.q, order.map(k => opts[k]), (si && q.why_si) || q.why || ""]);
  }));
}
function getAllQuestions(){
  const base = Array.from(packTuples.values()).filter(q => laterTuples.get(q[0]) <= termNow()).concat( window.AIIA_BANK_ENGLISH || [], window.AIIA_BANK_STEM || [], (window.AIIA_CONTENT && window.AIIA_CONTENT.islamicMcqs) || []);
  const customTuples = (state.customQs || []).filter(q => q && !q.deleted).map(adaptCustomQToTuple).filter(Boolean);
  return base.concat(customTuples);
}
function getPhotoSrc(key){
  if (window.AIIA_PHOTOS && window.AIIA_PHOTOS[key]) return window.AIIA_PHOTOS[key];
  return "./assets/" + key + ".jpg";
}

// one paper or practice button can use several topics; the textbook questions come from the packs
const TOPIC_GROUPS = {
  "Science and Geography": eachTerm("G7", "Science").concat(eachTerm("G7", "Geography"), ["G7 Science", "G7 History & Geo"]),
  "Environment": eachTerm("G5", "Environment").concat(["G5 Environment & SL"])
};
let justAsked = []; // the last questions on this tablet, for any child
const EXTRA_TOPIC = "Extra science (harder)"; // not in the Grade 7 book: only when a child chooses it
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
      if (tp.indexOf("G5") === 0 || tp.indexOf("G7") === 0 || tp.indexOf("Scholarship") >= 0) return false;
    } else if (strictGrade) {
      // A promoted child (Grade 6, 8 ...): shared topics plus that grade's own questions, never locked G5/G7 syllabus items
      if (g !== 0 && g !== strictGrade && (tp.indexOf("G5") === 0 || tp.indexOf("G7") === 0 || tp.indexOf("Scholarship") >= 0)) return false;
    }
    if (!topic || topic === "ALL") return tp !== EXTRA_TOPIC;
    return tp === topic || (TOPIC_GROUPS[topic] || []).includes(tp);
  });
  if (pool.length === 0) pool = getAllQuestions().filter(q => q[1] === strictGrade || q[1] === 0);
  const readPool = pool.filter(q => lessonOpen(q[0], st)); if (readPool.length) pool = readPool; else pool = pool.filter(q => String(q[0]).indexOf("pk:") !== 0);
  const seen = st ? (st.seenIds || {}) : {}, just = new Set(justAsked);
  let unseen = pool.filter(q => !seen[q[0]] && !just.has(q[0]));
  shuffleArr(unseen);
  if (unseen.length < count) { // the old ones may come again, but never the ones of the last minutes
    if (st) pool.forEach(q => { if (!just.has(q[0])) delete st.seenIds[q[0]]; });
    const have = new Set(unseen.map(q => q[0])), old = pool.filter(q => !have.has(q[0]) && !just.has(q[0])), last = pool.filter(q => just.has(q[0])); shuffleArr(old); shuffleArr(last); unseen = unseen.concat(old, last);
  }
  const chosen = unseen.slice(0, count);
  chosen.forEach(q => { justAsked.push(q[0]); }); justAsked = justAsked.slice(-80);
  if (st) { chosen.forEach(q => { st.seenIds[q[0]] = 1; window.noteAskedId(st, q[0]); }); st.updatedAt = Date.now(); saveState(); }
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
function englishVoice(){
  try {
    const vs = window.speechSynthesis.getVoices() || [];
    return vs.find(v => /en[-_]GB/i.test(v.lang) && v.localService) || vs.find(v => /^en/i.test(v.lang) && v.localService) || vs.find(v => /^en/i.test(v.lang)) || null;
  } catch(e){ return null; }
}
function speakText(text, rate, pitch){
  if (!state.settings.readAloud && activeUserIdx !== 99) return;
  stopClip();
  try {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text));
    const v = englishVoice(); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "en-GB";
    u.rate = rate || 0.9; u.pitch = pitch || 1.05;
    window.speechSynthesis.speak(u);
  } catch(e){}
}
// --- Audio packs: one file per pack (4-byte length + JSON index + MP3 clips). Clips play offline without the device voice.
const audioPacks = {}, audioLoading = {};
let clipPlayer = null, clipUrl = "", clipQueue = [];
function parseAudioPack(ab){
  const n = new DataView(ab).getUint32(0, true);
  const idx = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, n)));
  return { clips: idx.clips, base: 4 + n, ab };
}
function loadAudioPack(id){
  if (audioPacks[id]) return Promise.resolve(true);
  if (audioLoading[id]) return audioLoading[id];
  audioLoading[id] = fetch("./audio/" + id + ".bin")
    .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.arrayBuffer(); })
    .then(ab => { audioPacks[id] = parseAudioPack(ab); return true; })
    .catch(() => false)
    .finally(() => { delete audioLoading[id]; });
  return audioLoading[id];
}
// The family's own recordings of the single phonics sounds. They stay on this tablet.
const ownSounds = {}; // "ph_s" -> address of the recording
function soundsDb(mode, work){
  return new Promise((done, fail) => {
    const rq = indexedDB.open("AIIA_FORCE_SOUNDS", 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore("clips");
    rq.onerror = () => fail(rq.error);
    rq.onsuccess = () => { const tx = rq.result.transaction("clips", mode); work(tx.objectStore("clips")); tx.oncomplete = () => { rq.result.close(); done(true); }; tx.onerror = () => fail(tx.error); };
  });
}
function loadOwnSounds(){
  if (!("indexedDB" in window)) return Promise.resolve();
  return soundsDb("readonly", st => { const c = st.openCursor(); c.onsuccess = () => { const k = c.result; if (k) { ownSounds[k.key] = URL.createObjectURL(k.value); k.continue(); } }; }).catch(() => {});
}
function findClip(clipId, evenIfMuted){
  if (ownSounds[clipId]) return { own: ownSounds[clipId] };
  if (!evenIfMuted && state.settings.mutedClips && state.settings.mutedClips[clipId]) return null;
  for (const id of Object.keys(audioPacks)) {
    const c = audioPacks[id].clips[clipId];
    if (c) return { pack: audioPacks[id], at: c };
  }
  return null;
}
function stopClip(){
  clipQueue = [];
  if (clipPlayer) { try { clipPlayer.pause(); } catch(e){} }
}
function playClip(clipId, evenIfMuted){
  const f = findClip(clipId, evenIfMuted);
  if (!f) return false;
  try {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    if (!clipPlayer) {
      clipPlayer = new Audio();
      clipPlayer.addEventListener("ended", () => { const next = clipQueue.shift(); if (next) { const rest = clipQueue; playClip(next); clipQueue = rest; } });
    }
    clipQueue = [];
    if (clipUrl) URL.revokeObjectURL(clipUrl);
    clipUrl = f.own ? "" : URL.createObjectURL(new Blob([new Uint8Array(f.pack.ab, f.pack.base + f.at[0], f.at[1])], { type: "audio/mpeg" }));
    clipPlayer.src = f.own || clipUrl;
    const pr = clipPlayer.play();
    if (pr && pr.catch) pr.catch(() => {});
    return true;
  } catch(e){ return false; }
}
// say(): recorded clip first, device voice as the fallback. A list of clip ids plays in order.
function say(clipIds, text, rate, pitch){
  const ids = Array.isArray(clipIds) ? clipIds : [clipIds];
  if ((state.settings.readAloud || activeUserIdx === 99) && ids.every(id => findClip(id)) && playClip(ids[0])) { clipQueue = ids.slice(1); return; }
  if (text) speakText(text, rate, pitch);
}
function stopCurrentAnimalAudio(){ stopClip(); try { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch(e){} }
function playRealAnimalSound(key){
  if (playClip("rs_" + key)) return;
  const line = AUDIO_FALLBACK_LINES[key] || ("This is the " + key.replace(/_/g, " ") + "!");
  playSfx("pop");
  safeTimeout(() => say("av_" + key, line, 0.92, 1.15), 200);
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
function studentOverLimit(st){
  if (!st || !(st.timeLimitMin > 0)) return false;
  if (st.usedDate !== todayStr()) return false;
  return st.usedMinToday >= st.timeLimitMin + (st.extraMinToday || 0);
}
function tripleOverLimit(){
  if (!(state.settings.tripleTimeLimitMin > 0) || state.tripleUsedDate !== todayStr()) return false;
  return state.tripleUsedMinToday >= state.settings.tripleTimeLimitMin + (state.tripleExtraMinToday || 0);
}
function enforceScreenTime(){
  if (activeUserIdx >= 0 && activeUserIdx < 4) {
    if (studentOverLimit(state.students[activeUserIdx])) showTimeLockOverlay(state.students[activeUserIdx].name);
  } else if (activeUserIdx === 99 && tripleOverLimit()) {
    if (!(curScreen() === "door_stage" && currentDoor === "t_sleepy" && window.sleepyForced)) { window.sleepyForced = true; screenStack = ["gate", "triple_doors"]; openDoor("t_sleepy"); }
  }
}
function startScreenTimeWatcher(){
  if (screenTimeTick) clearInterval(screenTimeTick);
  screenTimeTick = setInterval(() => {
    if (typeof document !== "undefined" && document.hidden) return; // Do not count backgrounded time
    const td = todayStr();
    if (activeUserIdx >= 0 && activeUserIdx < 4) {
      const st = state.students[activeUserIdx];
      if (st.usedDate !== td) { st.usedDate = td; st.usedMinToday = 0; st.extraMinToday = 0; }
      st.usedMinToday++; logDay(st, { m: 1 });
      saveState();
    } else if (activeUserIdx === 99) {
      if (state.tripleUsedDate !== td) { state.tripleUsedDate = td; state.tripleUsedMinToday = 0; state.tripleExtraMinToday = 0; }
      state.tripleUsedMinToday++;
      saveState();
    } else return;
    enforceScreenTime();
  }, 60000);
}

function showTimeLockOverlay(who){
  const el = document.getElementById("timeLockModal");
  if (!el || el.classList.contains("open")) return;
  stopCurrentAnimalAudio();
  clearActiveTimers();
  document.getElementById("timeLockWho").textContent = "Great job today, " + who + "! Time for a healthy break.";
  el.classList.add("open");
}
window.parentOverrideTime = function(action){
  openPinModal("Parent PIN to Unlock", state.adminPinHash, () => {
    document.getElementById("timeLockModal").classList.remove("open");
    window.sleepyForced = false;
    if (action === "add15") {
      if (activeUserIdx >= 0 && activeUserIdx < 4) {
        const st = state.students[activeUserIdx];
        st.extraMinToday = (st.extraMinToday || 0) + 15;
      } else if (activeUserIdx === 99) {
        state.tripleExtraMinToday = (state.tripleExtraMinToday || 0) + 15;
      }
      saveState();
      showToast("+15 minutes added for today only!", "#059669");
      if (activeUserIdx === 99 && currentDoor === "t_sleepy") screenStack = ["gate", "triple_doors"];
      renderApp();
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

function goToGate(){
  resetSessionUIState(); clearActiveTimers(); stopCurrentAnimalAudio(); closeWordDrawer();
  activeUserIdx = -1; window.sleepyForced = false; screenStack = ["gate"]; renderApp();
}
window.goBackInstant = function(){
  playSfx("tap");
  if (examState && !examState.submitted) { askConfirm("Leave this paper?", "Your answers will be lost.", "Leave", () => { examState = null; window.goBackInstant(); }); return; }
  if (arenaState && arenaState.live) { askConfirm("Stop this game?", "The points of this round are lost.", "Stop", () => { arenaState.live = false; window.goBackInstant(); }, "Play on"); return; }
  if (window.FG && curScreen() === "door_stage" && currentDoor === "focus_games" && window.FG.back()) return;
  clearActiveTimers();
  stopCurrentAnimalAudio();
  closeWordDrawer();
  if (curScreen() === "student_modes") { openConfirmSwitch(); return; }
  if (screenStack.length > 1) {
    screenStack.pop();
    if (curScreen() === "door_stage" && doorHistory.length > 0) {
      currentDoor = doorHistory.pop();
    }
    if (curScreen() === "gate") { activeUserIdx = -1; resetSessionUIState(); }
    renderApp();
  }
};
// Phone "back" button or gesture: behaves like the on-screen Back button and never throws a child out of the app
let gateBackAt = 0;
function armBackGuard(){ try { history.pushState({ aiia: 1 }, ""); } catch(e){} }
window.addEventListener("popstate", () => {
  const open = id => { const el = document.getElementById(id); return el && el.classList.contains("open"); };
  if (open("pinModal")) { armBackGuard(); window.closePinModal(); return; }
  if (open("timeLockModal")) { armBackGuard(); return; }
  if (open("confirmModal")) { armBackGuard(); window.confirmSwitchNo(); return; }
  if (document.getElementById("wordDrawer") && document.getElementById("wordDrawer").classList.contains("open")) { armBackGuard(); window.closeWordDrawer(); return; }
  if (curScreen() === "gate") {
    if (Date.now() - gateBackAt < 2500) { try { history.back(); } catch(e){} return; }
    gateBackAt = Date.now(); armBackGuard(); showToast("Press back again to close AIIA FORCE"); return;
  }
  armBackGuard();
  if (activeUserIdx === 99) window.handleTripleBack();
  else if (curScreen() === "student_modes") openConfirmSwitch();
  else window.goBackInstant();
});

window.goHomeInstant = function(){
  playSfx("tap");
  if (examState && !examState.submitted) { askConfirm("Leave this paper?", "Your answers will be lost.", "Leave", () => { examState = null; window.goHomeInstant(); }); return; }
  if (window.FG && curScreen() === "door_stage" && currentDoor === "focus_games" && window.FG.home(() => window.goHomeInstant())) return;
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

// One small yes/no window for the whole app
let confirmYesCb = null;
function askConfirm(title, msg, yes, onYes, no){
  document.getElementById("confirmTitle").textContent = title;
  document.getElementById("confirmMsg").textContent = msg;
  document.getElementById("confirmYesBtn").textContent = yes || "Yes";
  document.getElementById("confirmNoBtn").textContent = no || "Stay";
  confirmYesCb = onYes;
  document.getElementById("confirmModal").classList.add("open");
}
function openConfirmSwitch(){
  const st = state.students[activeUserIdx];
  if (!st) { goToGate(); return; }
  askConfirm("Switch profile?", "Leave " + st.name + "'s profile and go back to the front page?", "Switch", goToGate);
}
window.confirmSwitchYes = function(){
  document.getElementById("confirmModal").classList.remove("open");
  const cb = confirmYesCb; confirmYesCb = null; if (cb) cb();
};
window.confirmSwitchNo = function(){ document.getElementById("confirmModal").classList.remove("open"); confirmYesCb = null; };

window.handleTripleBack = function(){
  playSfx("tap");
  if (window.sleepyForced && currentDoor === "t_sleepy" && curScreen() === "door_stage") { window.parentOverrideTime("exit"); return; }
  if (curScreen() === "triple_doors") {
    openPinModal("Parent PIN to Exit Triple I Force", state.adminPinHash, () => {
      goToGate();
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
  if (curScreen() === "door_stage" && doorHistory.length) currentDoor = doorHistory.pop(); else doorHistory = [];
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
        showToast("3 wrong PINs — wait 30 seconds", "#DC2626");
        if (!document.getElementById("timeLockModal").classList.contains("open") && !window.sleepyForced) goToGate();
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
  return String(text || "").split(/(\s+)/).map(tok => {
    const clean = tok.toLowerCase().replace(/[^a-z]/g, "");
    if (!clean) return escapeHtml(tok);
    const hit = findWord(clean), has = !!hit && !!hit.en; // a dotted line: the word has a full explanation
    return `<span class="tap-word ${has?'has-def':''}" onclick="openWordDrawer('${clean}','${escapeJs(tok.trim())}')">${escapeHtml(tok)}</span>`;
  }).join("");
}

window.openWordDrawer = function(clean, raw, again){
  const dr = document.getElementById("wordDrawer");
  if (!dr) return;
  const hit = findWord(clean), shown = raw.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, "") || raw;
  if (!again) {
    say(hit && hit.audio && hit.w === clean ? hit.audio : "none", shown, 0.88, 1.0);
    if (!v9Lex) ensureLexicon().then(() => { if (dr.classList.contains("open") && dr.dataset.word === clean) window.openWordDrawer(clean, raw, true); }).catch(() => {});
  }
  dr.dataset.word = clean;
  const showSi = state.settings.bilingualSinhala && activeUserIdx !== 99, useful = hit && (hit.en || (showSi && hit.si));
  dr.innerHTML = `
    <div class="wd-inner">
      <div>
        <strong class="wd-word">${escapeHtml(shown)}</strong>
        ${useful && hit.w !== clean ? `<span class="muted wd-from">from: ${escapeHtml(hit.w)}</span>` : ""}
        ${useful && showSi && hit.si ? `<span class="si-badge">${escapeHtml(hit.si)}</span>` : ""}
        <div class="wd-def">${useful ? escapeHtml(hit.en) : "Listen and say it aloud. This word has no meaning in the app yet."}</div>
      </div>
      <div class="wd-acts">
        ${useful ? `<button class="opt-btn active" onclick="saveVocabWord('${escapeJs(hit.w)}','${escapeJs(hit.en)}','${escapeJs(hit.si)}')">${state.settings.hideXpForKids !== false ? "⭐ Save to Vault" : "⭐ Save (+5 XP)"}</button>` : ""}
        <button class="opt-btn" aria-label="Close" onclick="closeWordDrawer()">✕</button>
      </div>
    </div>`;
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
    showToast("Saved '" + w + "' to Word Vault!" + xpNote(5), "#059669");
  } else showToast("Already in Word Bank!", "#334155");
};

// =========================================================================
// 8. TWO-WAY LIVE CLOUD SYNC (PUSH + PULL + TIMESTAMP MERGE)
// =========================================================================
function enqueueSync(type, payload){
  state.syncQueue.push({ ts: new Date().toISOString(), user: activeUserIdx>=0&&activeUserIdx<4 ? state.students[activeUserIdx].id : "TRIPLE_I", type, payload });
  if (state.syncQueue.length > 200) state.syncQueue = state.syncQueue.slice(-200);
  if (!(state.settings.sheetsUrl || "").trim()) state.syncQueue = state.syncQueue.slice(-50);
  saveState();
  clearTimeout(window.aiiaPushTimer);
  window.aiiaPushTimer = setTimeout(() => pushCloudSync(false), 1500);
}

let syncInFlight = false;
const FAMILY_SETTINGS = ["bilingualSinhala","readAloud","doublePoints","g5Handicap","hideXpForKids","examSeason","packsOff","lexUnlockAll","questGoal","questReward","calendar","mutedClips","week","gateGames","gameMin","termMode","readFirst","showLater"];
// Call after a parent changes something the whole family shares
function touchFamily(){ state.settings.familyAt = Date.now(); }

function applyCloudMeta(data){
  if (!data || typeof data !== "object") return;
  if (Array.isArray(data.students)) mergeCloudStudents(data.students);
  if (Array.isArray(data.customQs)) mergeCustomQs(data.customQs);
  if (Array.isArray(data.hostSessions)) {
    const hm = {};
    (state.hostSessions || []).concat(data.hostSessions).forEach(h => { if (h && h.id) hm[h.id] = h; });
    state.hostSessions = Object.values(hm).sort((a, b) => String(a.id) < String(b.id) ? -1 : 1).slice(-100);
  }
  if (typeof data.tripleStars === "number") { if (window.AIIA_TRIPLE) window.AIIA_TRIPLE.count(); state.tripleStars = Math.max(state.tripleStars || 0, data.tripleStars); state.tripleMark = state.tripleStars; }
  ["tripleKids", "tripleStick"].forEach(k => { if (Array.isArray(data[k])) { const own = Array.isArray(state[k]) ? state[k] : [0, 0, 0]; state[k] = own.map((v, i) => Math.max(Number(v || 0), Number(data[k][i] || 0))); } });
  // Shared family settings and the admin PIN hash: the newest change wins on every tablet
  const cs = data.settings || {};
  if (Number(cs.familyAt || 0) > Number(state.settings.familyAt || 0)) {
    FAMILY_SETTINGS.forEach(k => { if (cs[k] !== undefined) state.settings[k] = cs[k]; });
    state.settings.familyAt = Number(cs.familyAt);
  }
  if (isPinHash(data.adminPinHash) && Number(data.adminPinAt || 0) > Number(state.adminPinAt || 0)) {
    state.adminPinHash = data.adminPinHash; state.adminPinAt = Number(data.adminPinAt);
  }
}

// What leaves the tablet: progress only. The sync token, web app URL, queue and device settings stay here.
function cloudState(){
  const s = {}; FAMILY_SETTINGS.concat(["familyAt"]).forEach(k => { s[k] = state.settings[k]; });
  return { version: state.version, students: state.students.map(st => { const c = Object.assign({}, st); delete c.pin; return c; }), settings: s,
    customQs: state.customQs, hostSessions: state.hostSessions, tripleStars: state.tripleStars, tripleKids: state.tripleKids || [0, 0, 0], tripleStick: state.tripleStick || [0, 0, 0], adminPinHash: state.adminPinHash, adminPinAt: state.adminPinAt || 0 };
}
function syncPost(body){
  return fetch((state.settings.sheetsUrl || "").trim(), {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(Object.assign({ app: "AIIA_FORCE", version: window.AIIA_CONFIG.version, token: (state.settings.syncToken || "").trim() }, body))
  }).then(r => r.text()).then(t => {
    try { return JSON.parse(t); } catch(e){ return { ok: false, error: "The link did not answer with data. In Apps Script choose Deploy, then Web app, access: Anyone." }; }
  });
}
function syncProblem(manual, msg){ state.syncError = msg; saveState(); updateSyncPill(); if (manual) showToast(msg, "#B45309"); return false; }
function syncDone(){ state.syncError = ""; state.lastSync = todayStr() + " " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); }

function pushCloudSync(manual){
  if (!(state.settings.sheetsUrl || "").trim()) { if (manual) showToast("Cloud sync is not set up yet", "#B45309"); return Promise.resolve(false); }
  if (!navigator.onLine) { if (manual) showToast("Offline: " + state.syncQueue.length + " waiting for Wi-Fi", "#334155"); return Promise.resolve(false); }
  if (syncInFlight) return Promise.resolve(false);
  syncInFlight = true;
  const batch = state.syncQueue.slice();
  return syncPost({ action: "push", device: navigator.platform || "Web", state: cloudState(), batch }).then(res => {
    if (!res || !res.ok) return syncProblem(manual, "Sync: " + ((res && res.error) || "no answer"));
    // Remove only what was in this batch (keep anything added while it was travelling)
    state.syncQueue = state.syncQueue.filter(x => !batch.includes(x));
    if (res.state) applyCloudMeta(res.state);
    syncDone(); saveState(); updateSyncPill();
    if (manual) showToast("Cloud sync complete", "#059669");
    return true;
  }).catch(() => syncProblem(manual, "Sync could not reach Google. It will try again.")).finally(() => { syncInFlight = false; });
}

function pullCloudSync(manual){
  if (!(state.settings.sheetsUrl || "").trim() || !navigator.onLine) return Promise.resolve(false);
  return syncPost({ action: "pull" }).then(data => {
    if (!data || !data.ok) return syncProblem(manual, "Sync: " + ((data && data.error) || "no answer"));
    if (Array.isArray(data.students)) applyCloudMeta(data);
    syncDone(); saveState(); updateSyncPill();
    if (manual) { showToast("Latest progress loaded", "#059669"); renderApp(); }
    return true;
  }).catch(() => syncProblem(manual, "Sync could not reach Google. It will try again."));
}

// One link connects a tablet: ...#sync=<address and token>. The parent PIN is needed before anything is saved.
function readSetupLink(){
  const m = /[#&]sync=([A-Za-z0-9_-]+)/.exec(window.location.hash || "");
  if (!m) return;
  try { history.replaceState(history.state, "", window.location.pathname + window.location.search); } catch(e){}
  if (window.useSetupCode) window.useSetupCode(m[1]);
}
window.useSetupCode = function(code){
  let o = null;
  try { o = JSON.parse(decodeURIComponent(escape(atob(String(code).trim().replace(/^.*[#&]sync=/, "").replace(/-/g, "+").replace(/_/g, "/"))))); } catch(e){}
  if (!o || !/^https:\/\/script\.google\.com\//.test(o.u || "") || String(o.t || "").length < 8) { showToast("This setup link is not complete. Copy it again.", "#DC2626"); return; }
  openPinModal("Parent PIN to connect this tablet", state.adminPinHash, () => {
    state.settings.sheetsUrl = o.u; state.settings.syncToken = o.t; saveState();
    pullCloudSync(false).then(ok => ok && pushCloudSync(false)).then(() => { showToast(state.syncError ? state.syncError : "This tablet is connected", state.syncError ? "#B45309" : "#059669"); renderApp(); });
  });
};

// set by a parent: the latest parent change wins, not the latest use of the app
const PARENT_FIELDS = ["grade", "door", "pinHash", "mission", "reward", "rewardGoal", "langMode", "timeLimitMin", "gate", "gradeHistory"];
function mergeFocus(a, b){
  if (!a || !b) return a || b;
  const o = { b: {}, h: {}, n: Math.max(Number(a.n || 0), Number(b.n || 0)) }, ab = a.b || {}, bb = b.b || {}, ah = a.h || {}, bh = b.h || {};
  new Set(Object.keys(ab).concat(Object.keys(bb))).forEach(k => { const x = ab[k], y = bb[k]; o.b[k] = typeof x !== "number" ? y : typeof y !== "number" ? x : k.indexOf("t_") === 0 ? Math.min(x, y) : Math.max(x, y); });
  new Set(Object.keys(ah).concat(Object.keys(bh))).forEach(k => { const m = {}; (ah[k] || []).concat(bh[k] || []).forEach(x => { if (Array.isArray(x)) m[x[0]] = x; }); o.h[k] = Object.keys(m).sort((x, y) => x - y).map(t => m[t]).slice(-8); });
  return o;
}
const moreOf = (x, y, f) => { const a = f(x), b = f(y); return a !== b ? (a > b ? x : y) : JSON.stringify(x || "") >= JSON.stringify(y || "") ? x : y; }; // the same choice on every tablet
function mergeStudent(local, c){
  const base = (c.updatedAt || 0) > (local.updatedAt || 0) ? Object.assign({}, local, c) : Object.assign({}, c, local);
  base.id = local.id;
  const lp = Number(local.cfgAt || 0), cp = Number(c.cfgAt || 0), parent = cp > lp ? c : local;
  if (lp !== cp) PARENT_FIELDS.forEach(k => { if (parent[k] !== undefined) base[k] = parent[k]; });
  base.cfgAt = Math.max(lp, cp);
  const L = k => local[k] || {}, C = k => c[k] || {};
  ["seenIds", "duaDone", "seals", "mindDone"].forEach(k => { base[k] = Object.assign({}, L(k), C(k)); });
  // unit marks: the latest tap on each unit wins, so "not finished" is not undone by an old copy
  base.completedUnits = {}; base.flaggedUnits = {}; base.unitClock = {};
  new Set([].concat(Object.keys(L("completedUnits")), Object.keys(C("completedUnits")), Object.keys(L("flaggedUnits")), Object.keys(C("flaggedUnits")), Object.keys(L("unitClock")), Object.keys(C("unitClock")))).forEach(u => {
    const lt = Number(L("unitClock")[u] || 0), ct = Number(C("unitClock")[u] || 0);
    const both = lt === ct, from = lt > ct ? local : c;
    const val = k => both ? (L(k)[u] || C(k)[u]) : (from[k] || {})[u];
    const d = val("completedUnits"), f = val("flaggedUnits");
    if (d) base.completedUnits[u] = d;
    if (f) base.flaggedUnits[u] = f;
    if (Math.max(lt, ct)) base.unitClock[u] = Math.max(lt, ct);
  });
  // mistakes: +time = still wrong, -time = repaired; the latest event wins
  const mc = {}; const lm = new Set(local.mistakes || []), cm = new Set(c.mistakes || []);
  new Set([].concat([...lm], [...cm], Object.keys(L("mistakeClock")), Object.keys(C("mistakeClock")))).forEach(q => {
    const a = Number(L("mistakeClock")[q] || (lm.has(q) ? 1 : 0)), b = Number(C("mistakeClock")[q] || (cm.has(q) ? 1 : 0));
    mc[q] = Math.abs(a) === Math.abs(b) ? Math.max(a, b) : Math.abs(a) > Math.abs(b) ? a : b;
  });
  base.mistakes = Object.keys(mc).filter(q => mc[q] > 0).slice(-200);
  base.mistakeClock = {}; Object.keys(mc).filter(q => Math.abs(mc[q]) > 1).sort((x, y) => Math.abs(mc[y]) - Math.abs(mc[x])).slice(0, 400).forEach(q => { base.mistakeClock[q] = mc[q]; });
  const vb = Object.assign({}, L("vocabBoxes"));
  Object.keys(C("vocabBoxes")).forEach(k => { vb[k] = Math.max(Number(vb[k] || 1), Number(C("vocabBoxes")[k] || 1)); });
  base.vocabBoxes = vb;
  base.vocabDue = Object.assign({}, L("vocabDue")); Object.keys(C("vocabDue")).forEach(k => { base.vocabDue[k] = Math.max(Number(base.vocabDue[k] || 0), Number(C("vocabDue")[k] || 0)); });
  const tq = {}; (local.trustQueue || []).concat(c.trustQueue || []).forEach(t => { if (t && t.uid && base.completedUnits[t.uid] && !base.seals[t.uid]) tq[t.uid] = t; }); base.trustQueue = Object.values(tq);
  const gd = {}; (local.goodDeeds || []).concat(c.goodDeeds || []).forEach(g => { if (g && g.id) gd[g.id] = g; }); base.goodDeeds = Object.values(gd).slice(-120);
  ["readLog", "examLog"].forEach(k => { const m = {}; (local[k] || []).concat(c[k] || []).forEach(x => { if (x && x.id) m[x.id] = x; }); base[k] = Object.values(m).sort((a, b) => String(a.id) < String(b.id) ? -1 : 1).slice(-60); });
  base.savedWords = dedupeSavedWords((local.savedWords || []).concat(c.savedWords || []));
  base.badges = Array.from(new Set((local.badges || []).concat(c.badges || [])));
  base.dailyDates = Array.from(new Set((local.dailyDates || []).concat(c.dailyDates || []))).sort();
  base.missionsDone = Math.max(Number(local.missionsDone || 0), Number(c.missionsDone || 0));
  if (local.focus || c.focus) base.focus = mergeFocus(local.focus, c.focus);
  // v9.3.0: parts that were read (all of them), order of the questions (the longer list), planned revision (the later one), days (every tablet for itself)
  base.famDays = Array.from(new Set((local.famDays || []).concat(c.famDays || []))).sort().slice(-120);
  base.read = {}; new Set(Object.keys(L("read")).concat(Object.keys(C("read")))).forEach(u => { base.read[u] = Number(L("read")[u] || 0) | Number(C("read")[u] || 0); });
  base.asked = {}; new Set(Object.keys(L("asked")).concat(Object.keys(C("asked")))).forEach(u => { const x = L("asked")[u] || [], y = C("asked")[u] || []; base.asked[u] = moreOf(x, y, v => Array.isArray(v) ? v.length : -1); });
  base.rev = {}; new Set(Object.keys(L("rev")).concat(Object.keys(C("rev")))).forEach(u => { const x = L("rev")[u], y = C("rev")[u]; base.rev[u] = moreOf(x, y, v => Array.isArray(v) ? Number(v[2] || 0) : -1); });
  base.days = {}; new Set(Object.keys(L("days")).concat(Object.keys(C("days")))).forEach(d => { const x = L("days")[d] || {}, y = C("days")[d] || {}, sum = a => Array.isArray(a) ? Number(a[0] || 0) + Number(a[2] || 0) + Number(a[4] || 0) : -1; base.days[d] = Object.assign({}, x); Object.keys(y).forEach(k => { base.days[d][k] = moreOf(x[k], y[k], sum); }); });
  // minutes on the same day: the larger count, so changing tablets does not give extra time
  if (local.usedDate === c.usedDate) { base.usedMinToday = Math.max(Number(local.usedMinToday || 0), Number(c.usedMinToday || 0)); base.extraMinToday = Math.max(Number(local.extraMinToday || 0), Number(c.extraMinToday || 0)); }
  // one tablet has already moved the child to another grade: that grade's marks count, the older marks go to its history
  if (local.grade && c.grade && local.grade !== c.grade) {
    const now = base.grade === c.grade ? c : local, before = now === c ? local : c;
    ["completedUnits", "flaggedUnits", "unitClock", "mistakeClock", "rev"].forEach(k => { base[k] = Object.assign({}, now[k]); });
    base.mistakes = (now.mistakes || []).slice(); base.trustQueue = (now.trustQueue || []).filter(t => t && t.uid && base.completedUnits[t.uid] && !base.seals[t.uid]);
    base.missionDay = now.missionDay || null; base.currentTerm = now.currentTerm || 1;
    base.gradeHistory = (now.gradeHistory || []).map(h => h.g === before.grade ? Object.assign({}, h, { done: Object.assign({}, before.completedUnits, h.done) }) : h);
  }
  Object.keys(base.rev).forEach(u => { if (!base.completedUnits[u] && !(base.seals || {})[u]) delete base.rev[u]; });
  delete base.pin;
  return base;
}
function mergeCloudStudents(cloudList){
  const byId = new Map();
  (Array.isArray(cloudList) ? cloudList : []).forEach(c => { if (c && c.id) byId.set(c.id, c); });
  const merged = state.students.map(local => byId.has(local.id) ? mergeStudent(local, byId.get(local.id)) : local);
  state.students = normalizeState(Object.assign({}, state, { students: merged })).students;
}

function mergeCustomQs(cloudQs){
  const map = {};
  (state.customQs || []).concat(cloudQs || []).forEach(q => { if (q && q.id) { const p = map[q.id]; map[q.id] = p && p.deleted ? p : q; } });
  state.customQs = Object.values(map);
}

window.addEventListener("online", () => { updateSyncPill(); pullCloudSync(false).finally(() => pushCloudSync(false)); });
window.addEventListener("offline", updateSyncPill);
function updateSyncPill(){
  const el = document.getElementById("syncPill");
  if (!el) return;
  const on = navigator.onLine, q = state.syncQueue.length;
  const linked = !!(state.settings.sheetsUrl || "").trim();
  el.textContent = !linked ? (on ? "Saved on this tablet" : "Offline • saved here") : state.syncError ? "Sync needs a look" : on ? (q ? "Syncing " + q : "Synced") : ("Offline • " + q + " waiting");
  el.className = "sync-pill " + (on && !state.syncError ? "online" : "offline");
}

// =========================================================================
// 9. PER-STUDENT PROGRESS & BADGES
// =========================================================================
// XP exists for parents only. With "Zero-XP" on (default), children never see points.
function xpNote(n){ return state.settings.hideXpForKids !== false ? "" : " +" + n + " XP"; }
function recordStudentAnswer(sIdx, q, isCorrect, ms){
  if (sIdx < 0 || sIdx > 3) return;
  const st = state.students[sIdx];
  logDay(st, { q: 1, r: isCorrect, id: q[0] });
  st.total++; st.totalMs += Math.min(ms || 4000, 45000);
  const tp = q[2] || "General";
  if (!st.topicStats[tp]) st.topicStats[tp] = { c:0, t:0 };
  st.topicStats[tp].t++;
  if (isCorrect) {
    st.correct++; st.topicStats[tp].c++; st.streak++;
    st.xp += state.settings.doublePoints ? 20 : 10;
    if (st.mistakes.includes(q[0])) { st.mistakes = st.mistakes.filter(id => id !== q[0]); st.mistakeClock[q[0]] = -Date.now(); }
  } else {
    st.streak = 0;
    if (!st.mistakes.includes(q[0])) st.mistakes.push(q[0]);
    st.mistakeClock[q[0]] = Date.now();
  }
  st.updatedAt = Date.now();
  checkBadges(st);
  saveState();
}
// Generated puzzles have no fixed text, so they count for the parent statistics but not for the mistake clinic
function recordGenerated(sIdx, topic, ok){
  const st = state.students[sIdx]; if (!st) return;
  logDay(st, { q: 1, r: ok, id: topic === "Endless maths" ? "gym:" : "" });
  if (!st.topicStats[topic]) st.topicStats[topic] = { c:0, t:0 };
  st.total++; st.topicStats[topic].t++;
  if (ok) { st.correct++; st.topicStats[topic].c++; st.streak++; st.xp += 10; } else st.streak = 0;
  st.updatedAt = Date.now(); checkBadges(st); saveState();
}
function checkBadges(st){
  const g = id => { if (!st.badges.includes(id)) st.badges.push(id); };
  if (st.correct >= 10 || st.xp >= 100) g("xp_100");
  if (st.correct >= 50 || st.xp >= 500) g("xp_500");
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
  if (window.FG && window.FG.live()) { updateSyncPill(); return; } // a live game draws itself; a sync in the background must not stop it
  const sc = curScreen();
  if (sc === "gate") renderThreeDoorGate(root);
  else if (sc === "grade_select") renderGradeStudentSelect(root);
  else if (sc === "student_modes") window.renderV9StudentHome(root);
  else if (sc === "triple_doors") renderTripleIDoors(root);
  else if (sc === "triple_sub") renderTripleSubDoors(root);
  else if (sc === "door_stage") renderDoorStage(root);
  updateSyncPill();
  if (sc !== "gate") enforceScreenTimeSoon();
}
let enforceTimer = null;
function enforceScreenTimeSoon(){ clearTimeout(enforceTimer); enforceTimer = setTimeout(enforceScreenTime, 50); }

// -------------------------------------------------------------------------
// SCREEN 1: 3-DOOR MAIN ENTRY GATE (WITH TODDLER-SAFE 2s HOLD ON VAULTS)
// -------------------------------------------------------------------------
let holdTimer = null, holdTriggered = false;

// Each big-kid door belongs to two children and shows their real grade, also after a promotion
function doorInfo(door){
  const kids = state.students.filter(s => s.door === door);
  const grades = Array.from(new Set(kids.map(s => s.grade))).sort();
  return { kids, names: kids.map(s => s.name).join(" & "), label: "Grade " + (grades.length ? grades.join(" / ") : door) };
}
function renderThreeDoorGate(root){
  const d7 = doorInfo(7), d5 = doorInfo(5);
  root.innerHTML = `
    <div class="gate-wrap orient-bg">
      <header class="top-bar">
        <div class="brand">
          <span class="brand-logo">⚡</span>
          <div>
            <h1>AIIA FORCE <span class="ver">v${window.AIIA_CONFIG.version}</span></h1>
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
              <span class="vault-tag">DOOR 1 • ${escapeHtml(d7.names)}</span>
              <h3>📘 ${escapeHtml(d7.label)} Force</h3>
              <p>School subjects, English, smart mind, Islam and exams</p>
              <div class="vault-lock">🔒 Press &amp; Hold 2s (Big Kids Only)</div>
            </div>
          </button>

          <button class="study-vault vault-g5" oncontextmenu="return false"
            onpointerdown="startVaultHold(5,this,event)" onpointerup="cancelVaultHold(this)" onpointerleave="cancelVaultHold(this)" onpointercancel="cancelVaultHold(this)">
            <div class="vault-prog"></div>
            <div class="vault-inner">
              <span class="vault-tag">DOOR 2 • ${escapeHtml(d5.names)}</span>
              <h3>🎓 ${escapeHtml(d5.label)} Force</h3>
              <p>${d5.label === "Grade 5" ? "School subjects and scholarship practice in Sinhala" : "School subjects, English, smart mind, Islam and exams"}</p>
              <div class="vault-lock">🔒 Press &amp; Hold 2s (Big Kids Only)</div>
            </div>
          </button>
          ${state.settings.gateGames !== false ? `<button class="gate-games" onclick="openFamilyGames()"><span class="gg-ic">🎯</span><span><b>Family games</b><small>One to eight players • tap 1 to 25, pairs, fast finger and more</small></span></button>` : ""}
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
  }, 2000);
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
  Promise.all([loadAudioPack("triple_i"), loadAudioPack("real_sounds")]).then(() => { if (activeUserIdx === 99 && curScreen() === "triple_doors") say("sy_welcome", "Welcome to Triple I Force! Choose a door to learn!", 0.9, 1.12); });
  renderApp();
};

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
  const list = state.students.map((st, idx) => ({ st, idx })).filter(x => x.st.door === activeGradeDoor);
  const info = doorInfo(activeGradeDoor);
  root.innerHTML = `
    <div class="fs-stage orient-bg">
      <div class="stage-bar">
        <button class="btn-back" onclick="goBackInstant()">⬅ Back</button>
        <h2 class="stage-title">${activeGradeDoor === 7 ? "📘" : "🎓"} ${escapeHtml(info.label)} Force (${escapeHtml(info.names)})</h2>
        <button class="btn-back" onclick="goHomeInstant()">🏠 Home</button>
      </div>
      <div class="setup-body">
        <p class="muted" style="text-align:center;margin-bottom:16px">Select your profile and enter your personal 4-digit PIN.</p>
        <div class="two-student-grid">
          ${list.map(({st, idx}) => {
            const sealCnt = Object.keys(st.seals || {}).length;
            return `
              <button class="login-card" style="background:${st.bg}" onclick="loginStudent(${idx})">
                <div class="lc-badge">GRADE ${st.grade}</div>
                <div class="lc-avatar">${st.name}</div>
                <div class="lc-name">${st.name}</div>
                <div class="lc-meta">🏅 ${sealCnt} ${sealCnt === 1 ? "seal" : "seals"} • 📅 ${st.dailyDates.length} ${st.dailyDates.length === 1 ? "day" : "days"}</div>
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
  mixSeed = Math.floor(Math.random() * 9973);
  playSfx("pop");
  if (curScreen() === "door_stage") { if (currentDoor === id) { renderApp(); return; } if (currentDoor) doorHistory.push(currentDoor); }
  currentDoor = id;
  if (id === "written_papers") { activePaperObj = null; paperAnswers = false; } // the door opens with the list
  if (state.settings.autoFullscreen) window.toggleManualFullscreen();
  pushScreen("door_stage");
};

// -------------------------------------------------------------------------
// SCREEN 5: TRIPLE I FORCE — 3 CLEAN GIRLS' WORLD DOORS (ZERO STICKERS!)
// -------------------------------------------------------------------------
function renderTripleIDoors(root){
  const mainDoors = [
    { id:"booklets", photo:"sun", title:"Spoken English Booklets", sub:"Tap the photos • Listen and speak", badge:"LITTLE TALKERS • 3–4", col:"linear-gradient(135deg,#FB7185,#FDBA74)" },
    { id:"worlds", photo:"jungle_scene", title:"Explore Real Worlds", sub:"6 photo worlds • Names and sounds", badge:"LITTLE TALKERS • 3–4", col:"linear-gradient(135deg,#A78BFA,#F472B6)" },
    { id:"studio", photo:"parrot", title:"Learn & Music Studio", sub:"ABC tracing • Puzzles • Cards • Xylophone", badge:"EVERYONE", col:"linear-gradient(135deg,#34D399,#60A5FA)" },
    { id:"phonics_direct", photo:"book", title:"Phonics & Early Readers", sub:"Sounds, blending and first little books", badge:"PHONICS • 5–6", col:"linear-gradient(135deg,#F59E0B,#FB7185)" }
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
      ${window.tripleStrip()}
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
    items = (window.AIIA_CONTENT.booklets || []).map(b => ({ id:"tb_" + b.id, photo:b.cover, title:b.title, sub:b.pages.length + " photo pages to listen and say", badge:"LISTEN & SPEAK" }));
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
      { id:"t_trace", photo:"parrot", title:"Write with your Finger", sub:"ABC, abc, 123 and shapes", badge:"WRITE" },
      { id:"t_small", photo:"book", title:"Small Letters", sub:"Find the small letter", badge:"abc" },
      { id:"t_cards", photo:"elephant", title:"Real Photo Word Cards", sub:"Word, sound and sentence", badge:"CARDS" },
      { id:"t_puzzle", photo:"lion", title:"4-Piece Photo Puzzles", sub:"Real Animal Puzzles + Peek", badge:"PUZZLE" },
      { id:"t_balloons", photo:"peacock", title:"Balloon Pop Phonics", sub:"Pop ABC Letters, 123 & Colors", badge:"PHONICS" },
      { id:"t_phone", photo:"dog", title:"Animal Phone & Xylophone", sub:"Call the animals and play music", badge:"MUSIC" },
      { id:"t_soundquiz", photo:"cow", title:"Listen & Match Quiz", sub:"Hear a sound, tap the photo", badge:"LISTEN" },
      { id:"t_numbers", photo:"starfish", title:"Find the Numbers", sub:"Tap 1, 2, 3 in order", badge:"123" }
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
  const student = activeUserIdx >= 0 && activeUserIdx < 4;
  // Admin and Host open only from the parent PIN; student doors open only for a signed-in student
  const table = {
    syllabus_hub: r => renderSyllabusHub(r, "all"), g5_subjects: r => renderSyllabusHub(r, "subjects"), g5_scholarship: r => renderSyllabusHub(r, "scholarship"),
    daily_warmup: renderDailyWarmup, shafii_hub: renderShafiiHub,
    weak_clinic: r => { clinicTopicForce = ""; clinicTitle = "🩺 Mistake Clinic"; renderWeakClinic(r); }, quick_practice: renderWeakClinic, mistake_sheet: renderMistakeReviewSheet,
    sports_hub: renderSportsHub, vocab_bank: renderVocabBank, deeds_jar: renderDeedsJar,
    quiz_arena: renderQuizSetup, exam_sim: renderExamSetup, written_papers: renderWrittenPapers, trophies: renderTrophiesDoor,
    t_cards: renderTripleCards, t_puzzle: renderTriplePuzzle, t_balloons: renderTripleBalloons, t_phone: renderTriplePhoneXylo, t_soundquiz: renderTripleSoundQuiz
  };
  if (table[d]) table[d](root);
  else if (d.indexOf("game_") === 0) renderSingleGame(root, d.slice(5));
  else if (d.indexOf("tb_") === 0) renderSpokenBooklet(root, d.slice(3));
  else if (d.indexOf("tw_") === 0) renderTripleWorld(root, d.slice(3));
  else if (window.AIIA_DOORS && window.AIIA_DOORS[d]) window.AIIA_DOORS[d](root, student);
  else { screenStack = student ? ["gate", "student_modes"] : activeUserIdx === 99 ? ["gate", "triple_doors"] : ["gate"]; renderApp(); }
}

// =========================================================================
// 12. BUG-01 FIXED: DAILY 5-MIN WARM-UP (FULL ENGLISH WORD + AUDIO + EN + SI)
// =========================================================================
function renderDailyWarmup(root){
  const st = state.students[activeUserIdx] || state.students[0];
  const fcs = window.AIIA_CONTENT.flashcards || [];
  const dayNum = dayNumber();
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
            ${doneToday ? "✅ Done today. Practise 5 more questions" : "🚀 I learned these. Start 5 quick questions" + xpNote(25)}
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
        <div style="font-weight:800;font-size:1.1rem">${["SubhanAllah","Alhamdulillah","Allahu Akbar"][Math.min(2, Math.floor((state.tasbihCount || 0) / 33))]}</div>
        <div class="tasbih-num">${(state.tasbihCount || 0) >= 99 ? "99 ✓" : (state.tasbihCount || 0) % 33 + " / 33"}</div>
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
  state.tasbihCount = (state.tasbihCount || 0) >= 99 ? 1 : (state.tasbihCount || 0) + 1;
  if (state.tasbihCount % 33 === 0) { playSfx("ok"); haptic(60); showToast(state.tasbihCount === 99 ? "All three complete. MashaAllah!" : "33 complete. Now the next one.", "#059669"); }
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
  const availQs = getAllQuestions().filter(q => strictG === "cross" ? (q[2].indexOf("G5")!==0 && q[2].indexOf("G7")!==0 && q[2].indexOf("Scholarship")<0) : (q[1] === strictG || q[1] === 0));
  const topics = ["ALL"].concat(Array.from(new Set(availQs.map(q => q[2]))).sort());
  if (!topics.includes(arenaCfg.topic)) arenaCfg.topic = "ALL";
  const mate = state.students.find(x => x.grade === st.grade && x.id !== st.id);

  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("⚔️ Quiz Arena", `<span class="pill-info">${availQs.length} questions</span>`)}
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
  if (!qs.length) { showToast("No questions for this topic yet", "#B45309"); return; }
  arenaState = { qs, idx: 0, players, timeLeft: arenaCfg.timer, qStartMs: Date.now(), shuffledOpts: [], missed: [], live: true };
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
    if (arenaState.timeLeft <= 0) {
      clearInterval(iv);
      const late = arenaState.players.filter(p => !p.answered);
      if (late.length && !arenaState.missed.includes(q)) arenaState.missed.push(q);
      late.forEach(p => { p.answered = true; p.lastResult = "⏱ " + q[4][0]; });
      renderArenaBoard();
      arenaNextTimer = setTimeout(() => { arenaNextTimer = null; arenaState.idx++; loadArenaQuestion(); }, 1800);
    }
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
  });
  const bar = `<div class="arena-bar"><button class="opt-btn" onclick="goBackInstant()">⬅ Exit</button><span>Question ${arenaState.idx + 1} of ${arenaState.qs.length}</span></div>`;
  const rows = n === 1 ? [[], panels] : [panels.slice(0, n / 2), panels.slice(n / 2)];
  root.innerHTML = `<div class="arena-shell ${gridClass}">${rows[0].length ? `<div class="arena-grid">${rows[0].join("")}</div>` : ""}${bar}<div class="arena-grid">${rows[1].join("")}</div></div>`;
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
  arenaState.live = false;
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
  if (examState && !examState.submitted) { runExam(); return; }
  const st = state.students[activeUserIdx] || state.students[0];
  const isG5 = st.grade === 5;
  const fullPapers = isG5 ? [
    { c:25, m:20, t:"ALL", title:"📗 Grade 5 mixed practice (English)", sub:"25 questions • 20 minutes • school subjects" }
  ] : [
    { c:40, m:30, t:"ALL", title:"📘 Grade " + st.grade + " mixed test", sub:"40 questions • 30 minutes" }
  ].concat(st.grade === 7 ? [{ c:20, m:15, t:"Science and Geography", title:"🔬 Science and Geography paper", sub:"20 questions • 15 minutes • from the school books" }] : []);
  const mocks = [
    { c:15, m:12, t:"Maths Challenge", title:"🔢 Maths Mock" },
    { c:15, m:12, t:"English Vocab", title:"📚 English Mock" },
    { c:15, m:12, t:"Islamic & Values", title:"🕌 Islamic Mock" },
    { c:15, m:12, t:isG5 ? "Environment" : "English Grammar", title:isG5 ? "🌿 Environment Mock" : "✍️ Grammar Mock" }
  ];

  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("📝 Grade " + st.grade + " Exam Simulator")}
      <div class="setup-body">
        <div class="setup-card">
          <h3>Full Timed Papers (Grade ${st.grade} Only)</h3>
          <div class="compact-stack">
            ${isG5 ? `<button class="compact-exam-card" style="border-left:5px solid #F59E0B" onclick="openDoor('v91_paper1')"><strong>🏅 ශිෂ්‍යත්ව විභාගය: I පත්‍රය (පුහුණු)</strong><span>ප්‍රශ්න 40 • මිනිත්තු 60 • සිංහල මාධ්‍යය</span></button>` : ""}
            <button class="compact-exam-card" style="border-left:5px solid #10B981" onclick="openDoor('v91_packtest')"><strong>📘 Term ${termNow()} textbook test</strong><span>20 questions from your own units • 25 minutes</span></button>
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
  if (!qs.length) { showToast("No questions for this paper yet", "#B45309"); return; }
  beginExam(qs, mins, label, {});
};
// items: [{ q: tuple, opts: [{txt, svg?, isCorrect}], svg?, gen? }]   o: { si, topicLabel, onDone }
function beginExam(items, mins, label, o){
  examState = { label, items: items.map(it => Object.assign({ chosen: -1, flagged: false }, it)), idx: 0, endAt: Date.now() + mins * 60000, submitted: false, si: !!(o && o.si), onDone: o && o.onDone };
  runExam();
}
function examSecLeft(){ return Math.max(0, Math.round((examState.endAt - Date.now()) / 1000)); }
function runExam(){
  clearActiveTimers();
  renderExamRunner();
  const iv = setInterval(() => {
    if (!examState || examState.submitted) { clearInterval(iv); return; }
    const el = document.getElementById("examClock");
    if (el) el.textContent = formatMMSS(examSecLeft());
    if (examSecLeft() <= 0) { clearInterval(iv); window.submitExam(true); }
  }, 1000);
  activeIntervals.push(iv);
}

function renderExamRunner(){
  const root = document.getElementById("appRoot");
  const cur = examState.items[examState.idx];
  const ansCnt = examState.items.filter(x => x.chosen >= 0).length;
  const T = examState.si ? { submit: "අවසන්", flag: "ලකුණු කරන්න", flagged: "ලකුණු කළා", prev: "පෙර", next: "ඊළඟ", grid: "ප්‍රශ්න අංක" } : { submit: "Submit", flag: "Flag", flagged: "Flagged", prev: "Prev", next: "Next", grid: "Question Jump Grid" };
  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("📝 " + examState.label, `<span id="examClock" class="pill-warn">${formatMMSS(examSecLeft())}</span><button class="btn-submit-exam" onclick="submitExam()">${T.submit} (${ansCnt}/${examState.items.length})</button>`)}
      <div class="exam-layout">
        <div class="exam-main">
          <div class="exam-q-head">
            <span class="pill-info">${examState.idx+1} / ${examState.items.length}${examState.si ? "" : " • " + escapeHtml(cur.q[2])}</span>
            <button class="opt-btn ${cur.flagged?'active':''}" onclick="toggleExamFlag()">${cur.flagged ? "🚩 " + T.flagged : "🏳 " + T.flag}</button>
          </div>
          <h3 class="exam-stem">${escapeHtml(cur.q[3])}</h3>
          ${cur.svg ? `<div class="iq-fig">${cur.svg}</div>` : ""}
          <div class="exam-opts ${cur.opts.some(o => o.svg) ? "exam-opts-fig" : ""}">
            ${cur.opts.map((o,i) => `<button class="exam-opt ${cur.chosen===i?'selected':''}" onclick="pickExamOpt(${i})"><span class="opt-letter">${examState.si ? i + 1 : String.fromCharCode(65+i)}</span> ${o.svg || escapeHtml(o.txt)}</button>`).join("")}
          </div>
          <div class="exam-nav">
            <button class="opt-btn" data-prev ${examState.idx===0?'disabled':''} onclick="jumpExam(${examState.idx-1})">⬅ ${T.prev}</button>
            <button class="btn-launch" data-next style="margin:0;padding:11px 22px" onclick="jumpExam(${Math.min(examState.items.length-1, examState.idx+1)})">${T.next} ➡</button>
          </div>
        </div>
        <div class="exam-grid-box">
          <h4 style="margin:0 0 8px">${T.grid}</h4>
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

window.submitExam = function(timeUp){
  if (!examState || examState.submitted) return;
  const open = examState.items.filter(x => x.chosen < 0).length;
  if (timeUp !== true && open > 0) {
    askConfirm(examState.si ? "විභාගය අවසන් කරන්න ද?" : "Hand in the paper?", examState.si ? "තව ප්‍රශ්න " + open + " කට පිළිතුරු දී නැත." : open + " question" + (open > 1 ? "s have" : " has") + " no answer yet.", examState.si ? "ඔව්, අවසන්" : "Hand in", () => window.submitExam(true), examState.si ? "නැත, දිගට ම කරන්න" : "Keep working");
    return;
  }
  clearActiveTimers();
  examState.submitted = true;
  const si = examState.si;
  let score = 0; const byTopic = {};
  examState.items.forEach(it => {
    const ok = it.chosen >= 0 && it.opts[it.chosen].isCorrect;
    if (ok) score++;
    const tp = it.q[2]; if (!byTopic[tp]) byTopic[tp] = { c:0, t:0 };
    byTopic[tp].t++; if (ok) byTopic[tp].c++;
    if (activeUserIdx >= 0 && activeUserIdx < 4) { if (it.gen) recordGenerated(activeUserIdx, tp, ok); else recordStudentAnswer(activeUserIdx, it.q, ok, 5000); }
  });
  const pct = Math.round((score / examState.items.length) * 100);
  if (activeUserIdx >= 0 && activeUserIdx < 4) { const st = state.students[activeUserIdx]; if (!st.badges.includes("exam_pass")) st.badges.push("exam_pass"); if (examState.onDone) examState.onDone(st, score, examState.items); st.updatedAt = Date.now(); saveState(); }
  enqueueSync("exam_sim", { label: examState.label, score, total: examState.items.length, pct });
  if (pct >= 70) { playSfx("win"); launchConfetti(false); }
  const missed = examState.items.filter(it => !(it.chosen >= 0 && it.opts[it.chosen].isCorrect));
  const root = document.getElementById("appRoot");
  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("🎓 Your Scorecard", `<span class="pill-info">${pct}%</span>`)}
      <div class="setup-body">
        <div class="setup-card">
          <h2>${si ? "ලකුණු" : "Score"}: ${score} / ${examState.items.length} (${pct}%)</h2>
          <div class="topic-bars">
            ${Object.keys(byTopic).map(k => { const p = Math.round((byTopic[k].c/byTopic[k].t)*100); return `<div class="tbar-row"><span>${escapeHtml(k)}</span><div class="tbar-track"><div class="tbar-fill" style="width:${p}%"></div></div><strong>${byTopic[k].c}/${byTopic[k].t}</strong></div>`; }).join("")}
          </div>
          <h3>${si ? "නැවත බලමු" : "Questions to look at again"}</h3>
          <div class="review-list">
            ${missed.slice(0,40).map(it => `<div class="rev-item"><div>${makeTappableText(it.q[3])}</div>${it.svg ? `<div class="iq-fig">${it.svg}</div>` : ""}<div style="color:#34D399">✅ ${it.opts.find(o => o.isCorrect).svg || makeTappableText(it.q[4][0])}</div>${it.q[5]?`<div class="muted">${makeTappableText(it.q[5])}</div>`:""}</div>`).join("") || (si ? "<p style='color:#34D399'>ප්‍රශ්න සියල්ල නිවැරදියි!</p>" : "<p style='color:#34D399'>Perfect paper! Zero mistakes!</p>")}
          </div>
          <button class="opt-btn active" style="width:100%;padding:12px;margin-bottom:10px" onclick="openDoor('mistake_sheet')">🖨️ ${si ? "මුද්‍රණය කළ හැකි වැරදි ලැයිස්තුව" : "Open Printable Mistake Review Sheet"}</button>
          <button class="btn-launch full-w" onclick="examState=null;renderApp()">📝 ${si ? "ප්‍රශ්න පත්‍ර වෙත" : "Back to the papers"}</button>
        </div>
      </div>
    </div>
  `;
};

// --- DOWNLOADABLE NON-MCQ WRITTEN EXAM PAPERS (PRINT / SAVE PDF + DRIVE) ---
let activePaperObj = null, paperAnswers = false;
function renderWrittenPapers(root){
  const st = state.students[activeUserIdx] || state.students[0], cfg = (window.AIIA_CONTENT.writtenPapers || {})[String(st.grade)], p = activePaperObj, h = escapeHtml;
  if (p) {
    const t = p.si ? { name: "නම", day: "දිනය", show: "👁 පිළිතුරු පෙන්වන්න", hide: "පිළිතුරු වසන්න", back: "⬅ පත්‍ර ලැයිස්තුව", tip: "මුලින් ම සියලු පිළිතුරු කඩදාසියේ ලියන්න. ඉන් පසු ඒවා බලන්න.", print: "🖨️ මුද්‍රණය" }
      : { name: "Student", day: "Date", show: "👁 Show the answers", hide: "Hide the answers", back: "⬅ All papers", tip: "Write everything on paper first. Then check it with the answers.", print: "🖨️ Print / Save PDF" };
    let no = 0;
    root.innerHTML = `<div class="fs-stage">${studentBar("🖨️ Written paper", `<button class="btn-submit-exam" onclick="window.print()">${t.print}</button>`)}<div class="setup-body">
      <div class="paper-sheet"><div class="paper-hdr"><strong>AIIA FORCE</strong><span>${t.name}: ${h(st.name)} &nbsp; ${t.day}: _______________</span></div><h2>${h(p.title)}</h2><p class="paper-meta">${h(p.meta)}</p>
        ${p.sections.map(sec => `<div class="paper-sec"><h3>${h(sec.h)}</h3>${sec.text ? `<p class="paper-text">${h(sec.text)}</p>` : ""}${sec.q.map(x => `<div class="paper-q"><p class="pre-line"><strong>${++no}.</strong> ${h(x[0])}</p>${x[4] ? `<p class="paper-si">${h(x[4])}</p>` : ""}${x[5] || ""}${x[3] ? `<div class="paper-opts">${x[3].map((o, i) => `<span>(${i + 1}) ${h(o)}</span>`).join("")}</div>` : ""}${paperAnswers ? `<p class="paper-ans">${h(x[1])}</p>` : '<div class="answer-lines"></div>'.repeat(x[2] === 0 ? 0 : x[2] || 2)}</div>`).join("")}</div>`).join("")}
      </div>
      <p class="muted no-print" style="margin:12px 0 8px">${t.tip}</p>
      <div class="opt-row no-print"><button class="opt-btn" onclick="paperAnswers=!paperAnswers;renderApp()">${paperAnswers ? t.hide : t.show}</button>${p.pack ? `<button class="opt-btn" onclick="openTermPaper('${p.pack}')">🔀 ${p.si ? "අලුත් ප්‍රශ්න" : "New questions"}</button>` : ""}<button class="opt-btn" onclick="activePaperObj=null;paperAnswers=false;renderApp()">${t.back}</button></div></div></div>`;
    return;
  }
  root.innerHTML = `<div class="fs-stage">${studentBar("🖨️ Grade " + st.grade + " written papers")}<div class="setup-body">${termPaperCard(st)}<div class="setup-card">
    ${cfg ? `<h3 style="margin-top:0">📄 Papers in the style of the exams</h3><p class="lead">Print a paper or read it on the screen, and write the answers by hand. Then tap "Show the answers".</p>
      <div class="compact-stack">${cfg.papers.map((x, i) => `<button class="compact-exam-card" onclick="openWrittenPaper(${st.grade},${i})"><strong>📄 ${h(x.title)}</strong><span>${h(x.meta)}</span></button>`).join("")}</div>
      <a class="opt-btn" style="margin-top:16px;white-space:normal" href="${cfg.driveUrl}" target="_blank" rel="noopener">📂 ${h(cfg.driveLabel)}</a>` : `<p class="lead">Written papers for Grade ${st.grade} come with the lesson packs of that grade.</p>`}</div></div></div>`;
}
window.openWrittenPaper = function(g, idx){
  activePaperObj = window.AIIA_CONTENT.writtenPapers[String(g)].papers[idx]; paperAnswers = false;
  renderApp(); window.scrollTo(0, 0);
};

// =========================================================================
// 16. WEAK-SPOT CLINIC, QUICK TOPIC PRACTICE, STORIES & 6 SINGLE-FOCUS GAMES
// =========================================================================
let clinicQ = null, clinicOpts = [], clinicAnswered = false, clinicFixed = 0, clinicTitle = "🩺 Weak-Spot Clinic", clinicTopicForce = null;

function startQuickTopicPractice(topic, title){
  clinicTopicForce = topic; clinicTitle = title;
  if (curScreen() === "door_stage" && currentDoor && currentDoor !== "quick_practice") doorHistory.push(currentDoor);
  currentDoor = "quick_practice";
  pushScreen("door_stage");
}

function renderWeakClinic(root){
  const st = state.students[activeUserIdx] || state.students[0];
  let pool = [];
  if (clinicTopicForce) {
    const aliasMap = {
      "G7 Mathematics": ["G7 Mathematics", "Maths Challenge"].concat(eachTerm("G7", "Mathematics")),
      "G7 Science": ["G7 Science", "Science & World"].concat(eachTerm("G7", "Science")),
      "G5 Mathematics": ["G5 Mathematics", "Maths Challenge"].concat(eachTerm("G5", "Mathematics")),
      "G7 History & Geo": ["G7 History & Geo"].concat(eachTerm("G7", "History"), eachTerm("G7", "Geography")),
      "G7 ICT": ["G7 ICT"].concat(eachTerm("G7", "ICT")), "G7 Civic & Health": ["G7 Civic & Health"].concat(eachTerm("G7", "Civic Education"), eachTerm("G7", "Health & PE")),
      "G5 Environment & SL": ["G5 Environment & SL"].concat(eachTerm("G5", "Environment")),
      "English Grammar": ["English Grammar", "English Vocab", "English Idioms & Traps"],
      "Islamic & Values": ["Islamic & Values"]
    };
    const allowed = aliasMap[clinicTopicForce] || [clinicTopicForce];
    pool = getAllQuestions().filter(q => allowed.includes(q[2]) && (q[1] === st.grade || q[1] === 0));
    if (pool.length === 0) pool = pickZeroRepeatQuestions(10, "ALL", st.grade, activeUserIdx);
  } else {
    if (st.mistakes.length > 0) {
      const idSet = new Set(st.mistakes);
      pool = getAllQuestions().filter(q => idSet.has(q[0]));
    }
    if (pool.length === 0) pool = pickZeroRepeatQuestions(10, "ALL", st.grade, activeUserIdx);
  }
  if (!pool.length) pool = getAllQuestions().filter(q => q[1] === 0);
  if (pool.length > 1 && clinicQ) pool = pool.filter(q => q[0] !== clinicQ[0]);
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
          ${!clinicTopicForce && !st.mistakes.length ? `<div class="note">✨ You have no mistakes to repair. Here is an extra question.</div>` : ""}
          <h3 class="exam-stem">${makeTappableText(clinicQ[3])}</h3>
          <div class="grid-2x2">
            ${clinicOpts.map((o,i) => `<button class="big-ans-btn ${clinicAnswered ? (o.isCorrect?'opt-ok':'opt-dim') : ''}" ${clinicAnswered?'disabled':''} onclick="answerClinic(${i})">${escapeHtml(o.txt)}</button>`).join("")}
          </div>
          <div id="clinicFb" style="margin-top:14px"></div>
          ${clinicAnswered ? `<button class="btn-launch full-w" data-next onclick="renderWeakClinic(document.getElementById('appRoot'))">Next Question →</button>` : ""}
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
// --- 6 SEPARATE SINGLE-FOCUS FULL-SCREEN BILINGUAL GAME DOORS (MOB-05 FIXED) ---
let gIdx = 0, fcFlipped = false, sentBuiltIdx = [], mmState = null;

let mixSeed = Math.floor(Math.random() * 9973);
function detShuffle(arr, seed){
  const out = arr.map((v, i) => ({ v, origIdx: i }));
  let s = ((seed + mixSeed) * 9301 + 49297) % 233280;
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
          <button class="btn-launch" data-next style="margin:0" onclick="gIdx++;fcFlipped=false;renderApp()">Next Card →</button>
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
          <button class="btn-launch" data-enter style="margin:0" onclick="checkSpelling('${escapeJs(wordTxt)}')">✅ Check</button>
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
    if (fb) fb.innerHTML = "<div class='fb-ok'>✅ Correct!" + xpNote(8) + "</div>";
    safeTimeout(()=>{ mmState = genMentalMath(); renderApp(); }, 700);
  } else { playSfx("no"); if (fb) fb.innerHTML = "<div class='fb-no'>Answer: " + mmState.ans + "</div>"; }
};
window.checkQuickMcq = function(i, ans, ansTxt, tip){
  const fb = document.getElementById("qMcqFb");
  const tipHtml = tip ? ("<div class='muted' style='margin-top:6px'>💡 " + escapeHtml(tip) + "</div>") : "";
  if (i === ans) {
    playSfx("ok"); if (activeUserIdx>=0&&activeUserIdx<4){ state.students[activeUserIdx].xp+=10; saveState(); }
    if (fb) fb.innerHTML = "<div class='fb-ok'>✅ Spot on!" + xpNote(10) + "</div>" + tipHtml;
    safeTimeout(()=>{ gIdx++; renderApp(); }, 1050);
  } else { playSfx("no"); if (fb) fb.innerHTML = "<div class='fb-no'>Correct: " + escapeHtml(ansTxt) + "</div>" + tipHtml; }
};
window.checkSpelling = function(ans){
  const val = (document.getElementById("spellInp")?.value || "").trim().toLowerCase();
  const fb = document.getElementById("spellFb");
  if (val === ans.toLowerCase()) { playSfx("ok"); if (activeUserIdx>=0&&activeUserIdx<4){ state.students[activeUserIdx].xp+=10; saveState(); } if (fb) fb.innerHTML="<div class='fb-ok'>✅ Perfect!" + xpNote(10) + "</div>"; safeTimeout(()=>{gIdx++;renderApp();},900); }
  else { playSfx("no"); if (fb) fb.innerHTML="<div class='fb-no'>Correct: <strong>"+escapeHtml(ans)+"</strong></div>"; }
};
window.checkSentence = function(ans){
  const sents = window.AIIA_CONTENT.sentences || [];
  const sc = sents[gIdx % sents.length] || { words: [] };
  const words = sc.words || (sc.answer ? sc.answer.split(" ") : []);
  const built = sentBuiltIdx.map(idx => words[idx]).join(" ");
  const fb = document.getElementById("sentFb");
  if (built.toLowerCase() === ans.toLowerCase()) { playSfx("ok"); speakText(ans,0.9,1); if (activeUserIdx>=0&&activeUserIdx<4){ state.students[activeUserIdx].xp+=15; saveState(); } if (fb) fb.innerHTML="<div class='fb-ok'>✅ Brilliant!" + xpNote(15) + "</div>"; }
  else { playSfx("no"); if (fb) fb.innerHTML="<div class='fb-no'>Target: "+escapeHtml(ans)+"</div>"; }
};

function renderTrophiesDoor(root){
  const st = state.students[activeUserIdx] || state.students[0];
  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("🏆 Trophies & Word Bank", `<span class="pill-info">🏅 ${st.badges.length} Badges${state.settings.hideXpForKids !== false ? "" : " • ⭐ " + st.xp + " XP"}</span>`)}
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
let bookletPageIdx = 0, bookletTip = false;
function renderSpokenBooklet(root, bid){
  const b = (window.AIIA_CONTENT.booklets || []).find(x => x.id === bid) || window.AIIA_CONTENT.booklets[0];
  const pi = bookletPageIdx % b.pages.length, pg = b.pages[pi];
  const tips = ((window.AIIA_V91 || {}).dialogic || {})[b.id] || [];
  const tip = tips.length ? tips[pi % tips.length] : null;
  root.innerHTML = `
    <div class="fs-stage triple-home">
      ${tripleBar("📖 " + b.title, `<span class="star-pill">${(bookletPageIdx%b.pages.length)+1}/${b.pages.length}</span>`)}
      <div class="kids-card-stage">
        <button class="kids-big-btn" onclick="bookletPageIdx=(bookletPageIdx-1+${b.pages.length})%${b.pages.length};renderApp()">⬅</button>
        <div class="real-photo-card" onclick="speakBookletPage('${b.id}',${pi})">
          <span class="verb-pill">✨ Action: ${escapeHtml(pg.verb)}</span>
          <img src="${getPhotoSrc(pg.photo)}" alt="${escapeHtml(pg.verb)}">
          <p class="booklet-sent">${escapeHtml(pg.sentence)}</p>
          <div class="tap-hint">🔊 Tap the photo. Listen, then say it!</div>
        </div>
        <button class="kids-big-btn" onclick="bookletPageIdx=(bookletPageIdx+1)%${b.pages.length};renderApp()">➡</button>
      </div>
      ${tip ? `<div style="text-align:center;padding:0 12px 14px">
        <button class="kids-chip" onclick="bookletTip=!bookletTip;bookletTipOnly()">👩 For the grown-up</button>
        <div id="bkTip" style="display:${bookletTip ? "block" : "none"};max-width:560px;margin:8px auto 0;background:#fff;color:#334155;border-radius:14px;padding:10px 14px;text-align:left;font-size:.92rem;line-height:1.45"><strong>Ask:</strong> ${escapeHtml(tip[1])}<br><span style="opacity:.8">${escapeHtml(tip[2])}</span><br><span style="opacity:.65;font-size:.82rem">Wait five seconds. Praise the try, then add one word to the answer.</span></div>
      </div>` : ""}
    </div>
  `;
  loadAudioPack("triple_i").then(() => { if (currentDoor === "tb_" + b.id && curScreen() === "door_stage" && bookletPageIdx % b.pages.length === pi) say("tb_" + b.id + "_" + pi, pg.sentence, 0.85, 1.12); });
}
window.bookletTipOnly = function(){ const el = document.getElementById("bkTip"); if (el) el.style.display = bookletTip ? "block" : "none"; };
window.speakBookletPage = function(bid, i){
  const b = window.AIIA_CONTENT.booklets.find(x => x.id === bid), pg = b.pages[i];
  playSfx("pop");
  say(["tv_" + bid + "_" + i, "tb_" + bid + "_" + i], pg.verb + "! " + pg.sentence, 0.85, 1.12);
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
    safeTimeout(() => sayFind(worldTarget), 250);
  }
  root.innerHTML = `
    <div class="fs-stage triple-home">
      ${tripleBar(w.title, `
        <button class="kids-chip ${worldMode==='explore'?'active':''}" onclick="worldMode='explore';worldTarget=null;renderApp()">🔍</button>
        <button class="kids-chip ${worldMode==='quest'?'active':''}" onclick="worldMode='quest';worldTarget=null;renderApp()">🎯 Find</button>
        <button class="kids-chip ${worldZoom?'active':''}" onclick="worldZoom=!worldZoom;renderApp()">${worldZoom?'Fit':'Zoom'}</button>
        <span class="star-pill">⭐ ${state.tripleStars}</span>
      `)}
      ${worldMode === "quest" && worldTarget ? `<button class="quest-pill" onclick="sayFind(worldTarget)">🔊 Find the <strong>${worldTarget.name}</strong>!</button>` : ""}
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

function sayFind(it){ if (it) say("tf_" + it.id, "Can you find the " + it.name + "?", 0.88, 1.15); }
window.sayFind = sayFind;
window.tapWorldItem = function(which, id){
  const allMaps = { jungle:window.AIIA_CONTENT.jungleHotspots, farm:window.AIIA_CONTENT.farmHotspots, ocean:window.AIIA_CONTENT.oceanHotspots, home:window.AIIA_CONTENT.homeHotspots, garden:window.AIIA_CONTENT.gardenHotspots, city:window.AIIA_CONTENT.cityHotspots };
  const items = allMaps[which] || [];
  const it = items.find(x => x.id === id);
  if (!it) return;
  worldActive = it;
  if (worldMode === "quest" && worldTarget) {
    if (it.id === worldTarget.id) {
      state.tripleStars++; saveState(); playSfx("win"); launchConfetti(true);
      const others = items.filter(x => x.id !== it.id), door = currentDoor;
      worldTarget = null; worldMode = "explore"; renderApp(); // clears old timers first
      safeTimeout(() => say(["tn_" + it.id, "sy_wonderful"], "Wonderful! You found the " + it.name + "!", 0.92, 1.18), 700);
      safeTimeout(() => { if (currentDoor !== door || curScreen() !== "door_stage") return; worldMode = "quest"; worldActive = null; worldTarget = others[Math.floor(Math.random() * others.length)]; renderApp(); sayFind(worldTarget); }, 3600);
      return;
    }
    playSfx("tap"); say(["tn_" + it.id, "tf_" + worldTarget.id], "That is the " + it.name + "! Find the " + worldTarget.name + "!", 0.9, 1.1);
    renderApp(); return;
  }
  const c = (worldTapCounts[id] || 0) + 1; worldTapCounts[id] = c;
  renderApp();
  if (c === 1) { playSfx("pop"); say("tn_" + it.id, it.name, 0.86, 1.15); }
  else if (c % 2 === 0 && hasAnimalSound(it.id)) playRealAnimalSound(it.id);
  else say("ts_" + it.id, it.sentence, 0.86, 1.12);
};

function hasAnimalSound(id){ return !!findClip("rs_" + id) || !!AUDIO_FALLBACK_LINES[id]; }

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
          <div class="tap-hint">👆 Tap again and again: name, sound, sentence</div>
        </div>
        <button class="kids-big-btn" onclick="tCardIdx=(tCardIdx+1)%${all.length};tCardTaps=0;renderApp()">➡</button>
      </div>
    </div>
  `;
}
window.tapPhotoCard = function(id, name, sent){
  tCardTaps++;
  if (tCardTaps === 1) { playSfx("pop"); say("tn_" + id, name, 0.85, 1.15); }
  else if (tCardTaps % 2 === 0 && hasAnimalSound(id)) playRealAnimalSound(id);
  else say("ts_" + id, sent, 0.86, 1.12);
};

// MOB-02 FIXED: 4-Piece Real-Photo Puzzles with Peek Thumbnail & Move Counter
const mixedPuzzle = () => { const o = [0,1,2,3]; do shuffleArr(o); while (o.filter((v, i) => v === i).length > 1); return o; };
let puzPhoto = "elephant", puzOrder = mixedPuzzle(), puzSel = -1, puzMoves = 0, puzPeek = false;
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
window.startNewPuzzle = function(k){ puzPhoto = k; puzOrder = mixedPuzzle(); puzSel = -1; puzMoves = 0; puzPeek = false; renderApp(); };
window.nextPuzzlePhoto = function(){ const c = ["elephant","lion","peacock","dolphin","butterfly","firetruck"]; startNewPuzzle(c[(c.indexOf(puzPhoto)+1)%c.length]); };
window.tapPuzTile = function(pos){
  playSfx("tap");
  if (puzSel < 0) { puzSel = pos; renderApp(); return; }
  if (puzSel === pos) { puzSel = -1; renderApp(); return; }
  const tmp = puzOrder[puzSel]; puzOrder[puzSel] = puzOrder[pos]; puzOrder[pos] = tmp;
  puzSel = -1; puzMoves++;
  if (puzOrder.every((v,i)=>v===i)) { state.tripleStars++; saveState(); playSfx("win"); launchConfetti(true); safeTimeout(() => say(["sy_well_done", "tn_" + puzPhoto], "Great job! You solved the " + puzPhoto + " puzzle!", 0.9, 1.18), 700); }
  renderApp();
};

// Balloon Pop Phonics
let bMode = "ABC", bTarget = "A", bList = [];
function renderTripleBalloons(root){
  const pool = bMode === "ABC" ? "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("") : bMode === "123" ? ["1","2","3","4","5","6","7","8","9","10"] : ["Pink","Purple","Blue","Green","Yellow","Orange"];
  const cmap = { Pink:"#EC4899", Purple:"#A855F7", Blue:"#3B82F6", Green:"#10B981", Yellow:"#EAB308", Orange:"#F97316" };
  const pal = ["#FB7185","#A78BFA","#60A5FA","#34D399","#FBBF24","#F472B6"];
  shuffleArr(pool); bList = pool.slice(0,6); bTarget = bList[Math.floor(Math.random()*bList.length)];
  const promptTxt = bMode === "COLORS" ? ("Pop the " + bTarget + " balloon!") : ("Pop " + bTarget + "!");
  sayBalloon();
  root.innerHTML = `
    <div class="fs-stage triple-home">
      ${tripleBar("🎈 Balloon Pop", `
        <button class="kids-chip ${bMode==='ABC'?'active':''}" onclick="bMode='ABC';renderApp()">ABC</button>
        <button class="kids-chip ${bMode==='123'?'active':''}" onclick="bMode='123';renderApp()">123</button>
        <button class="kids-chip ${bMode==='COLORS'?'active':''}" onclick="bMode='COLORS';renderApp()">Colors</button>
      `)}
      <button class="quest-pill" onclick="sayBalloon()">🔊 ${promptTxt}</button>
      <div class="balloon-sky">
        ${bList.map((v,i)=>`<button class="balloon-btn" style="background:${bMode==='COLORS'?(cmap[v]||pal[i]):pal[i%pal.length]};animation-delay:${i*0.16}s" onclick="popBalloon('${escapeJs(v)}',this)">${v}</button>`).join("")}
      </div>
    </div>
  `;
}
function sayBalloon(){ say("bl_" + bTarget.toLowerCase(), bMode === "COLORS" ? "Pop the " + bTarget + " balloon!" : "Pop " + bTarget + "!", 0.88, 1.16); }
window.sayBalloon = sayBalloon;
window.popBalloon = function(v, btn){
  if (v === bTarget) { playSfx("pop"); playSfx("ok"); btn.style.opacity="0"; state.tripleStars++; saveState(); launchConfetti(true); say("sy_well_done", "Well done!", 0.92, 1.2); safeTimeout(() => renderApp(), 1500); }
  else { playSfx("tap"); btn.style.opacity = "0.45"; sayBalloon(); }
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
  safeTimeout(() => { if (findClip("rs_" + k)) say(["rs_" + k, "tn_" + k], ""); else playRealAnimalSound(k); }, 350);
};

// Listen & Match Real Sound Quiz
let sqTarget = null, sqChoices = [];
function playSoundQuiz(){ if (sqTarget) { if (!playClip("rs_" + sqTarget.id)) say("av_" + sqTarget.id, AUDIO_FALLBACK_LINES[sqTarget.id] || "", 0.92, 1.15); } }
window.playSoundQuiz = playSoundQuiz;
function renderTripleSoundQuiz(root){
  if (!audioPacks.real_sounds && !renderTripleSoundQuiz.tried) { renderTripleSoundQuiz.tried = true; loadAudioPack("real_sounds").then(() => { if (currentDoor === "t_soundquiz") renderApp(); }); }
  const seen = new Set();
  const all = getAllTripleItems().filter(x => !seen.has(x.id) && seen.add(x.id));
  let soundable = all.filter(x => findClip("rs_" + x.id));
  if (soundable.length < 3) soundable = all.filter(x => AUDIO_FALLBACK_LINES[x.id]); // spoken lines when the sound pack is not on this tablet yet
  const last = sqTarget && sqTarget.id;
  shuffleArr(soundable);
  sqTarget = soundable.find(x => x.id !== last) || soundable[0];
  sqChoices = [sqTarget].concat(soundable.filter(x => x.id !== sqTarget.id).slice(0, 2));
  shuffleArr(sqChoices);
  root.innerHTML = `
    <div class="fs-stage triple-home">
      ${tripleBar("🔊 Listen & Match", `<span class="star-pill">⭐ ${state.tripleStars}</span>`)}
      <div class="setup-body" style="text-align:center">
        <button class="btn-listen-big" onclick="playSoundQuiz()">🔊 Tap to hear the sound</button>
        <div class="sq-photo-grid">
          ${sqChoices.map(c => `<button class="sq-photo-btn" onclick="pickSoundQuiz('${c.id}',this)"><img src="${getPhotoSrc(c.id)}" alt="${escapeHtml(c.name)}"><span>${escapeHtml(c.name)}</span></button>`).join("")}
        </div>
      </div>
    </div>
  `;
  safeTimeout(playSoundQuiz, 500);
}
window.pickSoundQuiz = function(id, btn){
  if (!sqTarget) return;
  if (id === sqTarget.id) {
    state.tripleStars++; saveState(); playSfx("win"); launchConfetti(true);
    safeTimeout(() => say(["tn_" + id, "sy_well_done"], "Yes! The " + sqTarget.name + "! Well done!", 0.92, 1.18), 500);
    safeTimeout(() => renderApp(), 2900);
  } else { if (btn) btn.style.opacity = "0.45"; playSfx("tap"); say("sy_try_again", "Good try! Listen again.", 0.9, 1.1); safeTimeout(playSoundQuiz, 1900); }
};

// =========================================================================
// 18. PARENT TOOLS (the Master Admin screen itself is in v9-engines.js)
// =========================================================================
window.weeklySummaryText = function(){
  const week = dateStr(new Date(Date.now() - 6 * 86400000));
  const lines = ["AIIA FORCE — family summary (" + todayStr() + ")"];
  state.students.forEach(st => {
    const acc = st.total ? Math.round((st.correct / st.total) * 100) : 0;
    const days = st.dailyDates.filter(d => d >= week).length;
    lines.push("• " + st.name + " (Grade " + st.grade + "): " + days + "/7 days this week, " + Object.keys(st.seals || {}).length + " unit seals, " + Object.values(st.vocabBoxes || {}).filter(b => b === 3).length + " words mastered, " + (st.goodDeeds || []).filter(g => g.date >= week).length + " good deeds, " + acc + "% correct, " + st.mistakes.length + " mistakes to repair. Needs help with: " + getWeakestTopic(st) + "." + (st.focus && st.focus.b && typeof st.focus.b.t_hunt_25 === "number" ? " Focus game 1 to 25: " + st.focus.b.t_hunt_25.toFixed(1) + " seconds." : ""));
    const x = termPlan(st, true); if (x) lines.push("   Term " + x.T + ": " + x.done + " of " + x.total + " lessons finished, " + x.week + " this week" + (!x.started ? "" : x.late > 2 ? ", " + x.late + " behind the plan" : ", on track"));
  });
  lines.push("• Triple I Force: " + state.tripleStars + " learning stars, " + (state.tripleUsedDate === todayStr() ? state.tripleUsedMinToday : 0) + " minutes today.");
  return lines.join("\n");
};
window.copyWeeklySummary = function(){
  const txt = window.weeklySummaryText();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(() => showToast("Weekly summary copied", "#059669")).catch(() => fallbackCopy(txt));
  } else fallbackCopy(txt);
};
function fallbackCopy(txt){
  const ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select();
  try { document.execCommand("copy"); showToast("Copied", "#059669"); } catch(e){}
  document.body.removeChild(ta);
}

window.exportBackupJson = function(){
  const copy = JSON.parse(JSON.stringify(state));
  copy.settings.syncToken = ""; copy.syncQueue = []; // the secret token never leaves the tablet in a file
  const a = document.createElement("a");
  const blobUrl = URL.createObjectURL(new Blob([JSON.stringify(copy, null, 2)], { type:"application/json" }));
  a.href = blobUrl;
  a.download = "AIIA_FORCE_Backup_" + todayStr() + ".json"; a.click();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
  state.lastBackupAt = Date.now(); saveState();
  showToast("Backup file saved", "#059669");
};
window.importBackupJson = function(ev){
  const f = ev.target.files && ev.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    let o = null; try { o = JSON.parse(r.result); } catch(e){}
    if (!o || !Array.isArray(o.students) || !o.students.some(s => s && s.id)) { showToast("This is not an AIIA FORCE backup file", "#DC2626"); return; }
    askConfirm("Load this backup?", "It replaces the progress on this tablet. The present progress is kept once, under “Undo backup”.", "Load it", () => {
      try { localStorage.setItem("aiia_force_before_import", JSON.stringify(state)); } catch(e){}
      const keep = { sheetsUrl: state.settings.sheetsUrl, syncToken: state.settings.syncToken, deviceRole: state.settings.deviceRole };
      state = normalizeState(o); Object.assign(state.settings, keep); saveState(); showToast("Backup loaded", "#059669"); renderApp();
    }, "Cancel");
  };
  r.readAsText(f); ev.target.value = "";
};
window.undoImport = function(){
  try { const raw = localStorage.getItem("aiia_force_before_import"); if (!raw) { showToast("Nothing to undo", "#334155"); return; } state = normalizeState(JSON.parse(raw)); localStorage.removeItem("aiia_force_before_import"); saveState(); showToast("The earlier progress is back", "#059669"); renderApp(); } catch(e){}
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

// Desktop keyboard: 1-4 choose an answer, Enter = next / check, arrows = previous / next, Esc = back, digits on the PIN pad
document.addEventListener("keydown", e => {
  const tag = e.target && e.target.tagName;
  const pin = document.getElementById("pinModal");
  if (pin && pin.classList.contains("open")) {
    if (/^[0-9]$/.test(e.key)) { e.preventDefault(); window.pinPress(Number(e.key)); }
    else if (e.key === "Backspace") { e.preventDefault(); window.pinPress("B"); }
    else if (e.key === "Escape") window.closePinModal();
    return;
  }
  if (tag === "INPUT" && e.key === "Enter") {
    const box = e.target.closest(".setup-card"); const go = box && box.querySelector("[data-enter]");
    if (go) { e.preventDefault(); go.click(); }
    return;
  }
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if (["1","2","3","4"].includes(e.key)) {
    const btns = document.querySelectorAll(".exam-opt, .big-ans-btn, .ans-btn");
    const b = btns[Number(e.key) - 1];
    if (b && !b.disabled) { e.preventDefault(); b.click(); }
    return;
  }
  if (e.key === "Escape") { if (curScreen() !== "gate" && activeUserIdx !== 99) window.goBackInstant(); return; }
  const sel = e.key === "ArrowRight" ? "[data-next]" : e.key === "ArrowLeft" ? "[data-prev]" : e.key === "Enter" && tag !== "BUTTON" ? "[data-enter],[data-next]" : "";
  if (!sel) return;
  const b = document.querySelector(sel);
  if (b && !b.disabled) { e.preventDefault(); b.click(); }
});

window.addEventListener("load", () => {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").then(reg => {
      const watch = sw => { if (sw) sw.addEventListener("statechange", () => { if (sw.state === "installed" && navigator.serviceWorker.controller) showUpdateBar(); }); };
      if (reg.waiting && navigator.serviceWorker.controller) showUpdateBar();
      reg.addEventListener("updatefound", () => watch(reg.installing));
      document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update().catch(()=>{}); });
    }).catch(()=>{});
  }
  armBackGuard();
  const params = new URLSearchParams(window.location.search || "");
  const modeParam = (params.get("mode") || state.settings.deviceRole || "shared").toLowerCase();
  if (modeParam === "triple") { activeUserIdx = 99; screenStack = ["gate", "triple_doors"]; }
  else if (modeParam === "g7") { activeGradeDoor = 7; screenStack = ["gate", "grade_select"]; }
  else if (modeParam === "g5") { activeGradeDoor = 5; screenStack = ["gate", "grade_select"]; }
  else if (modeParam === "games") { currentDoor = "focus_games"; screenStack = ["gate", "door_stage"]; }
  renderApp();
  restoreFromIDBIfNeeded();
  loadOwnSounds();
  readSetupLink();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(()=>{});
  startScreenTimeWatcher();
  if (activeUserIdx === 99) enforceScreenTime();
  pullCloudSync(false);
  if (window.autoCachePacks) setTimeout(window.autoCachePacks, 4000);
});
// A new version is ready: the family decides when to restart (nothing is lost)
function showUpdateBar(){
  const el = document.getElementById("updateBar");
  if (el) el.classList.add("open");
}
window.applyUpdate = function(){
  const go = () => window.location.reload();
  try {
    navigator.serviceWorker.addEventListener("controllerchange", go, { once: true });
    navigator.serviceWorker.getRegistration().then(r => { if (r && r.waiting) r.waiting.postMessage("SKIP_WAITING"); else go(); }).catch(go);
    setTimeout(go, 3000);
  } catch(e){ go(); }
};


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
  if (!subs.length) { root.innerHTML = `<div class="fs-stage">${studentBar("📅 Syllabus")}<div class="setup-body"><div class="setup-card"><h3>No Grade ${st.grade} books yet</h3><p>When the new school books are in the Drive, the Grade ${st.grade} packs can be made. English, Smart Mind, Islam and the Arena work now.</p></div></div></div>`; return; }
  const visibleSubs = subs.filter(s => sylSubjFilter === "ALL" || s.id === sylSubjFilter);
  const titleLabel = st.grade === 5
    ? (sylTrackFilter === "scholarship" ? "🏅 Grade 5 Scholarship Prep (Term 1–3)" : (sylTrackFilter === "subjects" ? "📗 Grade 5 Subjects (Term 1–3)" : "📅 Grade 5 Syllabus & Drive Books"))
    : "📅 Grade " + st.grade + " Syllabus (Term 1–3)";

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
                <div><h3 style="margin:0">${s.icon} ${escapeHtml(s.name)}</h3><div class="muted" style="font-size:.76rem">${s.official ? "Terms from the NIE teacher guide" : "Terms follow the book order. Your school may differ."}</div></div>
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
                        <span class="pill-info">Term ${u.term}${u.pages ? " • p. " + escapeHtml(u.pages) : ""}</span>
                        <button class="syl-done-btn ${isDone?'done':''}" onclick="toggleSylUnit('${u.id}')">${isDone?'✅ Completed':'⬜ Mark Done'}</button>
                      </div>
                      <h4 style="margin:8px 0 6px;font-size:1.02rem">${escapeHtml(u.title)}</h4>
                      <p style="margin:0 0 6px;line-height:1.5;font-size:.92rem">${makeTappableText(u.en)}</p>
                      ${state.settings.bilingualSinhala ? `<p class="si-badge" style="margin:0 0 8px;display:block;font-size:.88rem">${escapeHtml(u.si)}</p>` : ""}
                      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-top:8px">
                        <div style="display:flex;gap:6px;flex-wrap:wrap">
                          ${(u.vocab || []).map(v => `<span class="vocab-chip">${makeTappableText(v)}</span>`).join("")}
                        </div>
                        ${u.pack ? `<button class="opt-btn active" style="padding:6px 12px;font-size:.82rem" onclick="openUnit('${u.pack}','${u.id}')">📖 Open lesson</button>` : `<button class="opt-btn active" style="padding:6px 12px;font-size:.82rem" onclick="startQuickTopicPractice('${escapeJs(u.topic)}', '${escapeJs(u.title)}')">🎯 Practice</button>`}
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
  if (val && window.lessonRead && !window.lessonRead(uid)) { showToast("Read the lesson first. Then it counts as done.", "#B45309"); const f = findUnit(uid); if (f) window.openUnit(f.pack.pack_id, uid); return; }
  st.unitClock[uid] = Date.now();
  if (val) {
    logDay(st, { u: 1 }); planRev(st, uid);
    st.completedUnits[uid] = Date.now();
    delete st.flaggedUnits[uid];
    if (window.queueTrustCheck) window.queueTrustCheck(st, uid);
    st.xp += 15;
    st.lastCheckinDate = todayStr();
    playSfx("win");
    showToast("✅ Lesson marked complete!" + xpNote(15));
  } else {
    delete st.completedUnits[uid];
    st.trustQueue = (st.trustQueue || []).filter(t => t.uid !== uid);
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
  setMode: m => { screenStack = ["gate", "student_modes"]; window.openDoor({ study:"hub_subjects", game:"hub_english", arena:"hub_arena", exam:"hub_arena" }[m] || "hub_subjects"); },
  home: () => { screenStack = ["gate", "student_modes"]; renderApp(); },
  state: () => state,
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
                  <button class="opt-btn" style="flex:1;padding:6px;font-size:.78rem" onclick="moveVocabBox('${escapeJs(v.id)}', ${box===3?3:2})">Box 2</button>
                  <span class="opt-btn ${box===3?'active':''}" style="flex:1;padding:6px;font-size:.78rem;text-align:center;opacity:${box===3?1:.55}">🏆 Box 3</span>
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
  const dayIdx = dayNumber() % Math.max(1, cfg.prompts.length);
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
  const txt = "AIIA FORCE v9.3.0 — " + st.name + "'s Good Deeds Jar (" + (st.goodDeeds||[]).length + " total)\n" +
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
