
(function(){
'use strict';

// =========================================================================
// 1. REAL AUDIO SOURCES (Verified Wikimedia Commons CC0/CC-BY-SA + Fallback)
// =========================================================================
const REAL_AUDIO_URLS = {
  lion: "https://commons.wikimedia.org/wiki/Special:FilePath/Lion_raring-sound1TamilNadu178.ogg",
  tiger: "https://commons.wikimedia.org/wiki/Special:FilePath/Jaguar_saw.flac",
  elephant: "https://commons.wikimedia.org/wiki/Special:FilePath/Elephant_voice_-_trumpeting.ogg",
  cow: "https://commons.wikimedia.org/wiki/Special:FilePath/Single_Cow_Moo.ogg",
  rooster: "https://commons.wikimedia.org/wiki/Special:FilePath/Medium_rooster_crowing.ogg",
  cat: "https://commons.wikimedia.org/wiki/Special:FilePath/Meow.ogg",
  dog: "https://commons.wikimedia.org/wiki/Special:FilePath/Barking_of_a_dog.ogg",
  sheep: "https://commons.wikimedia.org/wiki/Special:FilePath/Sheep_bleating.ogg",
  duck: "https://commons.wikimedia.org/wiki/Special:FilePath/Anas_platyrhynchos_-_Mallard_-_XC62258.ogg",
  frog: "https://commons.wikimedia.org/wiki/Special:FilePath/Frog_sounds.ogg",
  monkey: "https://commons.wikimedia.org/wiki/Special:FilePath/Gibbon_Rehabilitation_Project_-_Phuket_-_20131029_-_Cris_de_singes_1.ogg",
  horse: "https://commons.wikimedia.org/wiki/Special:FilePath/Segregation-of-information-about-emotional-arousal-and-valence-in-horse-whinnies-srep09989-s3.oga",
  parrot: "https://commons.wikimedia.org/wiki/Special:FilePath/Psittacara_erythrogenys_-_Red_masked_Parakeet.wav",
  deer: "https://commons.wikimedia.org/wiki/Special:FilePath/Male_roe_deer_growl.ogg"
};

const AUDIO_FALLBACK_LINES = {
  lion: "Roar! Roar! The lion roars loudly!",
  tiger: "Grrr! The tiger growls in the jungle!",
  elephant: "Pa-wooo! The elephant trumpets!",
  peacock: "Mee-aw! The peacock calls brightly!",
  parrot: "Squawk! Hello! The green parrot talks!",
  monkey: "Ooh ooh, aah aah! The monkey chatters!",
  owl: "Hoot hoot! The wise owl hoots!",
  frog: "Ribbit! Ribbit! The green frog croaks!",
  duck: "Quack quack! The duck splashes!",
  deer: "The spotted deer runs softly!",
  cow: "Moooo! The cow says moo!",
  sheep: "Baaaa! The fluffy sheep says baa!",
  rooster: "Cock-a-doodle-doo! Good morning!",
  horse: "Neigh! Neigh! The horse gallops!",
  dog: "Woof woof! The happy dog barks!",
  cat: "Meow! Meow! The cute cat purrs!",
  airplane: "Whoooosh! The airplane flies high!",
  train: "Choo choo! All aboard the train!",
  bus: "Beep beep! The yellow school bus!",
  firetruck: "Wee-ooo wee-ooo! Here comes the fire truck!",
  tractor: "Chugga chugga! The green farm tractor!"
};

// =========================================================================
// 2. STATE & PERSISTENCE (localStorage safe)
// =========================================================================
const STORAGE_KEY = "aiia_force_v5_state";
const DEFAULT_STUDENTS = [
  { id: "A1", name: "A1", grade: 7, pin: "1111", color: "#3B82F6", bg: "linear-gradient(145deg,#1E3A8A,#2563EB)", xp: 0, streak: 0, correct: 0, total: 0, totalMs: 0, topicStats: {}, mistakes: [], savedWords: [], badges: [], mission: "Complete 15 Quiz Questions today!" },
  { id: "I1", name: "I1", grade: 7, pin: "2222", color: "#10B981", bg: "linear-gradient(145deg,#065F46,#10B981)", xp: 0, streak: 0, correct: 0, total: 0, totalMs: 0, topicStats: {}, mistakes: [], savedWords: [], badges: [], mission: "Read 1 Tap-to-Learn Story & save 3 words!" },
  { id: "A2", name: "A2", grade: 5, pin: "3333", color: "#F59E0B", bg: "linear-gradient(145deg,#92400E,#F59E0B)", xp: 0, streak: 0, correct: 0, total: 0, totalMs: 0, topicStats: {}, mistakes: [], savedWords: [], badges: [], mission: "Score 80%+ in a Grade 5 Exam Simulator!" },
  { id: "I2", name: "I2", grade: 5, pin: "4444", color: "#8B5CF6", bg: "linear-gradient(145deg,#4C1D95,#8B5CF6)", xp: 0, streak: 0, correct: 0, total: 0, totalMs: 0, topicStats: {}, mistakes: [], savedWords: [], badges: [], mission: "Master 5 words in Bilingual Games!" }
];

const BADGES_DEF = [
  { id: "first_win", icon: "🏆", name: "First Victory", desc: "Win a Quiz Arena match" },
  { id: "xp_100", icon: "⭐", name: "Rising Star", desc: "Earn 100+ XP" },
  { id: "xp_500", icon: "🌟", name: "Force Scholar", desc: "Earn 500+ XP" },
  { id: "streak_5", icon: "🔥", name: "5-Streak", desc: "5 correct answers in a row" },
  { id: "vocab_5", icon: "📚", name: "Word Collector", desc: "Save 5 bilingual words" },
  { id: "story_1", icon: "📖", name: "Story Explorer", desc: "Complete a Tap-to-Learn story" },
  { id: "exam_pass", icon: "🎓", name: "Exam Ready", desc: "Finish a Sri Lanka Exam Simulator" },
  { id: "clinic_fix", icon: "🩺", name: "Mistake Healer", desc: "Fix 3 mistakes in Weak-Spot Clinic" }
];

function loadState(){
  const def = {
    students: JSON.parse(JSON.stringify(DEFAULT_STUDENTS)),
    adminPin: "1234",
    settings: {
      bilingualSinhala: true,
      readAloud: true,
      doublePoints: false,
      leitnerClinic: true,
      showTripleI: true,
      autoBootTripleI: false,
      sheetsUrl: ""
    },
    seenIds: {},
    customQs: [],
    syncQueue: [],
    lastSync: null,
    tripleStars: 0
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    const merged = Object.assign({}, def, parsed);
    merged.settings = Object.assign({}, def.settings, parsed.settings || {});
    if (!Array.isArray(merged.students) || merged.students.length !== 4) {
      merged.students = def.students;
    } else {
      merged.students = merged.students.map((s, i) => Object.assign({}, def.students[i], s));
    }
    if (!Array.isArray(merged.syncQueue)) merged.syncQueue = [];
    if (!Array.isArray(merged.customQs)) merged.customQs = [];
    return merged;
  } catch (e) {
    return def;
  }
}

function saveState(){
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
}

let state = loadState();
let activeUserIdx = -1; // 0..3 for A1/I1/A2/I2, 99 for Triple I Force
let currentScreen = "gate"; // gate | student_doors | triple_doors | door_stage
let currentDoor = null;
let audioCtx = null;
let currentAudioEl = null;
let audioStopTimer = null;

// =========================================================================
// 3. DATA ACCESSORS (Modular globals or inline data)
// =========================================================================
function getAllQuestions(){
  const base = (window.AIIA_BANK_ENGLISH || []).concat(window.AIIA_BANK_STEM || []).concat(window.AIIA_CONTENT.islamicMcqs || []);
  return base.concat(state.customQs || []);
}

function getPhotoSrc(key){
  if (window.AIIA_PHOTOS && window.AIIA_PHOTOS[key]) return window.AIIA_PHOTOS[key];
  return "assets/" + key + ".jpg";
}

// =========================================================================
// 4. AUDIO, TTS & CONFETTI ENGINE
// =========================================================================
function ensureAudioCtx(){
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
  } catch (e) {}
}

function playTone(freq, dur, type, vol){
  try {
    ensureAudioCtx();
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    g.gain.setValueAtTime(vol || 0.14, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + (dur || 0.2));
    osc.connect(g); g.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + (dur || 0.2));
  } catch (e) {}
}

function playSfx(kind){
  if (kind === "ok") { playTone(523, 0.1, "triangle", 0.18); setTimeout(()=>playTone(659, 0.12, "triangle", 0.18), 90); setTimeout(()=>playTone(784, 0.2, "triangle", 0.18), 180); }
  else if (kind === "no") { playTone(220, 0.18, "sawtooth", 0.12); setTimeout(()=>playTone(170, 0.24, "sawtooth", 0.12), 140); }
  else if (kind === "pop") { playTone(680, 0.06, "sine", 0.2); setTimeout(()=>playTone(960, 0.08, "sine", 0.16), 40); }
  else if (kind === "tap") { playTone(440, 0.05, "sine", 0.1); }
  else if (kind === "win") { [523,659,784,1046].forEach((f,i)=>setTimeout(()=>playTone(f,0.22,"triangle",0.18), i*110)); }
}

function speakText(text, rate, pitch){
  if (!state.settings.readAloud && activeUserIdx !== 99) return;
  try {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text));
    u.lang = "en-US";
    u.rate = rate || 0.92;
    u.pitch = pitch || 1.05;
    window.speechSynthesis.speak(u);
  } catch (e) {}
}

function stopCurrentAnimalAudio(){
  if (audioStopTimer) { clearTimeout(audioStopTimer); audioStopTimer = null; }
  if (currentAudioEl) {
    try { currentAudioEl.pause(); currentAudioEl.currentTime = 0; } catch (e) {}
    currentAudioEl = null;
  }
}

function playRealAnimalSound(key, onDone){
  stopCurrentAnimalAudio();
  const url = REAL_AUDIO_URLS[key];
  const fallbackSpeak = () => {
    const line = AUDIO_FALLBACK_LINES[key] || ("Listen to the " + key + "!");
    speakText(line, 0.95, 1.15);
    if (onDone) onDone(false);
  };
  if (!url) {
    // Vehicle or animal without Wikimedia recording -> crisp acoustic + joyful speech
    if (key === "firetruck") { playTone(660,0.25,"sawtooth",0.12); setTimeout(()=>playTone(880,0.25,"sawtooth",0.12),260); setTimeout(()=>playTone(660,0.25,"sawtooth",0.12),520); }
    else if (key === "bus") { playTone(392,0.18,"square",0.12); setTimeout(()=>playTone(392,0.22,"square",0.12),240); }
    else if (key === "train") { playTone(310,0.45,"sawtooth",0.1); playTone(370,0.45,"sawtooth",0.1); }
    else if (key === "owl") { playTone(460,0.22,"sine",0.16); setTimeout(()=>playTone(380,0.38,"sine",0.16),280); }
    else if (key === "peacock") { playTone(740,0.28,"sawtooth",0.1); setTimeout(()=>playTone(580,0.35,"sawtooth",0.1),220); }
    else playSfx("pop");
    setTimeout(fallbackSpeak, 480);
    return;
  }
  try {
    const el = new Audio();
    el.crossOrigin = "anonymous";
    el.src = url;
    el.volume = 1.0;
    currentAudioEl = el;
    let settled = false;
    const failOnce = () => {
      if (settled) return;
      settled = true;
      fallbackSpeak();
    };
    el.onerror = failOnce;
    const p = el.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        settled = true;
        audioStopTimer = setTimeout(() => { stopCurrentAnimalAudio(); }, 3400);
        if (onDone) onDone(true);
      }).catch(failOnce);
    }
  } catch (e) {
    fallbackSpeak();
  }
}

function launchConfetti(){
  const c = document.getElementById("confettiCanvas");
  if (!c) return;
  c.style.display = "block";
  c.width = window.innerWidth;
  c.height = window.innerHeight;
  const ctx = c.getContext("2d");
  const pieces = [];
  const colors = ["#3B82F6","#10B981","#F59E0B","#EC4899","#8B5CF6","#FACC15"];
  for (let i = 0; i < 85; i++) {
    pieces.push({
      x: Math.random() * c.width,
      y: -20 - Math.random() * 140,
      r: 5 + Math.random() * 6,
      vx: (Math.random() - 0.5) * 4,
      vy: 3 + Math.random() * 5,
      rot: Math.random() * 360,
      vrot: (Math.random() - 0.5) * 12,
      col: colors[i % colors.length]
    });
  }
  let frame = 0;
  function step(){
    ctx.clearRect(0, 0, c.width, c.height);
    pieces.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.rot += p.vrot;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot * Math.PI / 180);
      ctx.fillStyle = p.col; ctx.fillRect(-p.r/2, -p.r/2, p.r, p.r * 0.65);
      ctx.restore();
    });
    frame++;
    if (frame < 95) requestAnimationFrame(step);
    else { ctx.clearRect(0,0,c.width,c.height); c.style.display = "none"; }
  }
  requestAnimationFrame(step);
}

// =========================================================================
// 5. TOAST + 3-TAP BACK GUARD + FULLSCREEN FOCUS ENGINE
// =========================================================================
let toastTimer = null;
function showToast(msg, bg){
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.style.background = bg || "#1E293B";
  t.classList.add("show");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
}

let backTapCount = 0;
let backTapTimer = null;

function handleGuardedBack(){
  playSfx("tap");
  // If on Login Gate, do nothing
  if (currentScreen === "gate") return;
  // If on Triple I Force Doors, exiting to Login Gate requires Parent PIN (never 3-tap bypass!)
  if (currentScreen === "triple_doors") {
    openPinModal("Parent PIN to Exit Triple I Force", state.adminPin, () => {
      exitFullscreenSafe();
      activeUserIdx = -1;
      currentScreen = "gate";
      renderApp();
    });
    return;
  }
  // 3-Tap Back Guard for ALL doors & student home!
  backTapCount++;
  if (backTapTimer) clearTimeout(backTapTimer);
  backTapTimer = setTimeout(() => { backTapCount = 0; }, 2500);
  if (backTapCount < 3) {
    const left = 3 - backTapCount;
    showToast("Tap Back " + left + " more time" + (left > 1 ? "s" : "") + " to go back (" + backTapCount + "/3)", "#0F172A");
    return;
  }
  backTapCount = 0;
  clearActiveTimers();
  stopCurrentAnimalAudio();
  if (currentScreen === "door_stage") {
    exitFullscreenSafe();
    currentDoor = null;
    currentScreen = (activeUserIdx === 99) ? "triple_doors" : "student_doors";
    renderApp();
  } else if (currentScreen === "student_doors") {
    exitFullscreenSafe();
    activeUserIdx = -1;
    currentScreen = "gate";
    renderApp();
  }
}

// Intercept hardware / browser Back button with 3-tap guard
try {
  window.history.pushState({ aiia: 1 }, "");
  window.addEventListener("popstate", function(){
    window.history.pushState({ aiia: 1 }, "");
    handleGuardedBack();
  });
} catch (e) {}

function enterFullscreenSafe(){
  try {
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) {
      el.requestFullscreen().catch(()=>{});
    }
  } catch (e) {}
}

function exitFullscreenSafe(){
  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(()=>{});
    }
  } catch (e) {}
}

// =========================================================================
// 6. PIN MODAL (Individual Student PINs + Parent Admin PIN)
// =========================================================================
let pinTarget = "";
let pinBuffer = "";
let pinOnSuccess = null;

function openPinModal(title, expectedPin, onSuccess){
  pinTarget = String(expectedPin);
  pinBuffer = "";
  pinOnSuccess = onSuccess;
  document.getElementById("pinTitle").textContent = title;
  document.getElementById("pinError").textContent = "";
  updatePinDots();
  document.getElementById("pinModal").classList.add("open");
}

function closePinModal(){
  document.getElementById("pinModal").classList.remove("open");
  pinBuffer = "";
}

function updatePinDots(){
  const dots = document.querySelectorAll("#pinDots span");
  dots.forEach((d, i) => d.classList.toggle("filled", i < pinBuffer.length));
}

window.pinPress = function(ch){
  playSfx("tap");
  if (ch === "C") { pinBuffer = ""; updatePinDots(); return; }
  if (ch === "B") { pinBuffer = pinBuffer.slice(0, -1); updatePinDots(); return; }
  if (pinBuffer.length >= 4) return;
  pinBuffer += String(ch);
  updatePinDots();
  if (pinBuffer.length === 4) {
    if (pinBuffer === pinTarget) {
      playSfx("ok");
      const cb = pinOnSuccess;
      closePinModal();
      if (cb) cb();
    } else {
      playSfx("no");
      document.getElementById("pinError").textContent = "Incorrect PIN. Try again.";
      pinBuffer = "";
      setTimeout(updatePinDots, 320);
    }
  }
};

window.closePinModal = closePinModal;

// =========================================================================
// 7. AUTO OFFLINE-TO-ONLINE SYNC QUEUE
// =========================================================================
function enqueueSync(type, payload){
  state.syncQueue.push({
    ts: new Date().toISOString(),
    user: activeUserIdx >= 0 && activeUserIdx < 4 ? state.students[activeUserIdx].id : "TRIPLE_I",
    type: type,
    payload: payload
  });
  if (state.syncQueue.length > 200) state.syncQueue = state.syncQueue.slice(-200);
  saveState();
  tryAutoSync();
}

function tryAutoSync(manual){
  const url = (state.settings.sheetsUrl || "").trim();
  if (!url) {
    if (manual) showToast("Set Google Apps Script URL in Admin first", "#B45309");
    return;
  }
  if (!navigator.onLine) {
    if (manual) showToast("Offline: " + state.syncQueue.length + " records queued for Wi-Fi", "#334155");
    return;
  }
  if (state.syncQueue.length === 0 && !manual) return;
  const batch = state.syncQueue.slice();
  fetch(url, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ app: "AIIA_FORCE_v5", students: state.students, batch: batch })
  }).then(() => {
    state.syncQueue = [];
    state.lastSync = new Date().toLocaleTimeString();
    saveState();
    if (manual) showToast("Synced with Google Sheets!", "#059669");
    updateSyncPill();
  }).catch(() => {
    if (manual) showToast("Sync queued — will retry when online", "#B45309");
  });
}

window.addEventListener("online", () => { updateSyncPill(); tryAutoSync(false); });
window.addEventListener("offline", () => { updateSyncPill(); });

function updateSyncPill(){
  const el = document.getElementById("syncPill");
  if (!el) return;
  const online = navigator.onLine;
  const q = state.syncQueue.length;
  el.textContent = online ? (q ? "Online • " + q + " queued" : "Online • Synced") : ("Offline Ready" + (q ? " • " + q + " queued" : ""));
  el.className = "sync-pill " + (online ? "online" : "offline");
}

// =========================================================================
// 8. PER-STUDENT PROGRESS, ADAPTIVE STATS & BADGES
// =========================================================================
function recordStudentAnswer(sIdx, q, isCorrect, ms){
  if (sIdx < 0 || sIdx > 3) return;
  const st = state.students[sIdx];
  st.total++;
  st.totalMs += Math.min(ms || 4000, 30000);
  const topic = q[2] || "General";
  if (!st.topicStats[topic]) st.topicStats[topic] = { c: 0, t: 0 };
  st.topicStats[topic].t++;
  if (isCorrect) {
    st.correct++;
    st.topicStats[topic].c++;
    st.streak++;
    const pts = state.settings.doublePoints ? 20 : 10;
    st.xp += pts;
    // Remove from mistakes if mastered
    st.mistakes = st.mistakes.filter(id => id !== q[0]);
  } else {
    st.streak = 0;
    if (!st.mistakes.includes(q[0])) st.mistakes.push(q[0]);
  }
  checkBadges(st);
  saveState();
}

function checkBadges(st){
  const grant = (id) => { if (!st.badges.includes(id)) st.badges.push(id); };
  if (st.xp >= 100) grant("xp_100");
  if (st.xp >= 500) grant("xp_500");
  if (st.streak >= 5) grant("streak_5");
  if (st.savedWords.length >= 5) grant("vocab_5");
}

function getWeakestTopic(st){
  let worst = "None yet";
  let worstAcc = 101;
  Object.keys(st.topicStats || {}).forEach(k => {
    const o = st.topicStats[k];
    if (o.t >= 2) {
      const acc = Math.round((o.c / o.t) * 100);
      if (acc < worstAcc) { worstAcc = acc; worst = k + " (" + acc + "%)"; }
    }
  });
  return worst;
}

// =========================================================================
// 9. MAIN ROUTER & SCREEN RENDERER
// =========================================================================
let activeIntervals = [];
function clearActiveTimers(){
  activeIntervals.forEach(id => clearInterval(id));
  activeIntervals = [];
}

function renderApp(){
  const root = document.getElementById("appRoot");
  if (!root) return;
  if (currentScreen === "gate") renderLoginGate(root);
  else if (currentScreen === "student_doors") renderStudentDoors(root);
  else if (currentScreen === "triple_doors") renderTripleIDoors(root);
  else if (currentScreen === "door_stage") renderDoorStage(root);
  updateSyncPill();
}

// -------------------------------------------------------------------------
// SCREEN A: 5-CARD LOGIN GATE (A1, I1, A2, I2 + TRIPLE I FORCE)
// -------------------------------------------------------------------------
function renderLoginGate(root){
  const studentsHtml = state.students.map((st, idx) => {
    const acc = st.total ? Math.round((st.correct / st.total) * 100) : 0;
    return `
      <button class="login-card" style="background:${st.bg}" onclick="selectStudentLogin(${idx})">
        <div class="lc-badge">GRADE ${st.grade} • 2027</div>
        <div class="lc-avatar">${st.name}</div>
        <div class="lc-name">${st.name}</div>
        <div class="lc-meta">⭐ ${st.xp} XP &nbsp;•&nbsp; 🎯 ${acc}%</div>
        <div class="lc-lock">🔒 Tap &amp; Enter PIN</div>
      </button>
    `;
  }).join("");

  const tripleCard = state.settings.showTripleI ? `
    <button class="login-card triple-card" onclick="enterTripleIForce()">
      <img class="lc-photo-bg" src="${getPhotoSrc('jungle_scene')}" alt="Triple I Force Wild Safari">
      <div class="lc-photo-overlay">
        <div class="lc-badge" style="background:#F59E0B;color:#0F172A">AGES 3–6 • ENGLISH ONLY</div>
        <div class="lc-avatar" style="background:rgba(255,255,255,0.22);border:2px solid #FDE047">III</div>
        <div class="lc-name">TRIPLE I FORCE</div>
        <div class="lc-meta">🦁 Real Photos &amp; Sounds • ⭐ ${state.tripleStars}</div>
        <div class="lc-lock" style="background:#22C55E;color:#052E16">▶ Tap to Play (No PIN!)</div>
      </div>
    </button>
  ` : "";

  root.innerHTML = `
    <div class="gate-wrap">
      <header class="top-bar">
        <div class="brand">
          <span class="brand-logo">⚡</span>
          <div>
            <h1>AIIA FORCE <span class="ver">v5</span></h1>
            <p class="sub">Sri Lanka Bilingual Learning • Islamic Values • Offline PWA</p>
          </div>
        </div>
        <div class="top-actions">
          <span id="syncPill" class="sync-pill">Offline Ready</span>
          <button class="btn-admin" onclick="openMasterAdmin()">⚙️ Master Admin</button>
        </div>
      </header>
      <div class="gate-intro">
        <h2>Choose Your Profile to Enter</h2>
        <p>Students enter with their personal PIN. Little learners tap <strong>Triple I Force</strong> directly!</p>
      </div>
      <div class="five-cards-grid">
        ${studentsHtml}
        ${tripleCard}
      </div>
    </div>
  `;
}

window.selectStudentLogin = function(idx){
  playSfx("tap");
  const st = state.students[idx];
  openPinModal("Enter PIN for " + st.name + " (Grade " + st.grade + ")", st.pin, () => {
    activeUserIdx = idx;
    currentScreen = "student_doors";
    renderApp();
  });
};

window.enterTripleIForce = function(){
  playSfx("win");
  activeUserIdx = 99;
  currentScreen = "triple_doors";
  enterFullscreenSafe();
  speakText("Welcome to Triple I Force! Pick a door to play!", 0.92, 1.15);
  renderApp();
};

window.openMasterAdmin = function(){
  playSfx("tap");
  openPinModal("Master Admin PIN", state.adminPin, () => {
    currentDoor = "admin";
    currentScreen = "door_stage";
    renderApp();
  });
};

// -------------------------------------------------------------------------
// SCREEN B: STUDENT DOORS HOMEPAGE (Clean Doors -> Full-Screen Content)
// -------------------------------------------------------------------------
function renderStudentDoors(root){
  const st = state.students[activeUserIdx];
  const acc = st.total ? Math.round((st.correct / st.total) * 100) : 0;
  const clinicCount = st.mistakes.length;
  const doors = [
    { id: "quiz_arena", icon: "⚔️", title: "Quiz Arena", sub: "1P Fullscreen • 2P/3P/4P Tabletop Split • 1,154 Hard Qs", color: "linear-gradient(135deg,#1D4ED8,#3B82F6)", tag: "ZERO REPEAT" },
    { id: "exam_sim", icon: "📝", title: "SL Exam Simulator", sub: "Grade 5 (25Q) & Grade 7 (40Q) Timed Papers + Scorecard", color: "linear-gradient(135deg,#047857,#10B981)", tag: "TIMED TEST" },
    { id: "weak_clinic", icon: "🩺", title: "Weak-Spot Clinic", sub: "Adaptive Workout • " + (clinicCount ? clinicCount + " mistakes waiting" : "Targets weakest topics"), color: "linear-gradient(135deg,#B45309,#F59E0B)", tag: "ADAPTIVE AI" },
    { id: "stories", icon: "📖", title: "Tap-to-Learn Stories", sub: "6 Sri Lanka & Islamic Stories • Tap Any Word (EN + SI)", color: "linear-gradient(135deg,#6D28D9,#8B5CF6)", tag: "READ ALOUD" },
    { id: "games", icon: "🎮", title: "Bilingual Games", sub: "Word Bridge • Spelling Bee • Flashcards • Sentence Builder", color: "linear-gradient(135deg,#BE185D,#EC4899)", tag: "EN + SINHALA" },
    { id: "trophies", icon: "🏆", title: "Trophies & Word Bank", sub: st.badges.length + "/8 Badges • " + st.savedWords.length + " Saved Words", color: "linear-gradient(135deg,#0E7490,#06B6D4)", tag: "PROGRESS" }
  ];

  root.innerHTML = `
    <div class="doors-wrap">
      <header class="top-bar">
        <div class="brand">
          <button class="btn-back" onclick="handleGuardedBack()">⬅ Switch User (3x)</button>
          <div>
            <h2>Salam, ${st.name}! <span class="grade-pill">Grade ${st.grade}</span></h2>
            <p class="sub">⭐ ${st.xp} XP • 🔥 ${st.streak} Streak • 🎯 ${acc}% Accuracy</p>
          </div>
        </div>
        <div class="top-actions">
          <span id="syncPill" class="sync-pill">Offline Ready</span>
        </div>
      </header>
      ${st.mission ? `<div class="mission-banner"><span>🎯 <strong>Today's Mission:</strong> ${escapeHtml(st.mission)}</span></div>` : ""}
      <div class="doors-grid">
        ${doors.map(d => `
          <button class="door-card" style="background:${d.color}" onclick="openDoor('${d.id}')">
            <div class="door-top">
              <span class="door-icon">${d.icon}</span>
              <span class="door-tag">${d.tag}</span>
            </div>
            <h3>${d.title}</h3>
            <p>${d.sub}</p>
            <div class="door-enter">Open Full-Screen Door →</div>
          </button>
        `).join("")}
      </div>
    </div>
  `;
}

// -------------------------------------------------------------------------
// SCREEN C: TRIPLE I FORCE DOORS (Ages 3-6, 100% ENGLISH ONLY, REAL PHOTOS)
// -------------------------------------------------------------------------
function renderTripleIDoors(root){
  const doors = [
    { id: "t_jungle", photo: "jungle_scene", title: "Wild Jungle Explorer", sub: "Find 10 Real Wild Animals & Hear Real Sounds!", badge: "SEEK & FIND" },
    { id: "t_farm", photo: "farm_scene", title: "Farm & Vehicles World", sub: "11 Real Farm Animals, Train, Bus & Fire Truck!", badge: "EXPLORE" },
    { id: "t_trace", photo: "parrot", title: "ABC & 123 Tracing", sub: "Lucas-Style Finger Tracing with Phonics!", badge: "DRAW & LEARN" },
    { id: "t_cards", photo: "elephant", title: "Real Photo Word Cards", sub: "21 Real Photos • Word, Sound & Sentence!", badge: "FLASHCARDS" },
    { id: "t_balloons", photo: "peacock", title: "Balloon Pop Phonics", sub: "Pop ABC Letters, 123 Numbers & Colors!", badge: "LUCAS GAME" },
    { id: "t_soundquiz", photo: "lion", title: "Listen & Match Quiz", sub: "Hear a Real Animal Sound & Tap Its Photo!", badge: "SOUND GAME" }
  ];

  root.innerHTML = `
    <div class="triple-home">
      <header class="triple-bar">
        <div class="brand">
          <span style="font-size:2rem">🦁</span>
          <div>
            <h1>TRIPLE I FORCE</h1>
            <p style="margin:0;font-size:0.85rem;color:#FEF08A;font-weight:700">Ages 3–6 • English Play &amp; Learn World</p>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:10px">
          <div class="star-pill">⭐ ${state.tripleStars} Stars</div>
          <button class="btn-parent-lock" onclick="handleGuardedBack()">🔒 Parent Exit</button>
        </div>
      </header>
      <div class="triple-doors-grid">
        ${doors.map(d => `
          <button class="triple-door" onclick="openDoor('${d.id}')">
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

window.openDoor = function(doorId){
  playSfx("pop");
  currentDoor = doorId;
  currentScreen = "door_stage";
  enterFullscreenSafe();
  renderApp();
};
window.handleGuardedBack = handleGuardedBack;

// -------------------------------------------------------------------------
// SCREEN D: FULL-SCREEN DOOR STAGE DISPATCHER
// -------------------------------------------------------------------------
function renderDoorStage(root){
  clearActiveTimers();
  if (currentDoor === "quiz_arena") renderQuizSetup(root);
  else if (currentDoor === "exam_sim") renderExamSetup(root);
  else if (currentDoor === "weak_clinic") renderWeakClinic(root);
  else if (currentDoor === "stories") renderStoriesDoor(root);
  else if (currentDoor === "games") renderGamesDoor(root);
  else if (currentDoor === "trophies") renderTrophiesDoor(root);
  else if (currentDoor === "admin") renderAdminDoor(root);
  else if (currentDoor === "t_jungle") renderTripleScene(root, "jungle");
  else if (currentDoor === "t_farm") renderTripleScene(root, "farm");
  else if (currentDoor === "t_trace") renderTripleTracing(root);
  else if (currentDoor === "t_cards") renderTripleCards(root);
  else if (currentDoor === "t_balloons") renderTripleBalloons(root);
  else if (currentDoor === "t_soundquiz") renderTripleSoundQuiz(root);
}

function stageHeader(title, extraHtml, isKids){
  return `
    <div class="stage-bar ${isKids ? 'kids-bar' : ''}">
      <button class="btn-back" onclick="handleGuardedBack()">⬅ Back (3x)</button>
      <h2 class="stage-title">${title}</h2>
      <div class="stage-right">${extraHtml || ""}</div>
    </div>
  `;
}

// =========================================================================
// 10. DOOR 1: ADAPTIVE 1P / 2P / 3P / 4P QUIZ ARENA (1,154 ZERO-REPEAT Qs)
// =========================================================================
let arenaCfg = { players: 1, timer: 10, topic: "ALL", rounds: 10, selectedIndices: [0] };
let arenaState = null;

function renderQuizSetup(root){
  if (activeUserIdx >= 0 && activeUserIdx < 4 && !arenaCfg.selectedIndices.includes(activeUserIdx)) {
    arenaCfg.selectedIndices = [activeUserIdx];
  }
  const allQs = getAllQuestions();
  const topics = ["ALL"].concat(Array.from(new Set(allQs.map(q => q[2]))).sort());
  const seenCount = Object.keys(state.seenIds || {}).length;

  root.innerHTML = `
    <div class="fs-stage">
      ${stageHeader("⚔️ Adaptive Quiz Arena", `<span class="pill-info">${allQs.length} Unique Qs • ${seenCount} Played</span>`)}
      <div class="setup-body">
        <div class="setup-card">
          <h3>1. Players &amp; Screen Layout</h3>
          <div class="opt-row">
            ${[1,2,3,4].map(n => `
              <button class="opt-btn ${arenaCfg.players===n?'active':''}" onclick="setArenaPlayers(${n})">
                ${n}P ${n===1?'(Fullscreen)':n===2?'(Half Split 180°)':n===3?'(1 Top + 2 Bot)':'(4 Corners)'}
              </button>
            `).join("")}
          </div>
          <h3>2. Choose Competitors (${arenaCfg.players})</h3>
          <div class="opt-row">
            ${state.students.map((s,i) => `
              <button class="opt-btn ${arenaCfg.selectedIndices.includes(i)?'active':''}" onclick="toggleArenaPlayer(${i})">
                ${s.name} (G${s.grade})
              </button>
            `).join("")}
          </div>
          <h3>3. Topic &amp; Speed Timer</h3>
          <div class="opt-row">
            <select class="sel-input" onchange="arenaCfg.topic=this.value">
              ${topics.map(t => `<option value="${t}" ${arenaCfg.topic===t?'selected':''}>${t}</option>`).join("")}
            </select>
            ${[5,10,15].map(sec => `
              <button class="opt-btn ${arenaCfg.timer===sec?'active':''}" onclick="arenaCfg.timer=${sec};renderApp()">⏱ ${sec}s</button>
            `).join("")}
            ${[10,15,20].map(r => `
              <button class="opt-btn ${arenaCfg.rounds===r?'active':''}" onclick="arenaCfg.rounds=${r};renderApp()">${r} Qs</button>
            `).join("")}
          </div>
          <button class="btn-launch" onclick="startArenaCountdown()">🚀 Launch Arena Battle!</button>
        </div>
      </div>
    </div>
  `;
}

window.setArenaPlayers = function(n){
  arenaCfg.players = n;
  const list = [];
  if (activeUserIdx >= 0 && activeUserIdx < 4) list.push(activeUserIdx);
  for (let i = 0; i < 4 && list.length < n; i++) if (!list.includes(i)) list.push(i);
  arenaCfg.selectedIndices = list;
  renderApp();
};

window.toggleArenaPlayer = function(i){
  const idx = arenaCfg.selectedIndices.indexOf(i);
  if (idx >= 0 && arenaCfg.selectedIndices.length > 1) arenaCfg.selectedIndices.splice(idx, 1);
  else if (idx < 0 && arenaCfg.selectedIndices.length < arenaCfg.players) arenaCfg.selectedIndices.push(i);
  else if (idx < 0) { arenaCfg.selectedIndices.shift(); arenaCfg.selectedIndices.push(i); }
  renderApp();
};

function pickZeroRepeatQuestions(count, topic, gradeFilter){
  let pool = getAllQuestions().filter(q => (topic === "ALL" || q[2] === topic) && (!gradeFilter || q[1] === gradeFilter || q[1] === 0));
  if (pool.length === 0) pool = getAllQuestions();
  let unseen = pool.filter(q => !state.seenIds[q[0]]);
  if (unseen.length < count) {
    // Pool exhausted: reset only this pool's seen flags
    pool.forEach(q => delete state.seenIds[q[0]]);
    unseen = pool.slice();
  }
  shuffleArr(unseen);
  const chosen = unseen.slice(0, count);
  chosen.forEach(q => { state.seenIds[q[0]] = 1; });
  saveState();
  return chosen;
}

window.startArenaCountdown = function(){
  const qs = pickZeroRepeatQuestions(arenaCfg.rounds, arenaCfg.topic, null);
  const players = arenaCfg.selectedIndices.slice(0, arenaCfg.players).map(sIdx => ({
    sIdx: sIdx,
    name: state.students[sIdx].name,
    grade: state.students[sIdx].grade,
    color: state.students[sIdx].color,
    score: 0,
    answered: false,
    lastResult: ""
  }));
  arenaState = { qs, idx: 0, players, timeLeft: arenaCfg.timer, qStartMs: Date.now(), locked: false, shuffledOpts: [] };
  const root = document.getElementById("appRoot");
  root.innerHTML = `<div class="countdown-screen"><div id="cdNum" class="cd-num">3</div></div>`;
  let c = 3;
  playTone(440, 0.15, "triangle", 0.2);
  const iv = setInterval(() => {
    c--;
    const el = document.getElementById("cdNum");
    if (c > 0) { if (el) el.textContent = String(c); playTone(520 + (3-c)*80, 0.15, "triangle", 0.2); }
    else if (c === 0) { if (el) el.textContent = "GO!"; playSfx("ok"); }
    else { clearInterval(iv); loadArenaQuestion(); }
  }, 650);
  activeIntervals.push(iv);
};

function loadArenaQuestion(){
  clearActiveTimers();
  if (arenaState.idx >= arenaState.qs.length) { renderArenaPodium(); return; }
  const q = arenaState.qs[arenaState.idx];
  const opts = q[4].map((txt, i) => ({ txt, isCorrect: i === 0 }));
  shuffleArr(opts);
  arenaState.shuffledOpts = opts;
  arenaState.timeLeft = arenaCfg.timer;
  arenaState.qStartMs = Date.now();
  arenaState.locked = false;
  arenaState.players.forEach(p => { p.answered = false; p.lastResult = ""; });
  renderArenaBoard();
  const iv = setInterval(() => {
    arenaState.timeLeft--;
    document.querySelectorAll(".arena-timer").forEach(el => el.textContent = "⏱ " + arenaState.timeLeft + "s");
    if (arenaState.timeLeft <= 0) {
      clearInterval(iv);
      advanceArenaQuestion();
    }
  }, 1000);
  activeIntervals.push(iv);
}

function renderArenaBoard(){
  const root = document.getElementById("appRoot");
  const q = arenaState.qs[arenaState.idx];
  const n = arenaState.players.length;
  const gridClass = n === 1 ? "arena-1p" : n === 2 ? "arena-2p" : n === 3 ? "arena-3p" : "arena-4p";
  const panels = arenaState.players.map((p, pi) => {
    const rot = (n === 2 && pi === 0) || (n === 3 && pi === 0) || (n === 4 && pi < 2);
    const spanFull = (n === 3 && pi === 0) ? "span-2" : "";
    return `
      <div class="arena-pane ${rot ? 'rot-180' : ''} ${spanFull}" style="border-color:${p.color}">
        <div class="ap-head" style="background:${p.color}">
          <span>${p.name} (G${p.grade}) • ${p.score} pts</span>
          <span>Q${arenaState.idx+1}/${arenaState.qs.length}</span>
          <span class="arena-timer">⏱ ${arenaState.timeLeft}s</span>
        </div>
        <div class="ap-q">${escapeHtml(q[3])}</div>
        <div class="ap-opts">
          ${arenaState.shuffledOpts.map((o, oi) => `
            <button class="ap-opt ${p.answered ? (o.isCorrect ? 'opt-ok' : 'opt-dim') : ''}"
              ${p.answered ? 'disabled' : ''}
              onclick="answerArena(${pi},${oi})">${escapeHtml(o.txt)}</button>
          `).join("")}
        </div>
        ${p.lastResult ? `<div class="ap-fb">${p.lastResult}</div>` : ""}
      </div>
    `;
  }).join("");
  root.innerHTML = `
    <div class="arena-shell">
      <button class="arena-exit-fab" onclick="handleGuardedBack()">⬅ 3x</button>
      <div class="arena-grid ${gridClass}">${panels}</div>
    </div>
  `;
}

window.answerArena = function(pi, oi){
  const p = arenaState.players[pi];
  if (!p || p.answered) return;
  const q = arenaState.qs[arenaState.idx];
  const o = arenaState.shuffledOpts[oi];
  const ms = Date.now() - arenaState.qStartMs;
  p.answered = true;
  if (o.isCorrect) {
    const bonus = Math.max(5, arenaState.timeLeft * 2) * (state.settings.doublePoints ? 2 : 1);
    p.score += bonus;
    p.lastResult = "✅ Correct! +" + bonus + " pts";
    playSfx("ok");
  } else {
    p.lastResult = "❌ " + q[4][0];
    playSfx("no");
  }
  recordStudentAnswer(p.sIdx, q, o.isCorrect, ms);
  renderArenaBoard();
  if (arenaState.players.every(pl => pl.answered)) {
    clearActiveTimers();
    setTimeout(advanceArenaQuestion, 900);
  }
};

function advanceArenaQuestion(){
  arenaState.idx++;
  loadArenaQuestion();
}

function renderArenaPodium(){
  clearActiveTimers();
  playSfx("win");
  launchConfetti();
  const sorted = arenaState.players.slice().sort((a,b) => b.score - a.score);
  if (sorted[0]) {
    const winSt = state.students[sorted[0].sIdx];
    if (winSt && !winSt.badges.includes("first_win")) { winSt.badges.push("first_win"); saveState(); }
  }
  enqueueSync("quiz_arena", { winner: sorted[0]?.name, scores: sorted.map(p => ({ n: p.name, s: p.score })) });
  const root = document.getElementById("appRoot");
  root.innerHTML = `
    <div class="fs-stage">
      ${stageHeader("🏆 Arena Winner Podium", "")}
      <div class="podium-wrap">
        <div class="podium-crown">👑</div>
        <h2>${sorted[0].name} Wins!</h2>
        <div class="podium-list">
          ${sorted.map((p, i) => `
            <div class="podium-row" style="border-left:6px solid ${p.color}">
              <span class="p-rank">#${i+1}</span>
              <span class="p-name">${p.name} (Grade ${p.grade})</span>
              <span class="p-pts">${p.score} pts</span>
            </div>
          `).join("")}
        </div>
        <div class="opt-row" style="justify-content:center;margin-top:24px">
          <button class="btn-launch" onclick="startArenaCountdown()">🔄 Play Again</button>
          <button class="opt-btn" onclick="renderQuizSetup(document.getElementById('appRoot'))">⚙️ Change Setup</button>
        </div>
      </div>
    </div>
  `;
}

// =========================================================================
// 11. DOOR 2: SRI LANKA EXAM SIMULATOR (25Q Grade 5 / 40Q Grade 7)
// =========================================================================
let examState = null;

function renderExamSetup(root){
  const st = state.students[activeUserIdx] || state.students[0];
  root.innerHTML = `
    <div class="fs-stage">
      ${stageHeader("📝 Sri Lanka Exam Simulator", `<span class="pill-info">${st.name} • Grade ${st.grade}</span>`)}
      <div class="setup-body">
        <div class="setup-card">
          <h3>Choose Exam Paper Mode</h3>
          <p class="muted">Includes live exam countdown timer, Question Jump Grid, Flag for Review, and official Topic-by-Topic Scorecard.</p>
          <div class="exam-presets">
            <button class="door-card" style="background:linear-gradient(135deg,#047857,#10B981)" onclick="startExam(25,20,'Grade 5 Scholarship Style')">
              <h3>🎓 Grade 5 Scholarship Style</h3>
              <p>25 Timed Hard Questions • 20 Minutes • Mixed Syllabus</p>
            </button>
            <button class="door-card" style="background:linear-gradient(135deg,#1D4ED8,#3B82F6)" onclick="startExam(40,30,'Grade 7 Term Test Style')">
              <h3>📘 Grade 7 Term Test Style</h3>
              <p>40 Timed Hard Questions • 30 Minutes • Full Syllabus</p>
            </button>
            <button class="door-card" style="background:linear-gradient(135deg,#7C3AED,#A855F7)" onclick="startExam(15,10,'Quick English & Islamic Mock')">
              <h3>⚡ Quick 15-Question Mock</h3>
              <p>15 Hard Questions • 10 Minutes • Fast Practice</p>
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

window.startExam = function(count, mins, label){
  const qs = pickZeroRepeatQuestions(count, "ALL", null).map(q => {
    const opts = q[4].map((t, i) => ({ txt: t, isCorrect: i === 0 }));
    shuffleArr(opts);
    return { q, opts, chosen: -1, flagged: false };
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
  const answered = examState.items.filter(x => x.chosen >= 0).length;
  root.innerHTML = `
    <div class="fs-stage">
      ${stageHeader("📝 " + examState.label, `<span id="examClock" class="pill-warn">${formatMMSS(examState.secLeft)}</span><button class="btn-submit-exam" onclick="submitExam()">Submit (${answered}/${examState.items.length})</button>`)}
      <div class="exam-layout">
        <div class="exam-main">
          <div class="exam-q-head">
            <span class="pill-info">Question ${examState.idx+1} of ${examState.items.length} • ${cur.q[2]}</span>
            <button class="opt-btn ${cur.flagged?'active':''}" onclick="toggleExamFlag()">${cur.flagged?'🚩 Flagged':'🏳 Flag for Review'}</button>
          </div>
          <h3 class="exam-stem">${escapeHtml(cur.q[3])}</h3>
          <div class="exam-opts">
            ${cur.opts.map((o, i) => `
              <button class="exam-opt ${cur.chosen===i?'selected':''}" onclick="pickExamOpt(${i})">
                <span class="opt-letter">${String.fromCharCode(65+i)}</span> ${escapeHtml(o.txt)}
              </button>
            `).join("")}
          </div>
          <div class="exam-nav">
            <button class="opt-btn" ${examState.idx===0?'disabled':''} onclick="jumpExam(${examState.idx-1})">⬅ Previous</button>
            <button class="btn-launch" style="margin:0;padding:12px 24px" onclick="jumpExam(${Math.min(examState.items.length-1, examState.idx+1)})">Next ➡</button>
          </div>
        </div>
        <div class="exam-grid-box">
          <h4>Question Jump Grid</h4>
          <div class="jump-grid">
            ${examState.items.map((it, i) => `
              <button class="jg-btn ${i===examState.idx?'cur':''} ${it.chosen>=0?'ans':''} ${it.flagged?'flg':''}" onclick="jumpExam(${i})">${i+1}</button>
            `).join("")}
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
  let score = 0;
  const byTopic = {};
  examState.items.forEach(it => {
    const ok = it.chosen >= 0 && it.opts[it.chosen].isCorrect;
    if (ok) score++;
    const tp = it.q[2];
    if (!byTopic[tp]) byTopic[tp] = { c: 0, t: 0 };
    byTopic[tp].t++;
    if (ok) byTopic[tp].c++;
    if (activeUserIdx >= 0 && activeUserIdx < 4) recordStudentAnswer(activeUserIdx, it.q, ok, 5000);
  });
  const pct = Math.round((score / examState.items.length) * 100);
  if (activeUserIdx >= 0 && activeUserIdx < 4) {
    const st = state.students[activeUserIdx];
    if (!st.badges.includes("exam_pass")) st.badges.push("exam_pass");
    saveState();
  }
  enqueueSync("exam_sim", { label: examState.label, score, total: examState.items.length, pct });
  if (pct >= 70) { playSfx("win"); launchConfetti(); }
  const root = document.getElementById("appRoot");
  root.innerHTML = `
    <div class="fs-stage">
      ${stageHeader("🎓 Official Exam Scorecard", `<span class="pill-info">${pct}%</span>`)}
      <div class="setup-body">
        <div class="setup-card">
          <h2>Score: ${score} / ${examState.items.length} (${pct}%)</h2>
          <h3>Topic Breakdown</h3>
          <div class="topic-bars">
            ${Object.keys(byTopic).map(k => {
              const p = Math.round((byTopic[k].c / byTopic[k].t) * 100);
              return `<div class="tbar-row"><span>${k}</span><div class="tbar-track"><div class="tbar-fill" style="width:${p}%"></div></div><strong>${byTopic[k].c}/${byTopic[k].t} (${p}%)</strong></div>`;
            }).join("")}
          </div>
          <h3>Missed Questions Review</h3>
          <div class="review-list">
            ${examState.items.filter(it => !(it.chosen >= 0 && it.opts[it.chosen].isCorrect)).slice(0, 12).map(it => `
              <div class="rev-item">
                <div><strong>${escapeHtml(it.q[3])}</strong></div>
                <div style="color:#34D399">Correct: ${escapeHtml(it.q[4][0])}</div>
                ${it.q[5] ? `<div class="muted">${escapeHtml(it.q[5])}</div>` : ""}
              </div>
            `).join("") || "<p style='color:#34D399'>Perfect paper! Zero mistakes!</p>"}
          </div>
          <button class="btn-launch" onclick="renderExamSetup(document.getElementById('appRoot'))">📝 Take Another Paper</button>
        </div>
      </div>
    </div>
  `;
};

// =========================================================================
// 12. DOOR 3: SMART WEAK-SPOT CLINIC (Per-Student Adaptive Difficulty)
// =========================================================================
let clinicQ = null;
let clinicOpts = [];
let clinicAnswered = false;
let clinicFixedCount = 0;

function renderWeakClinic(root){
  const st = state.students[activeUserIdx] || state.students[0];
  const allQs = getAllQuestions();
  let pool = [];
  if (st.mistakes.length > 0) {
    const idSet = new Set(st.mistakes);
    pool = allQs.filter(q => idSet.has(q[0]));
  }
  if (pool.length === 0) {
    // Pick from student's weakest topic or grade level
    let weakTopic = null, minAcc = 101;
    Object.keys(st.topicStats || {}).forEach(k => {
      const o = st.topicStats[k];
      if (o.t > 0 && (o.c/o.t)*100 < minAcc) { minAcc = (o.c/o.t)*100; weakTopic = k; }
    });
    pool = allQs.filter(q => !weakTopic || q[2] === weakTopic);
  }
  clinicQ = pool[Math.floor(Math.random() * pool.length)];
  clinicOpts = clinicQ[4].map((t,i) => ({ txt: t, isCorrect: i === 0 }));
  shuffleArr(clinicOpts);
  clinicAnswered = false;
  drawClinic(root, st);
}

function drawClinic(root, st){
  root.innerHTML = `
    <div class="fs-stage">
      ${stageHeader("🩺 Smart Weak-Spot Clinic", `<span class="pill-warn">${st.mistakes.length} Mistakes in Clinic</span>`)}
      <div class="setup-body">
        <div class="setup-card">
          <div class="pill-info" style="display:inline-block;margin-bottom:10px">${clinicQ[2]} • Adaptive Target for ${st.name}</div>
          <h3 class="exam-stem">${escapeHtml(clinicQ[3])}</h3>
          <div class="exam-opts">
            ${clinicOpts.map((o,i) => `
              <button class="exam-opt ${clinicAnswered ? (o.isCorrect ? 'opt-ok' : 'opt-dim') : ''}" ${clinicAnswered?'disabled':''} onclick="answerClinic(${i})">
                ${escapeHtml(o.txt)}
              </button>
            `).join("")}
          </div>
          <div id="clinicFb" style="margin-top:14px"></div>
          ${clinicAnswered ? `<button class="btn-launch" onclick="renderWeakClinic(document.getElementById('appRoot'))">Next Adaptive Question →</button>` : ""}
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
  if (ok) {
    playSfx("ok");
    clinicFixedCount++;
    if (clinicFixedCount >= 3 && !st.badges.includes("clinic_fix")) { st.badges.push("clinic_fix"); saveState(); }
  } else {
    playSfx("no");
  }
  drawClinic(document.getElementById("appRoot"), st);
  const fb = document.getElementById("clinicFb");
  if (fb) fb.innerHTML = (ok ? "<div class='fb-ok'>✅ Mastered! Removed from Mistake Clinic.</div>" : "<div class='fb-no'>❌ Correct Answer: " + escapeHtml(clinicQ[4][0]) + "</div>") +
    (clinicQ[5] ? "<div class='muted' style='margin-top:6px'>💡 " + escapeHtml(clinicQ[5]) + "</div>" : "");
};

// =========================================================================
// 13. DOOR 4: TAP-TO-LEARN ENGLISH STORIES (EN + SINHALA + READ ALOUD)
// =========================================================================
let activeStoryIdx = 0;

function renderStoriesDoor(root){
  const stories = window.AIIA_CONTENT.stories || [];
  const s = stories[activeStoryIdx] || stories[0];
  const st = state.students[activeUserIdx] || state.students[0];
  const dict = window.AIIA_CONTENT.dict || {};
  const showSi = state.settings.bilingualSinhala;

  const parasHtml = s.paragraphs.map((p, pi) => {
    const tokens = p.split(/(\s+)/).map(tok => {
      const clean = tok.toLowerCase().replace(/[^a-z]/g, "");
      const hasDef = clean && dict[clean];
      if (!clean) return escapeHtml(tok);
      return `<span class="tap-word ${hasDef?'has-def':''}" onclick="tapStoryWord('${clean}','${escapeJs(tok.trim())}')">${escapeHtml(tok)}</span>`;
    }).join("");
    return `<p class="story-p" id="sp_${pi}">${tokens} <button class="btn-mini-spk" onclick="speakStoryPara(${pi})">🔊</button></p>`;
  }).join("");

  root.innerHTML = `
    <div class="fs-stage">
      ${stageHeader("📖 Tap-to-Learn Stories", `<span class="pill-info">Tap any word for EN${showSi?' + Sinhala':''}</span>`)}
      <div class="story-layout">
        <div class="story-tabs">
          ${stories.map((stItem, i) => `<button class="opt-btn ${i===activeStoryIdx?'active':''}" onclick="activeStoryIdx=${i};renderApp()">${escapeHtml(stItem.title)}</button>`).join("")}
        </div>
        <div class="story-card">
          <div class="pill-info">${escapeHtml(s.value || "Islamic Value")} • ${escapeHtml(s.level || "Grade 5–7")}</div>
          <h2>${escapeHtml(s.title)}</h2>
          <div style="margin:10px 0"><button class="opt-btn active" onclick="readWholeStory()">🔊 Read &amp; Highlight Story</button></div>
          <div class="story-text">${parasHtml}</div>
          <div id="wordPopup" class="word-popup" style="display:none"></div>
          ${s.quiz ? `
            <div class="story-check">
              <h4>Quick Comprehension Check</h4>
              <p>${escapeHtml(s.quiz.q)}</p>
              <div class="opt-row">
                ${s.quiz.opts.map((o, i) => `<button class="opt-btn" onclick="checkStoryQ(${i},${s.quiz.ans})">${escapeHtml(o)}</button>`).join("")}
              </div>
              <div id="storyQuizFb"></div>
            </div>
          ` : ""}
        </div>
      </div>
    </div>
  `;
}

window.tapStoryWord = function(clean, raw){
  speakText(raw, 0.88, 1.0);
  const dict = window.AIIA_CONTENT.dict || {};
  const entry = dict[clean];
  const box = document.getElementById("wordPopup");
  if (!box) return;
  box.style.display = "block";
  const showSi = state.settings.bilingualSinhala;
  if (entry) {
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <div>
          <strong style="font-size:1.25rem;color:#38BDF8">${escapeHtml(raw)}</strong>
          ${showSi && entry.si ? `<span class="si-badge">${escapeHtml(entry.si)}</span>` : ""}
          <div style="margin-top:4px">${escapeHtml(entry.en || entry.def || "")}</div>
        </div>
        <button class="btn-launch" style="margin:0;padding:8px 14px;font-size:0.85rem" onclick="saveVocabWord('${escapeJs(clean)}','${escapeJs(entry.en||"")}','${escapeJs(entry.si||"")}')">⭐ Save Word (+5 XP)</button>
      </div>
    `;
  } else {
    box.innerHTML = `<strong>${escapeHtml(raw)}</strong> — Pronounced aloud! Tap highlighted words for full bilingual EN + Sinhala definitions.`;
  }
};

window.saveVocabWord = function(word, en, si){
  const st = state.students[activeUserIdx];
  if (!st) return;
  if (!st.savedWords.some(w => w.w === word)) {
    st.savedWords.push({ w: word, en, si });
    st.xp += 5;
    checkBadges(st);
    saveState();
    playSfx("ok");
    showToast("Saved '" + word + "' (+5 XP)!", "#059669");
  } else {
    showToast("Already in your Word Bank!", "#334155");
  }
};

window.speakStoryPara = function(pi){
  const s = window.AIIA_CONTENT.stories[activeStoryIdx];
  document.querySelectorAll(".story-p").forEach(el => el.classList.remove("reading"));
  const el = document.getElementById("sp_" + pi);
  if (el) el.classList.add("reading");
  speakText(s.paragraphs[pi], 0.88, 1.0);
};

window.readWholeStory = function(){
  const s = window.AIIA_CONTENT.stories[activeStoryIdx];
  speakText(s.title + ". " + s.paragraphs.join(" "), 0.88, 1.0);
};

window.checkStoryQ = function(i, ans){
  const fb = document.getElementById("storyQuizFb");
  if (i === ans) {
    playSfx("ok");
    const st = state.students[activeUserIdx];
    if (st) { st.xp += 15; if (!st.badges.includes("story_1")) st.badges.push("story_1"); saveState(); }
    if (fb) fb.innerHTML = "<div class='fb-ok'>✅ Excellent comprehension! +15 XP</div>";
  } else {
    playSfx("no");
    if (fb) fb.innerHTML = "<div class='fb-no'>Try reading that paragraph again!</div>";
  }
};

// =========================================================================
// 14. DOOR 5: BILINGUAL OFFLINE GAMES (Flashcards, Spelling, Word Bridge, Sentences)
// =========================================================================
let activeGameTab = "flashcards";
let fcIdx = 0, fcFlipped = false;
let sentIdx = 0, sentBuilt = [];

function renderGamesDoor(root){
  const fcs = window.AIIA_CONTENT.flashcards || [];
  const sents = window.AIIA_CONTENT.sentences || [];
  const showSi = state.settings.bilingualSinhala;
  let body = "";

  if (activeGameTab === "flashcards") {
    const c = fcs[fcIdx % fcs.length];
    body = `
      <div class="setup-card" style="text-align:center">
        <div class="pill-info">Card ${(fcIdx % fcs.length)+1} / ${fcs.length}</div>
        <div class="flashcard ${fcFlipped?'flipped':''}" onclick="fcFlipped=!fcFlipped;renderApp()">
          <h2>${escapeHtml(c.word)}</h2>
          ${fcFlipped ? `
            <p style="font-size:1.15rem;color:#38BDF8">${escapeHtml(c.en)}</p>
            ${showSi ? `<p class="si-badge" style="font-size:1.2rem">${escapeHtml(c.si)}</p>` : ""}
            <p class="muted">"${escapeHtml(c.ex || "")}"</p>
          ` : `<p class="muted">Tap card to reveal English${showSi?' + Sinhala':''} meaning!</p>`}
        </div>
        <div class="opt-row" style="justify-content:center;margin-top:14px">
          <button class="opt-btn" onclick="speakText('${escapeJs(c.word)}',0.88,1)">🔊 Pronounce</button>
          <button class="btn-launch" style="margin:0;padding:10px 22px" onclick="fcIdx++;fcFlipped=false;renderApp()">Next Card →</button>
        </div>
      </div>
    `;
  } else if (activeGameTab === "spelling") {
    const c = fcs[fcIdx % fcs.length];
    body = `
      <div class="setup-card" style="text-align:center">
        <h3>🐝 Bilingual Spelling Bee</h3>
        <p style="font-size:1.1rem">${escapeHtml(c.en)}</p>
        ${showSi ? `<div class="si-badge" style="margin-bottom:12px">${escapeHtml(c.si)}</div>` : ""}
        <div style="margin:12px 0"><button class="opt-btn active" onclick="speakText('${escapeJs(c.word)}',0.82,1)">🔊 Hear Word</button></div>
        <input id="spellInp" class="text-input" placeholder="Type exact English spelling..." autocomplete="off">
        <div class="opt-row" style="justify-content:center;margin-top:12px">
          <button class="btn-launch" style="margin:0;padding:10px 22px" onclick="checkSpelling('${escapeJs(c.word)}')">Check Spelling</button>
          <button class="opt-btn" onclick="fcIdx++;renderApp()">Skip →</button>
        </div>
        <div id="spellFb" style="margin-top:12px"></div>
      </div>
    `;
  } else {
    const sc = sents[sentIdx % sents.length];
    const words = sc.words || sc.answer.split(" ");
    const remaining = words.filter(w => !sentBuilt.includes(w));
    body = `
      <div class="setup-card">
        <h3>🧩 Bilingual Sentence Builder</h3>
        ${showSi && sc.si ? `<div class="si-badge" style="margin-bottom:10px">${escapeHtml(sc.si)}</div>` : ""}
        <p class="muted">${escapeHtml(sc.hint || "Tap words in order to build the correct English sentence:")}</p>
        <div class="sent-drop">${sentBuilt.length ? sentBuilt.map(w => `<span class="word-chip active">${escapeHtml(w)}</span>`).join(" ") : "<span class='muted'>Tap words below...</span>"}</div>
        <div class="opt-row" style="margin-top:12px">
          ${remaining.map(w => `<button class="word-chip" onclick="addSentWord('${escapeJs(w)}')">${escapeHtml(w)}</button>`).join("")}
        </div>
        <div class="opt-row" style="margin-top:14px">
          <button class="opt-btn" onclick="sentBuilt=[];renderApp()">🔄 Clear</button>
          <button class="btn-launch" style="margin:0;padding:10px 22px" onclick="checkSentence('${escapeJs(sc.answer)}')">✅ Check</button>
          <button class="opt-btn" onclick="sentIdx++;sentBuilt=[];renderApp()">Next →</button>
        </div>
        <div id="sentFb" style="margin-top:10px"></div>
      </div>
    `;
  }

  root.innerHTML = `
    <div class="fs-stage">
      ${stageHeader("🎮 Bilingual Offline Games", "")}
      <div class="setup-body">
        <div class="opt-row" style="justify-content:center;margin-bottom:14px">
          <button class="opt-btn ${activeGameTab==='flashcards'?'active':''}" onclick="activeGameTab='flashcards';renderApp()">🃏 Flashcards</button>
          <button class="opt-btn ${activeGameTab==='spelling'?'active':''}" onclick="activeGameTab='spelling';renderApp()">🐝 Spelling Bee</button>
          <button class="opt-btn ${activeGameTab==='sentences'?'active':''}" onclick="activeGameTab='sentences';renderApp()">🧩 Sentence Builder</button>
        </div>
        ${body}
      </div>
    </div>
  `;
}

window.checkSpelling = function(ans){
  const val = (document.getElementById("spellInp")?.value || "").trim().toLowerCase();
  const fb = document.getElementById("spellFb");
  if (val === ans.toLowerCase()) {
    playSfx("ok");
    if (activeUserIdx >= 0 && activeUserIdx < 4) { state.students[activeUserIdx].xp += 10; saveState(); }
    if (fb) fb.innerHTML = "<div class='fb-ok'>✅ Perfect Spelling! +10 XP</div>";
    setTimeout(() => { fcIdx++; renderApp(); }, 1000);
  } else {
    playSfx("no");
    if (fb) fb.innerHTML = "<div class='fb-no'>Not quite! Correct: <strong>" + escapeHtml(ans) + "</strong></div>";
  }
};
window.addSentWord = function(w){ playSfx("tap"); sentBuilt.push(w); renderApp(); };
window.checkSentence = function(ans){
  const fb = document.getElementById("sentFb");
  if (sentBuilt.join(" ").toLowerCase() === ans.toLowerCase()) {
    playSfx("ok");
    speakText(ans, 0.9, 1);
    if (activeUserIdx >= 0 && activeUserIdx < 4) { state.students[activeUserIdx].xp += 15; saveState(); }
    if (fb) fb.innerHTML = "<div class='fb-ok'>✅ Brilliant Sentence! +15 XP</div>";
  } else {
    playSfx("no");
    if (fb) fb.innerHTML = "<div class='fb-no'>Try again! Target: " + escapeHtml(ans) + "</div>";
  }
};

// =========================================================================
// 15. DOOR 6: TROPHIES & SAVED WORD BANK
// =========================================================================
function renderTrophiesDoor(root){
  const st = state.students[activeUserIdx] || state.students[0];
  root.innerHTML = `
    <div class="fs-stage">
      ${stageHeader("🏆 " + st.name + "'s Trophies & Word Bank", `<span class="pill-info">⭐ ${st.xp} XP</span>`)}
      <div class="setup-body">
        <div class="setup-card">
          <h3>Achievement Badges (${st.badges.length} / ${BADGES_DEF.length})</h3>
          <div class="badges-grid">
            ${BADGES_DEF.map(b => {
              const unlocked = st.badges.includes(b.id);
              return `<div class="badge-card ${unlocked?'unlocked':''}"><div class="b-ic">${b.icon}</div><strong>${b.name}</strong><p>${b.desc}</p></div>`;
            }).join("")}
          </div>
          <h3 style="margin-top:22px">Saved Bilingual Word Bank (${st.savedWords.length})</h3>
          <div class="review-list">
            ${st.savedWords.map(w => `
              <div class="rev-item" style="display:flex;justify-content:space-between;align-items:center">
                <div><strong>${escapeHtml(w.w)}</strong> ${w.si?`<span class="si-badge">${escapeHtml(w.si)}</span>`:""} — ${escapeHtml(w.en)}</div>
                <button class="btn-mini-spk" onclick="speakText('${escapeJs(w.w)}',0.88,1)">🔊</button>
              </div>
            `).join("") || "<p class='muted'>Tap words in Tap-to-Learn Stories to build your personal bilingual dictionary!</p>"}
          </div>
        </div>
      </div>
    </div>
  `;
}

// =========================================================================
// 16. TRIPLE I FORCE v5 (100% ENGLISH ONLY — ZERO SINHALA — LUCAS INSPIRED)
// =========================================================================

// --- TRIPLE I DOOR 1 & 2: COMPLICATED REALISTIC SEEK-AND-FIND PANORAMAS ---
let sceneMode = "explore"; // explore | quest
let sceneTapCounts = {};
let questTarget = null;
let sceneActiveInfo = null;

function renderTripleScene(root, which){
  const items = which === "jungle" ? window.AIIA_CONTENT.jungleHotspots : window.AIIA_CONTENT.farmHotspots;
  const imgKey = which === "jungle" ? "jungle_scene" : "farm_scene";
  const title = which === "jungle" ? "🦁 Wild Jungle Explorer" : "🚜 Farm & Vehicles World";
  if (sceneMode === "quest" && (!questTarget || !items.some(x => x.id === questTarget.id))) {
    questTarget = items[Math.floor(Math.random() * items.length)];
    setTimeout(() => speakText("Can you find the " + questTarget.name + "?", 0.9, 1.15), 250);
  }

  root.innerHTML = `
    <div class="fs-stage kids-stage">
      ${stageHeader(title, `
        <button class="opt-btn ${sceneMode==='explore'?'active':''}" onclick="setSceneMode('explore','${which}')">🔍 Explore</button>
        <button class="opt-btn ${sceneMode==='quest'?'active':''}" onclick="setSceneMode('quest','${which}')">🎯 Find It Game!</button>
        <span class="star-pill">⭐ ${state.tripleStars}</span>
      `, true)}
      ${sceneMode === "quest" && questTarget ? `
        <div class="quest-banner" onclick="speakText('Can you find the ${escapeJs(questTarget.name)}?',0.9,1.15)">
          🔊 <strong>FIND THE ${questTarget.name.toUpperCase()}!</strong> <span style="font-size:0.85rem">(Tap here to hear again)</span>
        </div>
      ` : `
        <div class="quest-banner" style="background:#0284C7">
          👆 Tap any animal or vehicle! <strong>Tap 1:</strong> Name • <strong>Tap 2:</strong> Real Sound • <strong>Tap 3:</strong> Fun Sentence!
        </div>
      `}
      <div class="panorama-wrap">
        <div class="panorama-box">
          <img class="panorama-img" src="${getPhotoSrc(imgKey)}" alt="${title}">
          ${items.map(it => `
            <button class="hotspot-pin ${sceneActiveInfo && sceneActiveInfo.id===it.id ? 'active' : ''}"
              style="left:${it.x}%;top:${it.y}%"
              onclick="tapPanoramaItem('${which}','${it.id}')"
              aria-label="${it.name}">
              <span class="pin-pulse"></span>
              <span class="pin-dot"></span>
            </button>
          `).join("")}
        </div>
      </div>
      ${sceneActiveInfo ? `
        <div class="scene-info-card">
          <img src="${getPhotoSrc(sceneActiveInfo.id)}" alt="${sceneActiveInfo.name}">
          <div>
            <h3>${sceneActiveInfo.name}</h3>
            <p>${sceneActiveInfo.sentence}</p>
          </div>
          <button class="btn-launch" style="margin:0;padding:10px 18px" onclick="playRealAnimalSound('${sceneActiveInfo.id}')">🔊 Sound</button>
        </div>
      ` : ""}
    </div>
  `;
}

window.setSceneMode = function(m, which){
  sceneMode = m;
  questTarget = null;
  sceneActiveInfo = null;
  renderTripleScene(document.getElementById("appRoot"), which);
};

window.tapPanoramaItem = function(which, id){
  const items = which === "jungle" ? window.AIIA_CONTENT.jungleHotspots : window.AIIA_CONTENT.farmHotspots;
  const it = items.find(x => x.id === id);
  if (!it) return;
  sceneActiveInfo = it;

  if (sceneMode === "quest" && questTarget) {
    if (it.id === questTarget.id) {
      state.tripleStars++;
      saveState();
      playSfx("win");
      launchConfetti();
      playRealAnimalSound(it.id);
      setTimeout(() => {
        speakText("Yay! You found the " + it.name + "!", 0.95, 1.2);
        const others = items.filter(x => x.id !== it.id);
        questTarget = others[Math.floor(Math.random() * others.length)];
        setTimeout(() => {
          renderTripleScene(document.getElementById("appRoot"), which);
          speakText("Now find the " + questTarget.name + "!", 0.9, 1.15);
        }, 1600);
      }, 650);
    } else {
      playSfx("tap");
      speakText("That is the " + it.name + "! Try to find the " + questTarget.name + "!", 0.92, 1.1);
    }
    renderTripleScene(document.getElementById("appRoot"), which);
    return;
  }

  // Explore Mode: 1st tap = English Name, 2nd tap = Real Sound, 3rd+ = Cycles Sound & Sentence
  const c = (sceneTapCounts[id] || 0) + 1;
  sceneTapCounts[id] = c;
  if (c === 1) {
    playSfx("pop");
    speakText(it.name, 0.88, 1.15);
  } else if (c === 2) {
    playRealAnimalSound(it.id);
  } else if (c % 2 === 1) {
    speakText(it.sentence, 0.88, 1.1);
  } else {
    playRealAnimalSound(it.id);
  }
  renderTripleScene(document.getElementById("appRoot"), which);
};

// --- TRIPLE I DOOR 3: LUCAS-STYLE ABC & 123 FINGER TRACING STUDIO ---
const TRACE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890".split("");
const PHONICS_MAP = {
  A:"A is for Apple!", B:"B is for Bear!", C:"C is for Cat!", D:"D is for Dog!", E:"E is for Elephant!",
  F:"F is for Frog!", G:"G is for Goat!", H:"H is for Horse!", I:"I is for Iguana!", J:"J is for Jungle!",
  K:"K is for Kite!", L:"L is for Lion!", M:"M is for Monkey!", N:"N is for Nest!", O:"O is for Owl!",
  P:"P is for Peacock!", Q:"Q is for Queen!", R:"R is for Rooster!", S:"S is for Sun!", T:"T is for Tiger!",
  U:"U is for Umbrella!", V:"V is for Van!", W:"W is for Whale!", X:"X is for Xylophone!", Y:"Y is for Yak!", Z:"Z is for Zebra!",
  "1":"One!", "2":"Two!", "3":"Three!", "4":"Four!", "5":"Five!", "6":"Six!", "7":"Seven!", "8":"Eight!", "9":"Nine!", "0":"Zero!"
};
let traceIdx = 0;
let traceColor = "#EF4444";
let traceStrokes = 0;

function renderTripleTracing(root){
  const ch = TRACE_CHARS[traceIdx];
  const ph = PHONICS_MAP[ch] || ch;
  const colors = ["#EF4444","#F59E0B","#10B981","#3B82F6","#8B5CF6","#EC4899"];
  root.innerHTML = `
    <div class="fs-stage kids-stage">
      ${stageHeader("✏️ ABC & 123 Tracing Studio", `<span class="star-pill">⭐ ${state.tripleStars}</span>`, true)}
      <div class="trace-wrap">
        <div class="trace-top">
          <button class="kids-big-btn" onclick="stepTrace(-1)">⬅</button>
          <div class="trace-phonics" onclick="speakText('${escapeJs(ph)}',0.88,1.15)">🔊 ${ph}</div>
          <button class="kids-big-btn" onclick="stepTrace(1)">➡</button>
        </div>
        <div class="trace-canvas-box">
          <canvas id="traceCanvas" width="560" height="360"></canvas>
        </div>
        <div class="trace-tools">
          ${colors.map(c => `<button class="crayon-btn ${traceColor===c?'active':''}" style="background:${c}" onclick="traceColor='${c}';renderTripleTracing(document.getElementById('appRoot'))"></button>`).join("")}
          <button class="opt-btn" onclick="initTraceCanvas()">🧽 Clear</button>
          <button class="btn-launch" style="margin:0;padding:10px 22px" onclick="finishTraceChar()">⭐ Done!</button>
        </div>
      </div>
    </div>
  `;
  initTraceCanvas();
  speakText(ph, 0.88, 1.15);
}

window.stepTrace = function(d){
  traceIdx = (traceIdx + d + TRACE_CHARS.length) % TRACE_CHARS.length;
  traceStrokes = 0;
  renderTripleTracing(document.getElementById("appRoot"));
};

window.finishTraceChar = function(){
  state.tripleStars++;
  saveState();
  playSfx("win");
  launchConfetti();
  speakText("Great job! " + (PHONICS_MAP[TRACE_CHARS[traceIdx]] || ""), 0.92, 1.2);
  setTimeout(() => stepTrace(1), 1300);
};

window.initTraceCanvas = function(){
  const canvas = document.getElementById("traceCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const ch = TRACE_CHARS[traceIdx];
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  // Friendly ruled guide lines
  ctx.strokeStyle = "#CBD5E1"; ctx.lineWidth = 2; ctx.setLineDash([8,8]);
  ctx.beginPath(); ctx.moveTo(20, 70); ctx.lineTo(540, 70); ctx.moveTo(20, 290); ctx.lineTo(540, 290); ctx.stroke();
  ctx.setLineDash([]);
  // Giant dashed guide letter
  ctx.font = "900 260px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#E2E8F0";
  ctx.fillText(ch, canvas.width/2, canvas.height/2 + 10);
  ctx.strokeStyle = "#94A3B8"; ctx.lineWidth = 4; ctx.setLineDash([10, 10]);
  ctx.strokeText(ch, canvas.width/2, canvas.height/2 + 10);
  ctx.setLineDash([]);

  let drawing = false;
  const getPt = (e) => {
    const r = canvas.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    return { x: (t.clientX - r.left) * (canvas.width / r.width), y: (t.clientY - r.top) * (canvas.height / r.height) };
  };
  const start = (e) => { e.preventDefault(); drawing = true; const p = getPt(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
  const move = (e) => {
    if (!drawing) return;
    e.preventDefault();
    const p = getPt(e);
    ctx.lineTo(p.x, p.y);
    ctx.strokeStyle = traceColor;
    ctx.lineWidth = 22;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.stroke();
    traceStrokes++;
  };
  const stop = () => { drawing = false; };
  canvas.onmousedown = start; canvas.onmousemove = move; window.onmouseup = stop;
  canvas.ontouchstart = start; canvas.ontouchmove = move; canvas.ontouchend = stop;
};

// --- TRIPLE I DOOR 4: REAL PHOTO WORD CARDS (21 Real Photos, 3-Tap Audio) ---
let tCardIdx = 0;
let tCardTaps = 0;

function renderTripleCards(root){
  const all = window.AIIA_CONTENT.jungleHotspots.concat(window.AIIA_CONTENT.farmHotspots);
  const c = all[tCardIdx % all.length];
  root.innerHTML = `
    <div class="fs-stage kids-stage">
      ${stageHeader("📷 Real Photo Word Cards", `<span class="pill-info">${(tCardIdx%all.length)+1} / ${all.length}</span>`, true)}
      <div class="kids-card-stage">
        <button class="kids-big-btn" onclick="tCardIdx=(tCardIdx-1+${all.length})%${all.length};tCardTaps=0;renderTripleCards(document.getElementById('appRoot'))">⬅</button>
        <div class="real-photo-card" onclick="tapTriplePhotoCard('${c.id}','${escapeJs(c.name)}','${escapeJs(c.sentence)}')">
          <img src="${getPhotoSrc(c.id)}" alt="${c.name}">
          <h2>${c.name}</h2>
          <p>${c.sentence}</p>
          <div class="tap-hint">👆 Tap Photo: 1x Name • 2x Real Sound • 3x Sentence</div>
        </div>
        <button class="kids-big-btn" onclick="tCardIdx=(tCardIdx+1)%${all.length};tCardTaps=0;renderTripleCards(document.getElementById('appRoot'))">➡</button>
      </div>
    </div>
  `;
}

window.tapTriplePhotoCard = function(id, name, sent){
  tCardTaps++;
  if (tCardTaps === 1) { playSfx("pop"); speakText(name, 0.85, 1.15); }
  else if (tCardTaps === 2) { playRealAnimalSound(id); }
  else if (tCardTaps % 2 === 1) { speakText(sent, 0.88, 1.1); }
  else { playRealAnimalSound(id); }
};

// --- TRIPLE I DOOR 5: LUCAS-STYLE BALLOON POP PHONICS & NUMBERS ---
let balloonMode = "ABC"; // ABC | 123 | COLORS
let balloonTarget = "A";
let balloonList = [];

function renderTripleBalloons(root){
  const pool = balloonMode === "ABC" ? "ABCDEFGHIJKLMNOPQRSTUV".split("") :
               balloonMode === "123" ? ["1","2","3","4","5","6","7","8","9","10"] :
               ["Red","Blue","Green","Yellow","Purple","Orange"];
  const colorMap = { Red:"#EF4444", Blue:"#3B82F6", Green:"#10B981", Yellow:"#EAB308", Purple:"#8B5CF6", Orange:"#F97316" };
  const palette = ["#EF4444","#3B82F6","#10B981","#F59E0B","#8B5CF6","#EC4899"];
  shuffleArr(pool);
  balloonList = pool.slice(0, 6);
  balloonTarget = balloonList[Math.floor(Math.random() * balloonList.length)];
  const promptTxt = balloonMode === "COLORS" ? ("Pop the " + balloonTarget + " balloon!") : ("Pop " + balloonTarget + "!");
  speakText(promptTxt, 0.9, 1.18);

  root.innerHTML = `
    <div class="fs-stage kids-stage">
      ${stageHeader("🎈 Balloon Pop Play", `
        <button class="opt-btn ${balloonMode==='ABC'?'active':''}" onclick="balloonMode='ABC';renderTripleBalloons(document.getElementById('appRoot'))">ABC</button>
        <button class="opt-btn ${balloonMode==='123'?'active':''}" onclick="balloonMode='123';renderTripleBalloons(document.getElementById('appRoot'))">123</button>
        <button class="opt-btn ${balloonMode==='COLORS'?'active':''}" onclick="balloonMode='COLORS';renderTripleBalloons(document.getElementById('appRoot'))">Colors</button>
        <span class="star-pill">⭐ ${state.tripleStars}</span>
      `, true)}
      <div class="quest-banner" onclick="speakText('${escapeJs(promptTxt)}',0.9,1.18)">🔊 <strong>${promptTxt}</strong></div>
      <div class="balloon-sky">
        ${balloonList.map((val, i) => {
          const bg = balloonMode === "COLORS" ? (colorMap[val] || palette[i]) : palette[i % palette.length];
          return `<button class="balloon-btn" style="background:${bg};animation-delay:${i*0.18}s" onclick="popBalloon('${escapeJs(val)}',this)">${val}</button>`;
        }).join("")}
      </div>
    </div>
  `;
}

window.popBalloon = function(val, btn){
  if (val === balloonTarget) {
    playSfx("pop");
    playSfx("ok");
    btn.style.transform = "scale(1.4)"; btn.style.opacity = "0";
    state.tripleStars++;
    saveState();
    launchConfetti();
    speakText("Yay! " + val + "!", 0.95, 1.2);
    setTimeout(() => renderTripleBalloons(document.getElementById("appRoot")), 1000);
  } else {
    playSfx("tap");
    speakText("That is " + val + "! Find " + balloonTarget + "!", 0.9, 1.1);
  }
};

// --- TRIPLE I DOOR 6: LISTEN & MATCH REAL SOUND QUIZ ---
let sqTarget = null;
let sqChoices = [];

function renderTripleSoundQuiz(root){
  const soundable = window.AIIA_CONTENT.jungleHotspots.concat(window.AIIA_CONTENT.farmHotspots).filter(x => REAL_AUDIO_URLS[x.id]);
  shuffleArr(soundable);
  sqChoices = soundable.slice(0, 3);
  sqTarget = sqChoices[Math.floor(Math.random() * sqChoices.length)];
  root.innerHTML = `
    <div class="fs-stage kids-stage">
      ${stageHeader("🔊 Listen & Match Real Animal Quiz", `<span class="star-pill">⭐ ${state.tripleStars}</span>`, true)}
      <div class="setup-body" style="text-align:center">
        <button class="btn-listen-big" onclick="playRealAnimalSound('${sqTarget.id}')">🔊 Tap to Hear the Real Animal!</button>
        <div class="sq-photo-grid">
          ${sqChoices.map(c => `
            <button class="sq-photo-btn" onclick="pickSoundQuiz('${c.id}')">
              <img src="${getPhotoSrc(c.id)}" alt="${c.name}">
              <span>${c.name}</span>
            </button>
          `).join("")}
        </div>
      </div>
    </div>
  `;
  setTimeout(() => playRealAnimalSound(sqTarget.id), 350);
}

window.pickSoundQuiz = function(id){
  if (id === sqTarget.id) {
    state.tripleStars++;
    saveState();
    playSfx("win");
    launchConfetti();
    speakText("Yes! That is the " + sqTarget.name + "!", 0.95, 1.2);
    setTimeout(() => renderTripleSoundQuiz(document.getElementById("appRoot")), 1400);
  } else {
    playSfx("no");
    speakText("Listen again!", 0.92, 1.1);
    setTimeout(() => playRealAnimalSound(sqTarget.id), 600);
  }
};

// =========================================================================
// 17. MASTER ADMIN PANEL (PIN 1234 — Analytics, Missions, PINs, Offline Audio)
// =========================================================================
function renderAdminDoor(root){
  const s = state.settings;
  root.innerHTML = `
    <div class="fs-stage">
      ${stageHeader("⚙️ Master Admin & Analytics Dashboard", `<button class="opt-btn active" onclick="tryAutoSync(true)">☁️ Sync Now</button>`)}
      <div class="admin-grid">
        <div class="setup-card">
          <h3>📊 Per-Student Analytics &amp; Missions</h3>
          <div class="analytics-list">
            ${state.students.map((st, i) => {
              const acc = st.total ? Math.round((st.correct / st.total) * 100) : 0;
              const avgSec = st.total ? (st.totalMs / st.total / 1000).toFixed(1) : "0.0";
              return `
                <div class="an-card" style="border-left:5px solid ${st.color}">
                  <div class="an-head"><strong>${st.name} (Grade ${st.grade})</strong><span>⭐ ${st.xp} XP • 🎯 ${acc}% • ⏱ ${avgSec}s/Q • 🩺 ${st.mistakes.length} clinic</span></div>
                  <div class="muted" style="font-size:0.82rem;margin:4px 0">Weakest Topic: ${escapeHtml(getWeakestTopic(st))}</div>
                  <div class="an-row">
                    <input class="text-input" id="mis_${i}" value="${escapeHtml(st.mission||'')}" placeholder="Assign Today's Mission...">
                    <input class="text-input" style="max-width:90px" id="pin_${i}" value="${escapeHtml(st.pin)}" maxlength="4" placeholder="PIN">
                    <button class="opt-btn active" onclick="saveStudentAdmin(${i})">Save</button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>

        <div class="setup-card">
          <h3>🎛️ Master ON / OFF Switches</h3>
          <div class="toggle-list">
            ${[
              ["bilingualSinhala", "Bilingual Sinhala Definitions (AIIA FORCE)"],
              ["readAloud", "English Read-Aloud (speechSynthesis)"],
              ["doublePoints", "Double XP & Arena Points Mode"],
              ["leitnerClinic", "Adaptive Leitner Mistake Clinic"],
              ["showTripleI", "Show Triple I Force on 5-Card Gate"],
              ["autoBootTripleI", "Auto-Boot Tablet into Triple I Force"]
            ].map(([k, lbl]) => `
              <label class="toggle-row">
                <span>${lbl}</span>
                <input type="checkbox" ${s[k]?'checked':''} onchange="state.settings['${k}']=this.checked;saveState();showToast('Setting Saved!','#059669')">
              </label>
            `).join("")}
          </div>
          <h3 style="margin-top:16px">🔐 Master Admin PIN &amp; Google Sheets Sync</h3>
          <div class="an-row">
            <input class="text-input" id="adminPinInp" value="${escapeHtml(state.adminPin)}" maxlength="4" style="max-width:110px" placeholder="Admin PIN">
            <input class="text-input" id="sheetsUrlInp" value="${escapeHtml(s.sheetsUrl||'')}" placeholder="Google Apps Script Web App URL (optional)">
            <button class="opt-btn active" onclick="saveMasterSystem()">Save</button>
          </div>
          <h3 style="margin-top:16px">📡 Offline Real-Sounds Pack &amp; Backup</h3>
          <div class="opt-row">
            <button class="opt-btn active" onclick="cacheAllRealSounds()">⬇️ Cache All Real Sounds for Offline</button>
            <button class="opt-btn" onclick="exportBackupJson()">💾 Export JSON</button>
            <button class="opt-btn" onclick="document.getElementById('importFile').click()">📂 Import JSON</button>
            <input type="file" id="importFile" accept=".json" style="display:none" onchange="importBackupJson(event)">
            <button class="opt-btn" onclick="state.seenIds={};saveState();showToast('Zero-repeat history reset!','#0284C7')">🔄 Reset Seen Qs</button>
          </div>
          <div id="cacheStatus" class="muted" style="margin-top:8px;font-size:0.85rem">Queue: ${state.syncQueue.length} pending • Last sync: ${state.lastSync || "Not yet"}</div>
        </div>
      </div>
    </div>
  `;
}

window.saveStudentAdmin = function(i){
  const mis = document.getElementById("mis_" + i)?.value || "";
  const pin = (document.getElementById("pin_" + i)?.value || "").replace(/\D/g, "");
  state.students[i].mission = mis;
  if (pin.length === 4) state.students[i].pin = pin;
  saveState();
  showToast("Updated " + state.students[i].name + "!", "#059669");
};

window.saveMasterSystem = function(){
  const p = (document.getElementById("adminPinInp")?.value || "").replace(/\D/g, "");
  if (p.length === 4) state.adminPin = p;
  state.settings.sheetsUrl = (document.getElementById("sheetsUrlInp")?.value || "").trim();
  saveState();
  showToast("Master Settings Saved!", "#059669");
};

window.cacheAllRealSounds = async function(){
  const stEl = document.getElementById("cacheStatus");
  if (!("caches" in window)) { showToast("Offline Cache API works on live HTTPS GitHub Pages", "#B45309"); return; }
  const urls = Object.values(REAL_AUDIO_URLS);
  let ok = 0;
  try {
    const cache = await caches.open("aiia-force-v5-audio");
    for (const u of urls) {
      try {
        const res = await fetch(u, { mode: "cors" });
        if (res.ok) { await cache.put(u, res); ok++; }
      } catch (e) {}
      if (stEl) stEl.textContent = "Caching real animal sounds: " + ok + " / " + urls.length + "...";
    }
    showToast("Cached " + ok + "/" + urls.length + " real animal sounds!", "#059669");
  } catch (e) {
    showToast("Connect to Wi-Fi on GitHub Pages to cache sounds", "#B45309");
  }
};

window.exportBackupJson = function(){
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "AIIA_FORCE_v5_Backup.json";
  a.click();
  showToast("Backup JSON downloaded!", "#059669");
};

window.importBackupJson = function(ev){
  const f = ev.target.files && ev.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const obj = JSON.parse(r.result);
      if (obj && Array.isArray(obj.students)) {
        state = Object.assign(state, obj);
        saveState();
        showToast("Backup imported!", "#059669");
        renderApp();
      }
    } catch (e) { showToast("Invalid JSON file", "#DC2626"); }
  };
  r.readAsText(f);
};

// =========================================================================
// 18. UTILITIES & BOOT
// =========================================================================
function shuffleArr(a){ for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } }
function escapeHtml(s){ return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
function escapeJs(s){ return String(s||"").replace(/\\/g,"\\\\").replace(/'/g,"\\'").replace(/\n/g," "); }
function formatMMSS(sec){ const s = Math.max(0, sec); return String(Math.floor(s/60)).padStart(2,"0") + ":" + String(s%60).padStart(2,"0"); }

window.tryAutoSync = tryAutoSync;

window.addEventListener("load", () => {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(()=>{});
  }
  if (state.settings.autoBootTripleI && state.settings.showTripleI) {
    activeUserIdx = 99;
    currentScreen = "triple_doors";
  }
  renderApp();
  tryAutoSync(false);
});
})();
