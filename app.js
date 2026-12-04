'use strict';

// =========================================================================
// 1. REAL AUDIO SOURCES (Verified Wikimedia Commons CC0/CC-BY-SA + Fallbacks)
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

const PRAISE_LINES = ["Well done!", "Awesome job!", "Superstar!", "You did it!", "Amazing!", "Fantastic work!"];
function randomPraise(){ return PRAISE_LINES[Math.floor(Math.random() * PRAISE_LINES.length)]; }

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
  tractor: "Chugga chugga! The green farm tractor!",
  ambulance: "Nee-naw nee-naw! The ambulance is helping!",
  police: "Woop woop! The police car keeps us safe!",
  taxi: "Honk honk! The yellow taxi drives along!",
  bicycle: "Ring ring! The red bicycle bell!",
  bee: "Bzzzz! The busy honeybee buzzes!",
  rain_cloud: "Pitter patter! Gentle rain is falling!",
  whale: "Splash! The giant blue whale sings!",
  dolphin: "Click click! The happy dolphin jumps!"
};

// =========================================================================
// 2. STATE & PERSISTENCE (v7 with Concept Toggles + Screen-Time + Streaks)
// =========================================================================
const STORAGE_KEY = "aiia_force_v7_state";
const DEFAULT_STUDENTS = [
  { id: "A1", name: "A1", grade: 7, pin: "1111", color: "#3B82F6", bg: "linear-gradient(145deg,#1E3A8A,#2563EB)", xp: 0, streak: 0, correct: 0, total: 0, totalMs: 0, topicStats: {}, mistakes: [], savedWords: [], badges: [], mission: "Complete 15 Quiz Questions today!", limitMin: 0, usedSecToday: 0, usedDate: "", warmupDates: [] },
  { id: "I1", name: "I1", grade: 7, pin: "2222", color: "#10B981", bg: "linear-gradient(145deg,#065F46,#10B981)", xp: 0, streak: 0, correct: 0, total: 0, totalMs: 0, topicStats: {}, mistakes: [], savedWords: [], badges: [], mission: "Read 1 Tap-to-Learn Story & save 3 words!", limitMin: 0, usedSecToday: 0, usedDate: "", warmupDates: [] },
  { id: "A2", name: "A2", grade: 5, pin: "3333", color: "#F59E0B", bg: "linear-gradient(145deg,#92400E,#F59E0B)", xp: 0, streak: 0, correct: 0, total: 0, totalMs: 0, topicStats: {}, mistakes: [], savedWords: [], badges: [], mission: "Score 80%+ in a Grade 5 Subject Mock!", limitMin: 0, usedSecToday: 0, usedDate: "", warmupDates: [] },
  { id: "I2", name: "I2", grade: 5, pin: "4444", color: "#8B5CF6", bg: "linear-gradient(145deg,#4C1D95,#8B5CF6)", xp: 0, streak: 0, correct: 0, total: 0, totalMs: 0, topicStats: {}, mistakes: [], savedWords: [], badges: [], mission: "Play 2 Bilingual Games today!", limitMin: 0, usedSecToday: 0, usedDate: "", warmupDates: [] }
];

const DEFAULT_CONCEPTS = {
  w_jungle: true, w_farm: true, w_ocean: true, w_home: true, w_city: true, w_garden: true,
  g_findpic: true, g_sorting: true, g_tracing: true, g_balloons: true, g_puzzles: true, g_music: true, g_cards: true
};

const BADGES_DEF = [
  { id: "first_win", icon: "🏆", name: "First Victory", desc: "Win a Quiz Arena match" },
  { id: "xp_100", icon: "⭐", name: "Rising Star", desc: "Earn 100+ XP" },
  { id: "xp_500", icon: "🌟", name: "Force Scholar", desc: "Earn 500+ XP" },
  { id: "streak_5", icon: "🔥", name: "5-Streak", desc: "5 correct answers in a row" },
  { id: "vocab_5", icon: "📚", name: "Word Collector", desc: "Save 5 bilingual words" },
  { id: "story_1", icon: "📖", name: "Story Explorer", desc: "Complete a Tap-to-Learn reading" },
  { id: "exam_pass", icon: "🎓", name: "Exam Ready", desc: "Finish a Sri Lanka Exam Simulator" },
  { id: "clinic_fix", icon: "🩺", name: "Mistake Healer", desc: "Fix 3 mistakes in Weak-Spot Clinic" }
];

function todayStr(){ return new Date().toISOString().slice(0, 10); }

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
      sheetsUrl: "",
      tripleLimitMin: 0,
      tripleUsedSecToday: 0,
      tripleUsedDate: todayStr(),
      concepts: Object.assign({}, DEFAULT_CONCEPTS)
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
    merged.settings.concepts = Object.assign({}, DEFAULT_CONCEPTS, (parsed.settings && parsed.settings.concepts) || {});
    if (!Array.isArray(merged.students) || merged.students.length !== 4) {
      merged.students = def.students;
    } else {
      merged.students = merged.students.map((s, i) => Object.assign({}, def.students[i], s));
    }
    return merged;
  } catch (e) { return def; }
}

function saveState(){ try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {} }

let state = loadState();
let activeUserIdx = -1; // 0..3 for A1/I1/A2/I2, 99 for Triple I Force
let currentScreen = "gate"; // gate | student_doors | triple_doors | door_stage | time_lock
let currentDoor = null;
let audioCtx = null;
let currentAudioEl = null;
let audioStopTimer = null;
let idleHintTimer = null;
let lastPromptVoice = "";

// =========================================================================
// 3. DATA ACCESSORS
// =========================================================================
function getAllQuestions(){
  const base = (window.AIIA_BANK_ENGLISH || [])
    .concat(window.AIIA_BANK_STEM || [])
    .concat(window.AIIA_BANK_V6 || [])
    .concat((window.AIIA_CONTENT && window.AIIA_CONTENT.islamicMcqs) || []);
  return base.concat(state.customQs || []);
}

function getPhotoSrc(key){
  if (window.AIIA_PHOTOS && window.AIIA_PHOTOS[key]) return window.AIIA_PHOTOS[key];
  return "assets/" + key + ".jpg";
}

function getWorldItems(worldKey){
  const C = window.AIIA_CONTENT || {};
  if (worldKey === "jungle") return C.jungleHotspots || [];
  if (worldKey === "farm") return C.farmHotspots || [];
  if (worldKey === "ocean") return C.oceanHotspots || [];
  if (worldKey === "home") return C.homeHotspots || [];
  if (worldKey === "city") return C.cityHotspots || [];
  if (worldKey === "garden") return C.gardenHotspots || [];
  return [].concat(C.jungleHotspots||[], C.farmHotspots||[], C.oceanHotspots||[], C.homeHotspots||[], C.cityHotspots||[], C.gardenHotspots||[]);
}

// =========================================================================
// 4. AUDIO, TTS, IDLE SOLO-LEARNING REMINDER & CONFETTI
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
    g.gain.setValueAtTime(vol || 0.16, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + (dur || 0.22));
    osc.connect(g); g.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + (dur || 0.22));
  } catch (e) {}
}

function playSfx(kind){
  if (kind === "ok") { playTone(523, 0.1, "triangle", 0.18); setTimeout(()=>playTone(659, 0.12, "triangle", 0.18), 90); setTimeout(()=>playTone(784, 0.2, "triangle", 0.18), 180); }
  else if (kind === "no") { playTone(220, 0.18, "sawtooth", 0.11); setTimeout(()=>playTone(170, 0.22, "sawtooth", 0.11), 140); }
  else if (kind === "pop") { playTone(680, 0.06, "sine", 0.2); setTimeout(()=>playTone(960, 0.08, "sine", 0.16), 40); }
  else if (kind === "tap") { playTone(440, 0.05, "sine", 0.1); }
  else if (kind === "win") { [523,659,784,1046].forEach((f,i)=>setTimeout(()=>playTone(f,0.22,"triangle",0.18), i*110)); }
  else if (kind === "ring") { playTone(880,0.12,"sine",0.16); setTimeout(()=>playTone(1100,0.12,"sine",0.16),150); }
  else if (kind === "drum") { playTone(120, 0.16, "sine", 0.3); }
}

function speakText(text, rate, pitch){
  if (!state.settings.readAloud && activeUserIdx !== 99) return;
  try {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text));
    u.lang = "en-US";
    u.rate = rate || 0.92;
    u.pitch = pitch || 1.08;
    window.speechSynthesis.speak(u);
  } catch (e) {}
}

function clearIdleHint(){
  if (idleHintTimer) { clearTimeout(idleHintTimer); idleHintTimer = null; }
}

function scheduleSoloIdleHint(voicePrompt, targetSelector){
  clearIdleHint();
  lastPromptVoice = voicePrompt;
  idleHintTimer = setTimeout(() => {
    if (currentScreen === "door_stage" && activeUserIdx === 99) {
      speakText(voicePrompt, 0.88, 1.15);
      if (targetSelector) {
        const el = document.querySelector(targetSelector);
        if (el) { el.classList.add("idle-glow"); setTimeout(()=>el.classList.remove("idle-glow"), 2400); }
      }
    }
  }, 9000);
}

window.replayPromptVoice = function(){
  playSfx("pop");
  if (lastPromptVoice) speakText(lastPromptVoice, 0.88, 1.15);
};

function stopCurrentAnimalAudio(){
  if (audioStopTimer) { clearTimeout(audioStopTimer); audioStopTimer = null; }
  if (currentAudioEl) { try { currentAudioEl.pause(); currentAudioEl.currentTime = 0; } catch (e) {} currentAudioEl = null; }
}

function playRealAnimalSound(key, onDone){
  stopCurrentAnimalAudio();
  const url = REAL_AUDIO_URLS[key];
  const fallbackSpeak = () => {
    const line = AUDIO_FALLBACK_LINES[key] || ("Listen to the " + key.replace(/_/g, " ") + "!");
    speakText(line, 0.94, 1.15);
    if (onDone) onDone(false);
  };
  if (!url) {
    if (key === "firetruck" || key === "ambulance" || key === "police") {
      playTone(660,0.22,"sawtooth",0.12); setTimeout(()=>playTone(880,0.22,"sawtooth",0.12),240); setTimeout(()=>playTone(660,0.22,"sawtooth",0.12),480);
    } else if (key === "bus" || key === "taxi") {
      playTone(392,0.18,"square",0.12); setTimeout(()=>playTone(392,0.22,"square",0.12),230);
    } else if (key === "bicycle") {
      playTone(1320,0.12,"sine",0.16); setTimeout(()=>playTone(1560,0.16,"sine",0.16),140);
    } else if (key === "train") {
      playTone(310,0.42,"sawtooth",0.1); playTone(370,0.42,"sawtooth",0.1);
    } else if (key === "owl") {
      playTone(460,0.2,"sine",0.16); setTimeout(()=>playTone(380,0.34,"sine",0.16),260);
    } else if (key === "peacock") {
      playTone(740,0.25,"sawtooth",0.1); setTimeout(()=>playTone(580,0.32,"sawtooth",0.1),210);
    } else {
      playSfx("pop");
    }
    setTimeout(fallbackSpeak, 450);
    return;
  }
  try {
    const el = new Audio();
    el.crossOrigin = "anonymous";
    el.src = url;
    el.volume = 1.0;
    currentAudioEl = el;
    let settled = false;
    const failOnce = () => { if (settled) return; settled = true; fallbackSpeak(); };
    el.onerror = failOnce;
    const p = el.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        settled = true;
        audioStopTimer = setTimeout(() => stopCurrentAnimalAudio(), 3400);
        if (onDone) onDone(true);
      }).catch(failOnce);
    }
  } catch (e) { fallbackSpeak(); }
}

function launchConfetti(){
  const c = document.getElementById("confettiCanvas");
  if (!c) return;
  c.style.display = "block";
  c.width = window.innerWidth; c.height = window.innerHeight;
  const ctx = c.getContext("2d");
  const pieces = [];
  const colors = ["#3B82F6","#10B981","#F59E0B","#EC4899","#8B5CF6","#FACC15"];
  for (let i = 0; i < 85; i++) {
    pieces.push({ x: Math.random()*c.width, y: -20-Math.random()*140, r: 5+Math.random()*6, vx: (Math.random()-0.5)*4, vy: 3+Math.random()*5, rot: Math.random()*360, vrot: (Math.random()-0.5)*12, col: colors[i%colors.length] });
  }
  let frame = 0;
  function step(){
    ctx.clearRect(0, 0, c.width, c.height);
    pieces.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.rot += p.vrot;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot * Math.PI / 180);
      ctx.fillStyle = p.col; ctx.fillRect(-p.r/2, -p.r/2, p.r, p.r*0.65); ctx.restore();
    });
    if (++frame < 90) requestAnimationFrame(step);
    else { ctx.clearRect(0,0,c.width,c.height); c.style.display = "none"; }
  }
  requestAnimationFrame(step);
}

// =========================================================================
// 5. PER-CHILD SCREEN-TIME GUARD + 3-TAP BACK GUARD + PIN MODAL
// =========================================================================
setInterval(() => {
  if (currentScreen === "gate" || currentScreen === "time_lock" || currentDoor === "admin") return;
  const d = todayStr();
  if (activeUserIdx >= 0 && activeUserIdx < 4) {
    const st = state.students[activeUserIdx];
    if (st.usedDate !== d) { st.usedDate = d; st.usedSecToday = 0; }
    st.usedSecToday++;
    if (st.limitMin > 0 && st.usedSecToday >= st.limitMin * 60) {
      saveState();
      clearActiveTimers(); clearIdleHint(); stopCurrentAnimalAudio();
      currentScreen = "time_lock"; renderApp(); return;
    }
    if (st.usedSecToday % 15 === 0) saveState();
  } else if (activeUserIdx === 99) {
    if (state.settings.tripleUsedDate !== d) { state.settings.tripleUsedDate = d; state.settings.tripleUsedSecToday = 0; }
    state.settings.tripleUsedSecToday++;
    if (state.settings.tripleLimitMin > 0 && state.settings.tripleUsedSecToday >= state.settings.tripleLimitMin * 60) {
      saveState();
      clearActiveTimers(); clearIdleHint(); stopCurrentAnimalAudio();
      speakText("Great job playing today! Time for a little break!", 0.9, 1.1);
      currentScreen = "time_lock"; renderApp(); return;
    }
    if (state.settings.tripleUsedSecToday % 15 === 0) saveState();
  }
}, 1000);

let toastTimer = null;
function showToast(msg, bg){
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg; t.style.background = bg || "#1E293B";
  t.classList.add("show");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2300);
}

let backTapCount = 0;
let backTapTimer = null;
function handleGuardedBack(){
  playSfx("tap");
  if (currentScreen === "gate" || currentScreen === "time_lock") return;
  if (currentScreen === "triple_doors") {
    openPinModal("Parent PIN to Exit Triple I Force", state.adminPin, () => {
      exitFullscreenSafe(); clearIdleHint(); stopCurrentAnimalAudio();
      activeUserIdx = -1; currentScreen = "gate"; renderApp();
    });
    return;
  }
  backTapCount++;
  if (backTapTimer) clearTimeout(backTapTimer);
  backTapTimer = setTimeout(() => { backTapCount = 0; }, 2500);
  if (backTapCount < 3) {
    const left = 3 - backTapCount;
    showToast("Tap Back " + left + " more time" + (left > 1 ? "s" : "") + " (" + backTapCount + "/3)", "#0F172A");
    return;
  }
  backTapCount = 0;
  clearActiveTimers(); clearIdleHint(); stopCurrentAnimalAudio();
  if (currentScreen === "door_stage") {
    exitFullscreenSafe();
    const wasAdmin = currentDoor === "admin";
    currentDoor = null;
    currentScreen = wasAdmin ? "gate" : (activeUserIdx === 99 ? "triple_doors" : "student_doors");
    renderApp();
  } else if (currentScreen === "student_doors") {
    exitFullscreenSafe(); activeUserIdx = -1; currentScreen = "gate"; renderApp();
  }
}

try {
  window.history.pushState({ aiia: 7 }, "");
  window.addEventListener("popstate", () => { window.history.pushState({ aiia: 7 }, ""); handleGuardedBack(); });
} catch (e) {}

function enterFullscreenSafe(){ try { if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(()=>{}); } catch (e) {} }
function exitFullscreenSafe(){ try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(()=>{}); } catch (e) {} }

let pinTarget = "", pinBuffer = "", pinOnSuccess = null;
function openPinModal(title, expectedPin, onSuccess){
  pinTarget = String(expectedPin); pinBuffer = ""; pinOnSuccess = onSuccess;
  document.getElementById("pinTitle").textContent = title;
  document.getElementById("pinError").textContent = "";
  updatePinDots();
  document.getElementById("pinModal").classList.add("open");
}
function closePinModal(){ document.getElementById("pinModal").classList.remove("open"); pinBuffer = ""; }
function updatePinDots(){ document.querySelectorAll("#pinDots span").forEach((d,i)=>d.classList.toggle("filled", i < pinBuffer.length)); }
window.pinPress = function(ch){
  playSfx("tap");
  if (ch === "C") { pinBuffer = ""; updatePinDots(); return; }
  if (ch === "B") { pinBuffer = pinBuffer.slice(0,-1); updatePinDots(); return; }
  if (pinBuffer.length >= 4) return;
  pinBuffer += String(ch); updatePinDots();
  if (pinBuffer.length === 4) {
    if (pinBuffer === pinTarget) { playSfx("ok"); const cb = pinOnSuccess; closePinModal(); if (cb) cb(); }
    else { playSfx("no"); document.getElementById("pinError").textContent = "Incorrect PIN. Try again."; triggerShake(".pin-box"); pinBuffer = ""; setTimeout(updatePinDots, 300); }
  }
};
window.closePinModal = closePinModal;
window.handleGuardedBack = handleGuardedBack;

// =========================================================================
// 6. SYNC QUEUE & STUDENT STATS
// =========================================================================
function enqueueSync(type, payload){
  state.syncQueue.push({ ts: new Date().toISOString(), user: activeUserIdx>=0&&activeUserIdx<4 ? state.students[activeUserIdx].id : "TRIPLE_I", type, payload });
  if (state.syncQueue.length > 200) state.syncQueue = state.syncQueue.slice(-200);
  saveState(); tryAutoSync(false);
}
function tryAutoSync(manual){
  const url = (state.settings.sheetsUrl || "").trim();
  if (!url) { if (manual) showToast("Set Google Apps Script URL in Admin first", "#B45309"); return; }
  if (!navigator.onLine) { if (manual) showToast("Offline: " + state.syncQueue.length + " records queued", "#334155"); return; }
  if (state.syncQueue.length === 0 && !manual) return;
  const batch = state.syncQueue.slice();
  fetch(url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ app: "AIIA_FORCE_v7", students: state.students, batch }) })
    .then(() => { state.syncQueue = []; state.lastSync = new Date().toLocaleTimeString(); saveState(); if (manual) showToast("Synced with Google Sheets!", "#059669"); updateSyncPill(); })
    .catch(() => { if (manual) showToast("Sync queued — will retry online", "#B45309"); });
}
window.tryAutoSync = tryAutoSync;
window.addEventListener("online", () => { updateSyncPill(); tryAutoSync(false); });
window.addEventListener("offline", updateSyncPill);
function updateSyncPill(){
  const el = document.getElementById("syncPill");
  if (!el) return;
  const on = navigator.onLine, q = state.syncQueue.length;
  el.textContent = on ? (q ? "Online • " + q + " queued" : "Online • Synced") : ("Offline Ready" + (q ? " • " + q + " queued" : ""));
  el.className = "sync-pill " + (on ? "online" : "offline");
}

function recordStudentAnswer(sIdx, q, isCorrect, ms){
  if (sIdx < 0 || sIdx > 3) return;
  const st = state.students[sIdx];
  st.total++; st.totalMs += Math.min(ms || 4000, 30000);
  const topic = q[2] || "General";
  if (!st.topicStats[topic]) st.topicStats[topic] = { c: 0, t: 0 };
  st.topicStats[topic].t++;
  if (isCorrect) {
    st.correct++; st.topicStats[topic].c++; st.streak++;
    st.xp += state.settings.doublePoints ? 20 : 10;
    st.mistakes = st.mistakes.filter(id => id !== q[0]);
  } else {
    st.streak = 0;
    if (!st.mistakes.includes(q[0])) st.mistakes.push(q[0]);
  }
  checkBadges(st); saveState();
}

function checkBadges(st){
  const g = (id) => { if (!st.badges.includes(id)) st.badges.push(id); };
  if (st.xp >= 100) g("xp_100");
  if (st.xp >= 500) g("xp_500");
  if (st.streak >= 5) g("streak_5");
  if (st.savedWords.length >= 5) g("vocab_5");
}
function getWeakestTopic(st){
  let worst = "None yet", minA = 101;
  Object.keys(st.topicStats || {}).forEach(k => {
    const o = st.topicStats[k];
    if (o.t >= 2) { const a = Math.round((o.c/o.t)*100); if (a < minA) { minA = a; worst = k + " (" + a + "%)"; } }
  });
  return worst;
}

// =========================================================================
// 7. ROUTER & MAIN SCREENS
// =========================================================================
let activeIntervals = [];
let activeTimeouts = [];
function safeTimeout(fn, ms){ const id = setTimeout(fn, ms); activeTimeouts.push(id); return id; }
function clearActiveTimers(){
  activeIntervals.forEach(clearInterval); activeIntervals = [];
  activeTimeouts.forEach(clearTimeout); activeTimeouts = [];
}
function spawnFloatBadge(text, color){
  try {
    const b = document.createElement("div");
    b.className = "float-burst";
    b.textContent = text;
    if (color) b.style.background = color;
    document.body.appendChild(b);
    setTimeout(() => b.remove(), 950);
  } catch (e) {}
}
function triggerShake(sel){
  const el = typeof sel === "string" ? document.querySelector(sel) : sel;
  if (!el) return;
  el.classList.remove("shake-anim");
  void el.offsetWidth;
  el.classList.add("shake-anim");
}
function bumpStarPills(){
  document.querySelectorAll(".star-pill").forEach(el => {
    el.textContent = "⭐ " + state.tripleStars;
    el.classList.remove("star-bump");
    void el.offsetWidth;
    el.classList.add("star-bump");
  });
}

function renderApp(){
  const root = document.getElementById("appRoot");
  if (!root) return;
  clearIdleHint();
  if (currentScreen === "gate") renderLoginGate(root);
  else if (currentScreen === "student_doors") renderStudentDoors(root);
  else if (currentScreen === "triple_doors") renderTripleIDoors(root);
  else if (currentScreen === "door_stage") renderDoorStage(root);
  else if (currentScreen === "time_lock") renderTimeLock(root);
  updateSyncPill();
}

function renderTimeLock(root){
  root.innerHTML = `
    <div class="gate-wrap" style="justify-content:center;align-items:center;text-align:center;padding:24px">
      <div class="setup-card" style="max-width:460px">
        <div style="font-size:4rem">🌙⭐</div>
        <h2>Great Job Today! Time for a Break!</h2>
        <p class="muted">Today's screen-time limit has been reached. Rest your eyes, drink some water, or ask a parent to unlock extra time.</p>
        <button class="btn-launch" onclick="unlockTimeLimit()">🔒 Parent PIN to Unlock</button>
      </div>
    </div>
  `;
}
window.unlockTimeLimit = function(){
  openPinModal("Parent PIN to Add 15 Min", state.adminPin, () => {
    if (activeUserIdx >= 0 && activeUserIdx < 4) state.students[activeUserIdx].usedSecToday = Math.max(0, state.students[activeUserIdx].usedSecToday - 900);
    else state.settings.tripleUsedSecToday = Math.max(0, state.settings.tripleUsedSecToday - 900);
    saveState();
    currentScreen = activeUserIdx === 99 ? "triple_doors" : "student_doors";
    renderApp();
  });
};

// --- SCREEN A: 5-CARD LOGIN GATE ---
function renderLoginGate(root){
  const totalQs = getAllQuestions().length;
  const studentsHtml = state.students.map((st, idx) => {
    const acc = st.total ? Math.round((st.correct / st.total) * 100) : 0;
    return `
      <button class="login-card" style="background:${st.bg}" onclick="selectStudentLogin(${idx})">
        <div class="lc-badge">GRADE ${st.grade} • 2027</div>
        <div class="lc-avatar">${st.name}</div>
        <div class="lc-name">${st.name}</div>
        <div class="lc-meta">⭐ ${st.xp} XP • 🎯 ${acc}%</div>
        <div class="lc-lock">🔒 Tap &amp; Enter PIN</div>
      </button>
    `;
  }).join("");

  const tripleCard = state.settings.showTripleI ? `
    <button class="login-card triple-card" onclick="enterTripleIForce()">
      <img class="lc-photo-bg" src="${getPhotoSrc('jungle_scene')}" alt="Triple I Force">
      <div class="lc-photo-overlay">
        <div class="lc-badge" style="background:#F59E0B;color:#0F172A">AGES 3–6 • ENGLISH ONLY</div>
        <div class="lc-avatar" style="background:rgba(255,255,255,0.22);border:2px solid #FDE047">III</div>
        <div class="lc-name">TRIPLE I FORCE</div>
        <div class="lc-meta">🌍 6 Real Worlds • ⭐ ${state.tripleStars}</div>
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
            <h1>AIIA FORCE <span class="ver">v7.1</span></h1>
            <p class="sub">${totalQs.toLocaleString()} Hard Qs • 20 Bilingual Texts • 6 Real-Photo Worlds • Offline PWA</p>
          </div>
        </div>
        <div class="top-actions">
          <span id="syncPill" class="sync-pill">Offline Ready</span>
          <button class="btn-admin" onclick="openMasterAdmin()">⚙️ Master Admin</button>
        </div>
      </header>
      <div class="gate-intro">
        <h2>Choose Your Profile to Enter</h2>
        <p>Students log in with their personal PIN. Ages 3–6 tap <strong>Triple I Force</strong> directly!</p>
      </div>
      <div class="five-cards-grid">${studentsHtml}${tripleCard}</div>
    </div>
  `;
}

window.selectStudentLogin = function(idx){
  playSfx("tap");
  const st = state.students[idx];
  openPinModal("Enter PIN for " + st.name + " (Grade " + st.grade + ")", st.pin, () => {
    activeUserIdx = idx; currentScreen = "student_doors"; renderApp();
  });
};
window.enterTripleIForce = function(){
  playSfx("win"); activeUserIdx = 99; currentScreen = "triple_doors"; enterFullscreenSafe();
  speakText("Welcome to Triple I Force! Tap any picture door to explore and play!", 0.9, 1.15);
  renderApp();
};
window.openMasterAdmin = function(){
  playSfx("tap");
  openPinModal("Master Admin PIN", state.adminPin, () => { currentDoor = "admin"; currentScreen = "door_stage"; renderApp(); });
};

// --- SCREEN B: STUDENT DOORS HOMEPAGE (Grades 5 & 7) ---
function renderStudentDoors(root){
  const st = state.students[activeUserIdx];
  const acc = st.total ? Math.round((st.correct / st.total) * 100) : 0;
  const doneToday = (st.warmupDates || []).includes(todayStr());
  const doors = [
    { id: "warmup", icon: "🌅", title: "Daily 5-Min Warm-Up", sub: (doneToday ? "✅ Completed today! " : "3 Words + 5 Weak-Spot Qs • ") + (st.warmupDates||[]).length + " day streak", color: "linear-gradient(135deg,#0F766E,#14B8A6)", tag: "DAILY HABIT" },
    { id: "quiz_arena", icon: "⚔️", title: "Quiz Arena", sub: "1P Fullscreen • 2P/3P/4P Tabletop Split • 2,009+ Hard Qs", color: "linear-gradient(135deg,#1D4ED8,#3B82F6)", tag: "ZERO REPEAT" },
    { id: "exam_sim", icon: "📝", title: "SL Exam Simulator", sub: "Full G5/G7 Papers + 4 Subject-Focused Mock Papers", color: "linear-gradient(135deg,#047857,#10B981)", tag: "SUBJECT MOCKS" },
    { id: "weak_clinic", icon: "🩺", title: "Weak-Spot Clinic", sub: "Adaptive Workout • " + (st.mistakes.length ? st.mistakes.length + " mistakes waiting" : "Targets weakest topics"), color: "linear-gradient(135deg,#B45309,#F59E0B)", tag: "ADAPTIVE AI" },
    { id: "stories", icon: "📖", title: "Tap-to-Learn Reading", sub: "20 Texts across 4 Genres • Tap Any Word (EN + SI) • 0.75x/1x", color: "linear-gradient(135deg,#6D28D9,#8B5CF6)", tag: "4 GENRES" },
    { id: "games", icon: "🎮", title: "6 Bilingual Games", sub: "Flashcards • Spelling • Sentences • Synonyms • Maths • Grammar", color: "linear-gradient(135deg,#BE185D,#EC4899)", tag: "6 MODES" },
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
        <div class="top-actions"><span id="syncPill" class="sync-pill">Offline Ready</span></div>
      </header>
      ${st.mission ? `<div class="mission-banner">🎯 <strong>Today's Mission:</strong> ${escapeHtml(st.mission)}</div>` : ""}
      <div class="doors-grid">
        ${doors.map(d => `
          <button class="door-card" style="background:${d.color}" onclick="openDoor('${d.id}')">
            <div class="door-top"><span class="door-icon">${d.icon}</span><span class="door-tag">${d.tag}</span></div>
            <h3>${d.title}</h3>
            <p>${d.sub}</p>
            <div class="door-enter">Open Full-Screen Door →</div>
          </button>
        `).join("")}
      </div>
    </div>
  `;
}

// --- SCREEN C: TRIPLE I FORCE v7 DOORS (2 CLEAR SECTIONS, 100% ENGLISH ONLY) ---
function renderTripleIDoors(root){
  const c = state.settings.concepts || DEFAULT_CONCEPTS;
  const exploreWorlds = [
    { key: "w_jungle", id: "t_world_jungle", photo: "jungle_scene", title: "Wild Jungle & Safari", sub: "10 Real Wild Animals + Find It Quest", badge: "WORLD 1" },
    { key: "w_farm",   id: "t_world_farm",   photo: "farm_scene",   title: "Farm & Vehicles", sub: "11 Real Farm Friends & Trucks", badge: "WORLD 2" },
    { key: "w_ocean",  id: "t_world_ocean",  photo: "ocean_scene",  title: "Ocean & Beach Life", sub: "8 Sea Creatures & Lighthouse", badge: "WORLD 3" },
    { key: "w_home",   id: "t_world_home",   photo: "home_scene",   title: "Home & Kitchen", sub: "Fruits, Milk, Clock, Book & Lamp", badge: "WORLD 4" },
    { key: "w_city",   id: "t_world_city",   photo: "city_scene",   title: "Busy City & Helpers", sub: "Ambulance, Police, Doctor & Teacher", badge: "WORLD 5" },
    { key: "w_garden", id: "t_world_garden", photo: "garden_scene", title: "Garden, Bugs & Weather", sub: "Sun, Rainbow, Butterfly, Bee & Snail", badge: "WORLD 6" }
  ].filter(d => c[d.key] !== false);

  const guidedGames = [
    { key: "g_findpic",  id: "t_findpic",  photo: "lion",         title: "Find the Picture! (6 Packs)", sub: "Audio-First Photo & Sound Recognition!", badge: "6 PACKS" },
    { key: "g_sorting",  id: "t_sorting",  photo: "dolphin",      title: "Photo Sorting (5 Games)", sub: "Land/Water/Sky • Big/Small • Hot/Cold", badge: "5 CONCEPTS" },
    { key: "g_tracing",  id: "t_trace",    photo: "parrot",       title: "Tracing Studio (4 Modes)", sub: "A–Z • a–z • 1–20 • Shapes!", badge: "DRAW & LEARN" },
    { key: "g_balloons", id: "t_balloons", photo: "peacock",      title: "Balloon Pop (5 Modes)", sub: "ABC • 123 • Colors • Shapes • Words!", badge: "LUCAS PLAY" },
    { key: "g_puzzles",  id: "t_puzzles",  photo: "elephant",     title: "4-Piece Photo Puzzles", sub: "Jungle, Farm, Ocean & Vehicles!", badge: "4 PACKS" },
    { key: "g_music",    id: "t_music",    photo: "rooster",      title: "Phone, Xylophone & Drums", sub: "Call Animals • Rainbow Xylo • Beat Pad!", badge: "3 MUSIC MODES" },
    { key: "g_cards",    id: "t_cards",    photo: "butterfly",    title: "All 54 Real Photo Cards", sub: "Tap for Word, Real Sound & Sentence!", badge: "WORD BOARDS" }
  ].filter(d => c[d.key] !== false);

  root.innerHTML = `
    <div class="triple-home">
      <header class="triple-bar">
        <div class="brand">
          <span style="font-size:2rem">🦁</span>
          <div>
            <h1>TRIPLE I FORCE <span class="ver" style="background:#F59E0B;color:#0F172A">v7</span></h1>
            <p style="margin:0;font-size:0.84rem;color:#FEF08A;font-weight:700">Ages 3–6 • 100% English Audio-First World</p>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:10px">
          <div class="star-pill">⭐ ${state.tripleStars} Stars</div>
          <button class="btn-parent-lock" onclick="handleGuardedBack()">🔒 Parent Exit</button>
        </div>
      </header>
      <div class="triple-sec-wrap">
        <h2 class="triple-sec-title">🌍 Section 1: Tap &amp; Explore Real Worlds (${exploreWorlds.length} Panoramas)</h2>
        <div class="triple-doors-grid">
          ${exploreWorlds.map(d => `
            <button class="triple-door" onclick="openDoor('${d.id}')">
              <img src="${getPhotoSrc(d.photo)}" alt="${d.title}">
              <div class="td-overlay"><span class="td-badge">${d.badge}</span><h3>${d.title}</h3><p>${d.sub}</p></div>
            </button>
          `).join("")}
        </div>
        <h2 class="triple-sec-title" style="margin-top:24px">🎮 Section 2: Guided Audio Play &amp; Solo-Learning Games</h2>
        <div class="triple-doors-grid">
          ${guidedGames.map(d => `
            <button class="triple-door" onclick="openDoor('${d.id}')">
              <img src="${getPhotoSrc(d.photo)}" alt="${d.title}">
              <div class="td-overlay"><span class="td-badge" style="background:#38BDF8">${d.badge}</span><h3>${d.title}</h3><p>${d.sub}</p></div>
            </button>
          `).join("")}
        </div>
      </div>
    </div>
  `;
}

window.openDoor = function(doorId){
  playSfx("pop"); currentDoor = doorId; currentScreen = "door_stage"; enterFullscreenSafe(); renderApp();
};

function renderDoorStage(root){
  clearActiveTimers();
  if (currentDoor === "warmup") renderWarmupDoor(root);
  else if (currentDoor === "quiz_arena") renderQuizSetup(root);
  else if (currentDoor === "exam_sim") renderExamSetup(root);
  else if (currentDoor === "weak_clinic") renderWeakClinic(root);
  else if (currentDoor === "stories") renderStoriesDoor(root);
  else if (currentDoor === "games") renderGamesDoor(root);
  else if (currentDoor === "trophies") renderTrophiesDoor(root);
  else if (currentDoor === "admin") renderAdminDoor(root);
  else if (currentDoor && currentDoor.startsWith("t_world_")) renderTripleScene(root, currentDoor.replace("t_world_", ""));
  else if (currentDoor === "t_findpic") renderTripleFindPic(root);
  else if (currentDoor === "t_sorting") renderTripleSorting(root);
  else if (currentDoor === "t_trace") renderTripleTracing(root);
  else if (currentDoor === "t_balloons") renderTripleBalloons(root);
  else if (currentDoor === "t_puzzles") renderTriplePuzzles(root);
  else if (currentDoor === "t_music") renderTripleMusic(root);
  else if (currentDoor === "t_cards") renderTripleCards(root);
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
// 8. AIIA FORCE (GRADES 5 & 7): DAILY WARM-UP + CALENDAR
// =========================================================================
let wuQs = [], wuIdx = 0, wuScore = 0, wuAnswered = false;
function renderWarmupDoor(root){
  const st = state.students[activeUserIdx] || state.students[0];
  const fcs = (window.AIIA_CONTENT.flashcards || []).slice(0, 3);
  const dates = new Set(st.warmupDates || []);
  const now = new Date();
  const yr = now.getFullYear(), mo = now.getMonth();
  const daysInMo = new Date(yr, mo + 1, 0).getDate();
  const calCells = [];
  for (let d = 1; d <= daysInMo; d++) {
    const ds = yr + "-" + String(mo+1).padStart(2,"0") + "-" + String(d).padStart(2,"0");
    calCells.push(`<div class="cal-day ${dates.has(ds)?'done':''} ${ds===todayStr()?'today':''}">${d}</div>`);
  }
  root.innerHTML = `
    <div class="fs-stage">
      ${stageHeader("🌅 Daily 5-Minute Warm-Up", `<span class="pill-info">🔥 ${dates.size} Days Completed</span>`)}
      <div class="setup-body">
        <div class="setup-card">
          <h3>Step 1: Today's 3 Bilingual Focus Words</h3>
          <div class="opt-row">
            ${fcs.map(w => `<div class="rev-item" style="flex:1;min-width:200px"><strong>${escapeHtml(w.word)}</strong> <span class="si-badge">${escapeHtml(w.si)}</span><div class="muted" style="font-size:0.84rem;margin-top:4px">${escapeHtml(w.en)}</div></div>`).join("")}
          </div>
          <h3 style="margin-top:16px">Step 2: 5-Question Adaptive Sprint</h3>
          <button class="btn-launch" onclick="startWarmupSprint()">🚀 Start 5-Question Daily Sprint</button>
          <div id="wuArena" style="margin-top:14px"></div>
        </div>
        <div class="setup-card">
          <h3>📅 Monthly Streak Calendar</h3>
          <div class="cal-grid">${calCells.join("")}</div>
        </div>
      </div>
    </div>
  `;
}

window.startWarmupSprint = function(){
  wuQs = pickZeroRepeatQuestions(5, "ALL", null);
  wuIdx = 0; wuScore = 0; wuAnswered = false;
  renderWarmupQ();
};
function renderWarmupQ(){
  const box = document.getElementById("wuArena");
  if (!box) return;
  if (wuIdx >= wuQs.length) {
    const st = state.students[activeUserIdx];
    if (st) {
      if (!st.warmupDates) st.warmupDates = [];
      if (!st.warmupDates.includes(todayStr())) st.warmupDates.push(todayStr());
      st.xp += 30; saveState();
    }
    playSfx("win"); launchConfetti();
    enqueueSync("daily_warmup", { score: wuScore, total: wuQs.length });
    box.innerHTML = `<div class="fb-ok">🎉 Daily Warm-Up Complete! Score: ${wuScore}/${wuQs.length} (+30 XP Bonus)</div>`;
    return;
  }
  const q = wuQs[wuIdx];
  const opts = q[4].map((t,i)=>({t, ok:i===0})); shuffleArr(opts);
  window._wuOpts = opts;
  wuAnswered = false;
  box.innerHTML = `
    <div class="rev-item">
      <div class="pill-info" style="display:inline-block">Q${wuIdx+1}/5 • ${q[2]}</div>
      <h4 style="margin:10px 0">${escapeHtml(q[3])}</h4>
      <div class="exam-opts">${opts.map((o,i)=>`<button class="exam-opt" onclick="ansWarmup(${i})">${escapeHtml(o.t)}</button>`).join("")}</div>
    </div>
  `;
}
window.ansWarmup = function(i){
  if (wuAnswered) return;
  wuAnswered = true;
  const ok = window._wuOpts[i].ok;
  if (ok) { wuScore++; playSfx("ok"); } else playSfx("no");
  recordStudentAnswer(activeUserIdx, wuQs[wuIdx], ok, 4000);
  wuIdx++;
  setTimeout(renderWarmupQ, 650);
};

// =========================================================================
// 9. QUIZ ARENA (1P/2P/3P/4P) + EXAM SIMULATOR (FULL + 4 SUBJECT MOCKS)
// =========================================================================
let arenaCfg = { players: 1, timer: 10, topic: "ALL", rounds: 10, selectedIndices: [0] };
let arenaState = null;

function renderQuizSetup(root){
  if (activeUserIdx >= 0 && activeUserIdx < 4 && !arenaCfg.selectedIndices.includes(activeUserIdx)) arenaCfg.selectedIndices = [activeUserIdx];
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
            ${[1,2,3,4].map(n => `<button class="opt-btn ${arenaCfg.players===n?'active':''}" onclick="setArenaPlayers(${n})">${n}P ${n===1?'(Fullscreen)':n===2?'(Half Split 180°)':n===3?'(1 Top + 2 Bot)':'(4 Corners)'}</button>`).join("")}
          </div>
          <h3>2. Competitors (${arenaCfg.players})</h3>
          <div class="opt-row">
            ${state.students.map((s,i) => `<button class="opt-btn ${arenaCfg.selectedIndices.includes(i)?'active':''}" onclick="toggleArenaPlayer(${i})">${s.name} (G${s.grade})</button>`).join("")}
          </div>
          <h3>3. Topic, Speed &amp; Rounds</h3>
          <div class="opt-row">
            <select class="sel-input" onchange="arenaCfg.topic=this.value">
              ${topics.map(t => `<option value="${t}" ${arenaCfg.topic===t?'selected':''}>${t}</option>`).join("")}
            </select>
            ${[5,10,15].map(sec => `<button class="opt-btn ${arenaCfg.timer===sec?'active':''}" onclick="arenaCfg.timer=${sec};renderApp()">⏱ ${sec}s</button>`).join("")}
            ${[10,15,20].map(r => `<button class="opt-btn ${arenaCfg.rounds===r?'active':''}" onclick="arenaCfg.rounds=${r};renderApp()">${r} Qs</button>`).join("")}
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
  arenaCfg.selectedIndices = list; renderApp();
};
window.toggleArenaPlayer = function(i){
  const idx = arenaCfg.selectedIndices.indexOf(i);
  if (idx >= 0 && arenaCfg.selectedIndices.length > 1) arenaCfg.selectedIndices.splice(idx, 1);
  else if (idx < 0 && arenaCfg.selectedIndices.length < arenaCfg.players) arenaCfg.selectedIndices.push(i);
  else if (idx < 0) { arenaCfg.selectedIndices.shift(); arenaCfg.selectedIndices.push(i); }
  renderApp();
};

function pickZeroRepeatQuestions(count, topicFilter, keywordMatch){
  let pool = getAllQuestions().filter(q => {
    if (topicFilter && topicFilter !== "ALL" && q[2] !== topicFilter) return false;
    if (keywordMatch && !q[2].toLowerCase().includes(keywordMatch.toLowerCase())) return false;
    return true;
  });
  if (pool.length === 0) pool = getAllQuestions();
  let unseen = pool.filter(q => !state.seenIds[q[0]]);
  if (unseen.length < count) { pool.forEach(q => delete state.seenIds[q[0]]); unseen = pool.slice(); }
  shuffleArr(unseen);
  const chosen = unseen.slice(0, count);
  chosen.forEach(q => { state.seenIds[q[0]] = 1; });
  saveState();
  return chosen;
}

window.startArenaCountdown = function(){
  const qs = pickZeroRepeatQuestions(arenaCfg.rounds, arenaCfg.topic, null);
  const players = arenaCfg.selectedIndices.slice(0, arenaCfg.players).map(sIdx => ({
    sIdx, name: state.students[sIdx].name, grade: state.students[sIdx].grade, color: state.students[sIdx].color, score: 0, answered: false, lastResult: ""
  }));
  arenaState = { qs, idx: 0, players, timeLeft: arenaCfg.timer, qStartMs: Date.now(), shuffledOpts: [] };
  document.getElementById("appRoot").innerHTML = `<div class="countdown-screen"><div id="cdNum" class="cd-num">3</div></div>`;
  let c = 3; playTone(440, 0.15, "triangle", 0.2);
  const iv = setInterval(() => {
    c--; const el = document.getElementById("cdNum");
    if (c > 0) { if (el) el.textContent = String(c); playTone(520+(3-c)*80, 0.15, "triangle", 0.2); }
    else if (c === 0) { if (el) el.textContent = "GO!"; playSfx("ok"); }
    else { clearInterval(iv); loadArenaQuestion(); }
  }, 600);
  activeIntervals.push(iv);
};

function loadArenaQuestion(){
  clearActiveTimers();
  if (arenaState.idx >= arenaState.qs.length) { renderArenaPodium(); return; }
  const q = arenaState.qs[arenaState.idx];
  const opts = q[4].map((txt, i) => ({ txt, isCorrect: i === 0 })); shuffleArr(opts);
  arenaState.shuffledOpts = opts; arenaState.timeLeft = arenaCfg.timer; arenaState.qStartMs = Date.now();
  arenaState.players.forEach(p => { p.answered = false; p.lastResult = ""; });
  renderArenaBoard();
  const iv = setInterval(() => {
    arenaState.timeLeft--;
    document.querySelectorAll(".arena-timer").forEach(el => el.textContent = "⏱ " + arenaState.timeLeft + "s");
    if (arenaState.timeLeft <= 0) { clearInterval(iv); arenaState.idx++; loadArenaQuestion(); }
  }, 1000);
  activeIntervals.push(iv);
}

function renderArenaBoard(){
  const q = arenaState.qs[arenaState.idx];
  const n = arenaState.players.length;
  const gridClass = n===1?"arena-1p":n===2?"arena-2p":n===3?"arena-3p":"arena-4p";
  const panels = arenaState.players.map((p, pi) => {
    const rot = (n===2&&pi===0) || (n===3&&pi===0) || (n===4&&pi<2);
    const spanFull = (n===3&&pi===0) ? "span-2" : "";
    return `
      <div class="arena-pane ${rot?'rot-180':''} ${spanFull}" style="border-color:${p.color}">
        <div class="ap-head" style="background:${p.color}"><span>${p.name} (G${p.grade}) • ${p.score} pts</span><span>Q${arenaState.idx+1}/${arenaState.qs.length}</span><span class="arena-timer">⏱ ${arenaState.timeLeft}s</span></div>
        <div class="ap-q">${escapeHtml(q[3])}</div>
        <div class="ap-opts">${arenaState.shuffledOpts.map((o,oi)=>`<button class="ap-opt ${p.answered?(o.isCorrect?'opt-ok':'opt-dim'):''}" ${p.answered?'disabled':''} onclick="answerArena(${pi},${oi})">${escapeHtml(o.txt)}</button>`).join("")}</div>
        ${p.lastResult ? `<div class="ap-fb">${p.lastResult}</div>` : ""}
      </div>
    `;
  }).join("");
  document.getElementById("appRoot").innerHTML = `<div class="arena-shell"><button class="arena-exit-fab" onclick="handleGuardedBack()">⬅ 3x</button><div class="arena-grid ${gridClass}">${panels}</div></div>`;
}

window.answerArena = function(pi, oi){
  const p = arenaState.players[pi];
  if (!p || p.answered) return;
  const q = arenaState.qs[arenaState.idx], o = arenaState.shuffledOpts[oi];
  p.answered = true;
  if (o.isCorrect) {
    const bonus = Math.max(5, arenaState.timeLeft * 2) * (state.settings.doublePoints ? 2 : 1);
    p.score += bonus; p.lastResult = "✅ Correct! +" + bonus + " pts"; playSfx("ok");
  } else { p.lastResult = "❌ " + q[4][0]; playSfx("no"); }
  recordStudentAnswer(p.sIdx, q, o.isCorrect, Date.now() - arenaState.qStartMs);
  renderArenaBoard();
  if (arenaState.players.every(pl => pl.answered)) { clearActiveTimers(); setTimeout(()=>{ arenaState.idx++; loadArenaQuestion(); }, 850); }
};

function renderArenaPodium(){
  clearActiveTimers(); playSfx("win"); launchConfetti();
  const sorted = arenaState.players.slice().sort((a,b) => b.score - a.score);
  if (sorted[0]) { const w = state.students[sorted[0].sIdx]; if (w && !w.badges.includes("first_win")) { w.badges.push("first_win"); saveState(); } }
  enqueueSync("quiz_arena", { winner: sorted[0]?.name, scores: sorted.map(p=>({n:p.name,s:p.score})) });
  document.getElementById("appRoot").innerHTML = `
    <div class="fs-stage">
      ${stageHeader("🏆 Arena Winner Podium", "")}
      <div class="podium-wrap">
        <div class="podium-crown">👑</div><h2>${sorted[0].name} Wins!</h2>
        <div class="podium-list">${sorted.map((p,i)=>`<div class="podium-row" style="border-left:6px solid ${p.color}"><span>#${i+1} ${p.name} (G${p.grade})</span><span>${p.score} pts</span></div>`).join("")}</div>
        <div class="opt-row" style="justify-content:center;margin-top:20px"><button class="btn-launch" onclick="startArenaCountdown()">🔄 Play Again</button><button class="opt-btn" onclick="renderQuizSetup(document.getElementById('appRoot'))">⚙️ Setup</button></div>
      </div>
    </div>
  `;
}

// --- EXAM SIMULATOR (FULL + 4 SUBJECT-FOCUSED MOCKS) ---
let examState = null;
function renderExamSetup(root){
  const st = state.students[activeUserIdx] || state.students[0];
  root.innerHTML = `
    <div class="fs-stage">
      ${stageHeader("📝 Sri Lanka Exam Simulator", `<span class="pill-info">${st.name} • Grade ${st.grade}</span>`)}
      <div class="setup-body">
        <div class="setup-card">
          <h3>Full Mixed Official Papers</h3>
          <div class="exam-presets">
            <button class="door-card" style="background:linear-gradient(135deg,#047857,#10B981)" onclick="startExam(25,20,'Grade 5 Scholarship Full Paper',null)"><h3>🎓 Grade 5 Scholarship (25Q)</h3><p>20 Min • Full Mixed Syllabus + Scorecard</p></button>
            <button class="door-card" style="background:linear-gradient(135deg,#1D4ED8,#3B82F6)" onclick="startExam(40,30,'Grade 7 Term Test Full Paper',null)"><h3>📘 Grade 7 Term Test (40Q)</h3><p>30 Min • Full Mixed Syllabus + Scorecard</p></button>
          </div>
          <h3 style="margin-top:18px">Subject-Focused Mock Papers (v7 Clones)</h3>
          <div class="exam-presets">
            <button class="door-card" style="background:linear-gradient(135deg,#6D28D9,#8B5CF6)" onclick="startExam(20,15,'English Mastery Mock','English')"><h3>✍️ English Mock (20Q)</h3><p>Grammar, Vocab, Idioms &amp; Spelling</p></button>
            <button class="door-card" style="background:linear-gradient(135deg,#B45309,#F59E0B)" onclick="startExam(20,15,'Maths Challenge Mock','Math')"><h3>📐 Maths Mock (20Q)</h3><p>Timed Problem Solving &amp; Arithmetic</p></button>
            <button class="door-card" style="background:linear-gradient(135deg,#0E7490,#06B6D4)" onclick="startExam(20,15,'Science & Environment Mock','Sci')"><h3>🔬 Science &amp; Env Mock (20Q)</h3><p>NIE Science, Nature &amp; Geography</p></button>
            <button class="door-card" style="background:linear-gradient(135deg,#065F46,#059669)" onclick="startExam(15,12,'Islamic Values & Seerah Mock','Islam')"><h3>🕌 Islamic Mock (15Q)</h3><p>Seerah, Adab &amp; Daily Values</p></button>
          </div>
        </div>
      </div>
    </div>
  `;
}

window.startExam = function(count, mins, label, kw){
  const qs = pickZeroRepeatQuestions(count, "ALL", kw).map(q => {
    const opts = q[4].map((t,i)=>({txt:t, isCorrect:i===0})); shuffleArr(opts);
    return { q, opts, chosen: -1, flagged: false };
  });
  examState = { label, items: qs, idx: 0, secLeft: mins*60, submitted: false };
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
  const cur = examState.items[examState.idx];
  const ans = examState.items.filter(x => x.chosen >= 0).length;
  document.getElementById("appRoot").innerHTML = `
    <div class="fs-stage">
      ${stageHeader("📝 " + examState.label, `<span id="examClock" class="pill-warn">${formatMMSS(examState.secLeft)}</span><button class="btn-submit-exam" onclick="submitExam()">Submit (${ans}/${examState.items.length})</button>`)}
      <div class="exam-layout">
        <div class="exam-main">
          <div class="exam-q-head"><span class="pill-info">Q${examState.idx+1}/${examState.items.length} • ${cur.q[2]}</span><button class="opt-btn ${cur.flagged?'active':''}" onclick="toggleExamFlag()">${cur.flagged?'🚩 Flagged':'🏳 Flag'}</button></div>
          <h3 class="exam-stem">${escapeHtml(cur.q[3])}</h3>
          <div class="exam-opts">${cur.opts.map((o,i)=>`<button class="exam-opt ${cur.chosen===i?'selected':''}" onclick="pickExamOpt(${i})"><span class="opt-letter">${String.fromCharCode(65+i)}</span>${escapeHtml(o.txt)}</button>`).join("")}</div>
          <div class="exam-nav"><button class="opt-btn" ${examState.idx===0?'disabled':''} onclick="jumpExam(${examState.idx-1})">⬅ Prev</button><button class="btn-launch" style="margin:0;padding:10px 22px" onclick="jumpExam(${Math.min(examState.items.length-1, examState.idx+1)})">Next ➡</button></div>
        </div>
        <div class="exam-grid-box"><h4>Jump Grid</h4><div class="jump-grid">${examState.items.map((it,i)=>`<button class="jg-btn ${i===examState.idx?'cur':''} ${it.chosen>=0?'ans':''} ${it.flagged?'flg':''}" onclick="jumpExam(${i})">${i+1}</button>`).join("")}</div></div>
      </div>
    </div>
  `;
}
window.pickExamOpt = function(i){ playSfx("tap"); examState.items[examState.idx].chosen = i; renderExamRunner(); };
window.toggleExamFlag = function(){ examState.items[examState.idx].flagged = !examState.items[examState.idx].flagged; renderExamRunner(); };
window.jumpExam = function(i){ examState.idx = i; renderExamRunner(); };
window.submitExam = function(){
  clearActiveTimers(); examState.submitted = true;
  let score = 0; const byTopic = {};
  examState.items.forEach(it => {
    const ok = it.chosen >= 0 && it.opts[it.chosen].isCorrect;
    if (ok) score++;
    const tp = it.q[2]; if (!byTopic[tp]) byTopic[tp] = { c:0, t:0 }; byTopic[tp].t++; if (ok) byTopic[tp].c++;
    if (activeUserIdx >= 0 && activeUserIdx < 4) recordStudentAnswer(activeUserIdx, it.q, ok, 5000);
  });
  const pct = Math.round((score / examState.items.length) * 100);
  if (activeUserIdx >= 0 && activeUserIdx < 4) { const st = state.students[activeUserIdx]; if (!st.badges.includes("exam_pass")) st.badges.push("exam_pass"); saveState(); }
  enqueueSync("exam_sim", { label: examState.label, score, total: examState.items.length, pct });
  if (pct >= 70) { playSfx("win"); launchConfetti(); }
  document.getElementById("appRoot").innerHTML = `
    <div class="fs-stage">
      ${stageHeader("🎓 Exam Scorecard", `<span class="pill-info">${pct}%</span>`)}
      <div class="setup-body"><div class="setup-card">
        <h2>Score: ${score} / ${examState.items.length} (${pct}%)</h2>
        <div class="topic-bars">${Object.keys(byTopic).map(k=>{const p=Math.round((byTopic[k].c/byTopic[k].t)*100);return `<div class="tbar-row"><span>${k}</span><div class="tbar-track"><div class="tbar-fill" style="width:${p}%"></div></div><strong>${byTopic[k].c}/${byTopic[k].t}</strong></div>`;}).join("")}</div>
        <button class="btn-launch" onclick="renderExamSetup(document.getElementById('appRoot'))">📝 Take Another Paper</button>
      </div></div>
    </div>
  `;
};

// =========================================================================
// 10. WEAK-SPOT CLINIC + TAP-TO-LEARN READING (4 GENRES, 20 TEXTS)
// =========================================================================
let clinicQ = null, clinicOpts = [], clinicAnswered = false, clinicFixed = 0;
function renderWeakClinic(root){
  const st = state.students[activeUserIdx] || state.students[0];
  const allQs = getAllQuestions();
  let pool = st.mistakes.length ? allQs.filter(q => st.mistakes.includes(q[0])) : allQs;
  if (!pool.length) pool = allQs;
  clinicQ = pool[Math.floor(Math.random() * pool.length)];
  clinicOpts = clinicQ[4].map((t,i)=>({txt:t, isCorrect:i===0})); shuffleArr(clinicOpts);
  clinicAnswered = false;
  drawClinic(root, st);
}
function drawClinic(root, st){
  root.innerHTML = `
    <div class="fs-stage">
      ${stageHeader("🩺 Smart Weak-Spot Clinic", `<span class="pill-warn">${st.mistakes.length} Clinic Qs</span>`)}
      <div class="setup-body"><div class="setup-card">
        <div class="pill-info" style="display:inline-block;margin-bottom:10px">${clinicQ[2]} • Target for ${st.name}</div>
        <h3 class="exam-stem">${escapeHtml(clinicQ[3])}</h3>
        <div class="exam-opts">${clinicOpts.map((o,i)=>`<button class="exam-opt ${clinicAnswered?(o.isCorrect?'opt-ok':'opt-dim'):''}" ${clinicAnswered?'disabled':''} onclick="answerClinic(${i})">${escapeHtml(o.txt)}</button>`).join("")}</div>
        <div id="clinicFb" style="margin-top:12px"></div>
        ${clinicAnswered ? `<button class="btn-launch" onclick="renderWeakClinic(document.getElementById('appRoot'))">Next Adaptive Q →</button>` : ""}
      </div></div>
    </div>
  `;
}
window.answerClinic = function(i){
  if (clinicAnswered) return;
  clinicAnswered = true;
  const st = state.students[activeUserIdx] || state.students[0];
  const ok = clinicOpts[i].isCorrect;
  recordStudentAnswer(activeUserIdx, clinicQ, ok, 4000);
  if (ok) { playSfx("ok"); if (++clinicFixed >= 3 && !st.badges.includes("clinic_fix")) { st.badges.push("clinic_fix"); saveState(); } }
  else playSfx("no");
  drawClinic(document.getElementById("appRoot"), st);
  const fb = document.getElementById("clinicFb");
  if (fb) fb.innerHTML = (ok ? "<div class='fb-ok'>✅ Mastered!</div>" : "<div class='fb-no'>❌ Correct: " + escapeHtml(clinicQ[4][0]) + "</div>") + (clinicQ[5] ? "<div class='muted' style='margin-top:6px'>💡 " + escapeHtml(clinicQ[5]) + "</div>" : "");
};

let activeGenre = "ALL", activeStoryIdx = 0, readSpeed = 0.9, showSiPara = false;
function renderStoriesDoor(root){
  const allStories = window.AIIA_CONTENT.stories || [];
  const genres = ["ALL", "Islamic Values & Seerah", "Sri Lanka Heritage & Nature", "NIE Science Mini-Explainers", "Everyday Spoken English Dialogues"];
  const filtered = allStories.filter(s => activeGenre === "ALL" || (s.genre || "Islamic Values & Seerah") === activeGenre);
  if (activeStoryIdx >= filtered.length) activeStoryIdx = 0;
  const s = filtered[activeStoryIdx] || allStories[0];
  const dict = window.AIIA_CONTENT.dict || {};
  const showSi = state.settings.bilingualSinhala;

  const parasHtml = s.paragraphs.map((p, pi) => {
    const tokens = p.split(/(\s+)/).map(tok => {
      const clean = tok.toLowerCase().replace(/[^a-z]/g, "");
      if (!clean) return escapeHtml(tok);
      return `<span class="tap-word ${dict[clean]?'has-def':''}" onclick="tapStoryWord('${clean}','${escapeJs(tok.trim())}')">${escapeHtml(tok)}</span>`;
    }).join("");
    const siP = (showSi && showSiPara && s.si_paragraphs && s.si_paragraphs[pi]) ? `<div class="si-para">${escapeHtml(s.si_paragraphs[pi])}</div>` : "";
    return `<p class="story-p" id="sp_${pi}">${tokens} <button class="btn-mini-spk" onclick="speakStoryPara(${pi})">🔊</button>${siP}</p>`;
  }).join("");

  window._curStoryObj = s;
  root.innerHTML = `
    <div class="fs-stage">
      ${stageHeader("📖 Tap-to-Learn Reading (20 Texts)", `<button class="opt-btn ${readSpeed===0.75?'active':''}" onclick="readSpeed=readSpeed===0.75?0.95:0.75;renderApp()">🐢 ${readSpeed===0.75?'0.75x Slow':'1x Normal'}</button>${showSi?`<button class="opt-btn ${showSiPara?'active':''}" onclick="showSiPara=!showSiPara;renderApp()">🇱🇰 Sinhala Text</button>`:""}`)}
      <div class="story-layout">
        <div class="story-tabs">${genres.map(g=>`<button class="opt-btn ${activeGenre===g?'active':''}" onclick="activeGenre='${escapeJs(g)}';activeStoryIdx=0;renderApp()">${g==='ALL'?'All 4 Genres ('+allStories.length+')':g}</button>`).join("")}</div>
        <div class="story-tabs">${filtered.map((stItem,i)=>`<button class="opt-btn ${i===activeStoryIdx?'active':''}" style="font-size:0.8rem" onclick="activeStoryIdx=${i};renderApp()">${escapeHtml(stItem.title)}</button>`).join("")}</div>
        <div class="story-card">
          <div class="pill-info">${escapeHtml(s.genre || "Islamic Values & Seerah")} • ${escapeHtml(s.level || "Grade 5–7")}</div>
          <h2>${escapeHtml(s.title)}</h2>
          <button class="opt-btn active" onclick="readWholeStory()">🔊 Read Full Text Aloud</button>
          <div class="story-text">${parasHtml}</div>
          <div id="wordPopup" class="word-popup" style="display:none"></div>
          ${s.quiz ? `<div class="story-check"><h4>Comprehension Check</h4><p>${escapeHtml(s.quiz.q)}</p><div class="opt-row">${s.quiz.opts.map((o,i)=>`<button class="opt-btn" onclick="checkStoryQ(${i},${s.quiz.ans})">${escapeHtml(o)}</button>`).join("")}</div><div id="storyQuizFb"></div></div>` : ""}
        </div>
      </div>
    </div>
  `;
}

window.tapStoryWord = function(clean, raw){
  speakText(raw, readSpeed, 1.0);
  const entry = (window.AIIA_CONTENT.dict || {})[clean];
  const box = document.getElementById("wordPopup"); if (!box) return;
  box.style.display = "block";
  const showSi = state.settings.bilingualSinhala;
  if (entry) {
    box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><div><strong style="font-size:1.2rem;color:#38BDF8">${escapeHtml(raw)}</strong>${showSi&&entry.si?`<span class="si-badge">${escapeHtml(entry.si)}</span>`:""}<div style="margin-top:4px">${escapeHtml(entry.en||"")}</div></div><button class="btn-launch" style="margin:0;padding:8px 14px;font-size:0.84rem" onclick="saveVocabWord('${escapeJs(clean)}','${escapeJs(entry.en||"")}','${escapeJs(entry.si||"")}')">⭐ Save (+5 XP)</button></div>`;
  } else { box.innerHTML = `<strong>${escapeHtml(raw)}</strong> — Pronounced aloud! Tap underlined words for full EN + Sinhala definitions.`; }
};
window.saveVocabWord = function(word, en, si){
  const st = state.students[activeUserIdx]; if (!st) return;
  if (!st.savedWords.some(w => w.w === word)) { st.savedWords.push({w:word,en,si}); st.xp += 5; checkBadges(st); saveState(); playSfx("ok"); showToast("Saved '"+word+"' (+5 XP)!", "#059669"); }
};
window.speakStoryPara = function(pi){ const s = window._curStoryObj; if (s) speakText(s.paragraphs[pi], readSpeed, 1.0); };
window.readWholeStory = function(){ const s = window._curStoryObj; if (s) speakText(s.title + ". " + s.paragraphs.join(" "), readSpeed, 1.0); };
window.checkStoryQ = function(i, ans){
  const fb = document.getElementById("storyQuizFb");
  if (i === ans) { playSfx("ok"); const st = state.students[activeUserIdx]; if (st) { st.xp += 15; if (!st.badges.includes("story_1")) st.badges.push("story_1"); saveState(); } if (fb) fb.innerHTML = "<div class='fb-ok'>✅ Great comprehension! +15 XP</div>"; }
  else { playSfx("no"); if (fb) fb.innerHTML = "<div class='fb-no'>Try reading that paragraph again!</div>"; }
};

// =========================================================================
// 11. 6 BILINGUAL OFFLINE GAMES (Flashcards, Spelling, Sentences, Syn/Ant, Maths, Grammar)
// =========================================================================
let activeGameTab = "flashcards", fcIdx = 0, fcFlipped = false, sentIdx = 0, sentBuilt = [], synIdx = 0, gramIdx = 0;
let mathDrill = { a: 7, b: 8, op: "×", ans: 56, score: 0 };

function nextMathProblem(){
  const g = (state.students[activeUserIdx] && state.students[activeUserIdx].grade) || 5;
  const ops = g >= 7 ? ["+","-","×","÷"] : ["+","-","×"];
  const op = ops[Math.floor(Math.random()*ops.length)];
  let a, b, ans;
  if (op === "+") { a = 15 + Math.floor(Math.random()*65); b = 12 + Math.floor(Math.random()*55); ans = a+b; }
  else if (op === "-") { a = 40 + Math.floor(Math.random()*60); b = 10 + Math.floor(Math.random()*35); ans = a-b; }
  else if (op === "×") { a = 4 + Math.floor(Math.random()*(g>=7?13:9)); b = 3 + Math.floor(Math.random()*11); ans = a*b; }
  else { b = 3 + Math.floor(Math.random()*10); ans = 4 + Math.floor(Math.random()*12); a = b * ans; }
  mathDrill.a = a; mathDrill.b = b; mathDrill.op = op; mathDrill.ans = ans;
}

function renderGamesDoor(root){
  const fcs = window.AIIA_CONTENT.flashcards || [];
  const sents = window.AIIA_CONTENT.sentences || [];
  const syns = window.AIIA_CONTENT.synAnt || [];
  const grams = window.AIIA_CONTENT.grammarFix || [];
  const showSi = state.settings.bilingualSinhala;
  let body = "";

  if (activeGameTab === "flashcards") {
    const c = fcs[fcIdx % fcs.length];
    body = `<div class="setup-card" style="text-align:center"><div class="pill-info">Card ${(fcIdx%fcs.length)+1}/${fcs.length}</div><div class="flashcard" onclick="fcFlipped=!fcFlipped;renderApp()"><h2>${escapeHtml(c.word)}</h2>${fcFlipped?`<p style="color:#38BDF8;font-size:1.1rem">${escapeHtml(c.en)}</p>${showSi?`<p class="si-badge">${escapeHtml(c.si)}</p>`:""}`:`<p class="muted">Tap to reveal meaning</p>`}</div><div class="opt-row" style="justify-content:center"><button class="opt-btn" onclick="speakText('${escapeJs(c.word)}',0.88,1)">🔊 Speak</button><button class="btn-launch" style="margin:0;padding:10px 20px" onclick="fcIdx++;fcFlipped=false;renderApp()">Next →</button></div></div>`;
  } else if (activeGameTab === "spelling") {
    const c = fcs[fcIdx % fcs.length];
    body = `<div class="setup-card" style="text-align:center"><h3>🐝 Bilingual Spelling Bee</h3><p>${escapeHtml(c.en)}</p>${showSi?`<div class="si-badge" style="margin-bottom:10px">${escapeHtml(c.si)}</div>`:""}<div><button class="opt-btn active" onclick="speakText('${escapeJs(c.word)}',0.82,1)">🔊 Hear Word</button></div><input id="spellInp" class="text-input" style="margin-top:12px" placeholder="Type exact English spelling..."><div class="opt-row" style="justify-content:center;margin-top:12px"><button class="btn-launch" style="margin:0;padding:10px 20px" onclick="checkSpelling('${escapeJs(c.word)}')">Check</button><button class="opt-btn" onclick="fcIdx++;renderApp()">Skip →</button></div><div id="spellFb" style="margin-top:10px"></div></div>`;
  } else if (activeGameTab === "sentences") {
    const sc = sents[sentIdx % sents.length];
    const words = sc.words || sc.answer.split(" ");
    const rem = words.filter(w => !sentBuilt.includes(w));
    body = `<div class="setup-card"><h3>🧩 Sentence Builder</h3>${showSi&&sc.si?`<div class="si-badge" style="margin-bottom:10px">${escapeHtml(sc.si)}</div>`:""}<div class="sent-drop">${sentBuilt.length?sentBuilt.map(w=>`<span class="word-chip active">${escapeHtml(w)}</span>`).join(" "):"<span class='muted'>Tap words in order...</span>"}</div><div class="opt-row" style="margin-top:12px">${rem.map(w=>`<button class="word-chip" onclick="addSentWord('${escapeJs(w)}')">${escapeHtml(w)}</button>`).join("")}</div><div class="opt-row" style="margin-top:12px"><button class="opt-btn" onclick="sentBuilt=[];renderApp()">Clear</button><button class="btn-launch" style="margin:0;padding:10px 20px" onclick="checkSentence('${escapeJs(sc.answer)}')">Check</button><button class="opt-btn" onclick="sentIdx++;sentBuilt=[];renderApp()">Next →</button></div><div id="sentFb" style="margin-top:10px"></div></div>`;
  } else if (activeGameTab === "synant") {
    const it = syns[synIdx % syns.length];
    const opts = it.opts.slice(); shuffleArr(opts);
    body = `<div class="setup-card" style="text-align:center"><div class="pill-warn" style="display:inline-block">Find the ${it.mode}</div><h2 style="margin:12px 0">${escapeHtml(it.word)} ${showSi?`<span class="si-badge">${escapeHtml(it.si)}</span>`:""}</h2><div class="opt-row" style="justify-content:center">${opts.map(o=>`<button class="opt-btn" onclick="checkSynAnt('${escapeJs(o)}','${escapeJs(it.ans)}')">${escapeHtml(o)}</button>`).join("")}</div><div id="synFb" style="margin-top:12px"></div></div>`;
  } else if (activeGameTab === "maths") {
    const choices = [mathDrill.ans, mathDrill.ans+2, Math.max(1,mathDrill.ans-3), mathDrill.ans+5];
    shuffleArr(choices);
    body = `<div class="setup-card" style="text-align:center"><div class="pill-info">Mental Maths Streak: ${mathDrill.score}</div><h1 style="font-size:3rem;margin:16px 0">${mathDrill.a} ${mathDrill.op} ${mathDrill.b} = ?</h1><div class="opt-row" style="justify-content:center">${choices.map(c=>`<button class="btn-launch" style="margin:0;padding:14px 26px" onclick="checkMathDrill(${c})">${c}</button>`).join("")}</div><div id="mathFb" style="margin-top:12px"></div></div>`;
  } else {
    const g = grams[gramIdx % grams.length];
    const opts = g.opts.slice(); shuffleArr(opts);
    body = `<div class="setup-card"><h3>🔍 Grammar Fix-It Detective</h3><div class="fb-no" style="margin-bottom:12px">❌ Wrong: ${escapeHtml(g.bad)}</div><p class="muted">Pick the 100% grammatically correct sentence:</p><div class="exam-opts">${opts.map(o=>`<button class="exam-opt" onclick="checkGramFix('${escapeJs(o)}','${escapeJs(g.ans)}','${escapeJs(g.tip)}')">${escapeHtml(o)}</button>`).join("")}</div><div id="gramFb" style="margin-top:12px"></div></div>`;
  }

  root.innerHTML = `
    <div class="fs-stage">
      ${stageHeader("🎮 6 Bilingual Offline Games", "")}
      <div class="setup-body">
        <div class="opt-row" style="justify-content:center;margin-bottom:14px">
          <button class="opt-btn ${activeGameTab==='flashcards'?'active':''}" onclick="activeGameTab='flashcards';renderApp()">🃏 Flashcards</button>
          <button class="opt-btn ${activeGameTab==='spelling'?'active':''}" onclick="activeGameTab='spelling';renderApp()">🐝 Spelling</button>
          <button class="opt-btn ${activeGameTab==='sentences'?'active':''}" onclick="activeGameTab='sentences';renderApp()">🧩 Sentences</button>
          <button class="opt-btn ${activeGameTab==='synant'?'active':''}" onclick="activeGameTab='synant';renderApp()">⚡ Syn / Ant</button>
          <button class="opt-btn ${activeGameTab==='maths'?'active':''}" onclick="activeGameTab='maths';nextMathProblem();renderApp()">🧮 Mental Maths</button>
          <button class="opt-btn ${activeGameTab==='grammar'?'active':''}" onclick="activeGameTab='grammar';renderApp()">🔍 Grammar Fix-It</button>
        </div>
        ${body}
      </div>
    </div>
  `;
}

window.checkSpelling = function(ans){
  const v = (document.getElementById("spellInp")?.value||"").trim().toLowerCase();
  const fb = document.getElementById("spellFb");
  if (v === ans.toLowerCase()) { playSfx("ok"); if (activeUserIdx>=0&&activeUserIdx<4) { state.students[activeUserIdx].xp+=10; saveState(); } if (fb) fb.innerHTML="<div class='fb-ok'>✅ Perfect! +10 XP</div>"; setTimeout(()=>{fcIdx++;renderApp();},900); }
  else { playSfx("no"); if (fb) fb.innerHTML="<div class='fb-no'>Correct: "+escapeHtml(ans)+"</div>"; }
};
window.addSentWord = function(w){ playSfx("tap"); sentBuilt.push(w); renderApp(); };
window.checkSentence = function(ans){
  const fb = document.getElementById("sentFb");
  if (sentBuilt.join(" ").toLowerCase() === ans.toLowerCase()) { playSfx("ok"); speakText(ans,0.9,1); if (activeUserIdx>=0&&activeUserIdx<4) { state.students[activeUserIdx].xp+=15; saveState(); } if (fb) fb.innerHTML="<div class='fb-ok'>✅ Brilliant! +15 XP</div>"; }
  else { playSfx("no"); if (fb) fb.innerHTML="<div class='fb-no'>Target: "+escapeHtml(ans)+"</div>"; }
};
window.checkSynAnt = function(pick, ans){
  const fb = document.getElementById("synFb");
  if (pick === ans) { playSfx("ok"); if (activeUserIdx>=0&&activeUserIdx<4) { state.students[activeUserIdx].xp+=10; saveState(); } if (fb) fb.innerHTML="<div class='fb-ok'>✅ Correct! +10 XP</div>"; setTimeout(()=>{synIdx++;renderApp();},750); }
  else { playSfx("no"); if (fb) fb.innerHTML="<div class='fb-no'>Correct answer: "+escapeHtml(ans)+"</div>"; }
};
window.checkMathDrill = function(c){
  const fb = document.getElementById("mathFb");
  if (c === mathDrill.ans) { mathDrill.score++; playSfx("ok"); if (activeUserIdx>=0&&activeUserIdx<4) { state.students[activeUserIdx].xp+=8; saveState(); } nextMathProblem(); renderApp(); }
  else { mathDrill.score = 0; playSfx("no"); if (fb) fb.innerHTML="<div class='fb-no'>Answer was "+mathDrill.ans+"! Try next!</div>"; setTimeout(()=>{nextMathProblem();renderApp();},900); }
};
window.checkGramFix = function(pick, ans, tip){
  const fb = document.getElementById("gramFb");
  if (pick === ans) { playSfx("ok"); if (activeUserIdx>=0&&activeUserIdx<4) { state.students[activeUserIdx].xp+=12; saveState(); } if (fb) fb.innerHTML="<div class='fb-ok'>✅ Fixed! "+escapeHtml(tip)+"</div>"; setTimeout(()=>{gramIdx++;renderApp();},1400); }
  else { playSfx("no"); if (fb) fb.innerHTML="<div class='fb-no'>💡 "+escapeHtml(tip)+"</div>"; }
};

function renderTrophiesDoor(root){
  const st = state.students[activeUserIdx] || state.students[0];
  root.innerHTML = `
    <div class="fs-stage">
      ${stageHeader("🏆 " + st.name + "'s Trophies & Word Bank", `<span class="pill-info">⭐ ${st.xp} XP</span>`)}
      <div class="setup-body"><div class="setup-card">
        <h3>Achievement Badges (${st.badges.length}/${BADGES_DEF.length})</h3>
        <div class="badges-grid">${BADGES_DEF.map(b=>`<div class="badge-card ${st.badges.includes(b.id)?'unlocked':''}"><div class="b-ic">${b.icon}</div><strong>${b.name}</strong><p>${b.desc}</p></div>`).join("")}</div>
        <h3 style="margin-top:20px">Saved Bilingual Word Bank (${st.savedWords.length})</h3>
        <div class="review-list">${st.savedWords.map(w=>`<div class="rev-item" style="display:flex;justify-content:space-between;align-items:center"><div><strong>${escapeHtml(w.w)}</strong> ${w.si?`<span class="si-badge">${escapeHtml(w.si)}</span>`:""} — ${escapeHtml(w.en)}</div><button class="btn-mini-spk" onclick="speakText('${escapeJs(w.w)}',0.88,1)">🔊</button></div>`).join("") || "<p class='muted'>Tap underlined words in Tap-to-Learn Reading to build your bilingual dictionary!</p>"}</div>
      </div></div>
    </div>
  `;
}

// =========================================================================
// 12. TRIPLE I FORCE v7 — ALL MULTI-CONCEPT CLONES (100% ENGLISH, ZERO SINHALA)
// =========================================================================

// --- CLONE 1: 6 REAL-PHOTO WORLDS (Explore + Seek-and-Find Audio Quest) ---
const WORLD_META = {
  jungle: { title: "🦁 Wild Jungle & Safari", img: "jungle_scene" },
  farm:   { title: "🚜 Farm & Vehicles", img: "farm_scene" },
  ocean:  { title: "🐬 Ocean & Beach Life", img: "ocean_scene" },
  home:   { title: "🍎 Home & Kitchen", img: "home_scene" },
  city:   { title: "🚑 Busy City & Helpers", img: "city_scene" },
  garden: { title: "🦋 Garden, Bugs & Weather", img: "garden_scene" }
};
let sceneMode = "explore", sceneTapCounts = {}, questTarget = null, sceneActiveInfo = null;

function renderTripleScene(root, which){
  const meta = WORLD_META[which] || WORLD_META.jungle;
  const items = getWorldItems(which);
  if (sceneMode === "quest" && (!questTarget || !items.some(x => x.id === questTarget.id))) {
    questTarget = items[Math.floor(Math.random() * items.length)];
    const vp = "Can you find the " + questTarget.name + "?";
    setTimeout(() => speakText(vp, 0.88, 1.15), 250);
    scheduleSoloIdleHint(vp, ".hotspot-pin[data-id='" + questTarget.id + "']");
  } else if (sceneMode === "explore" && !sceneActiveInfo) {
    lastPromptVoice = "Tap any picture in the " + meta.title.replace(/^[^\s]+\s/,"") + " to hear its name and sound!";
  }

  root.innerHTML = `
    <div class="fs-stage kids-stage">
      ${stageHeader(meta.title, `
        <button class="opt-btn ${sceneMode==='explore'?'active':''}" onclick="setSceneMode('explore','${which}')">🔍 Explore</button>
        <button class="opt-btn ${sceneMode==='quest'?'active':''}" onclick="setSceneMode('quest','${which}')">🎯 Find It Quest</button>
        <button class="btn-replay-sm" onclick="replayPromptVoice()">🔊</button>
        <span class="star-pill">⭐ ${state.tripleStars}</span>
      `, true)}
      ${sceneMode === "quest" && questTarget ? `
        <div class="quest-banner" onclick="replayPromptVoice()">🔊 <strong>FIND THE ${questTarget.name.toUpperCase()}!</strong> (Tap to hear again)</div>
      ` : `
        <div class="quest-banner" style="background:#0284C7">👆 Tap 1: Name • Tap 2: Real Sound • Tap 3: Fun Sentence!</div>
      `}
      <div class="panorama-wrap">
        <div class="panorama-box">
          <img class="panorama-img" src="${getPhotoSrc(meta.img)}" alt="${meta.title}">
          ${items.map(it => `
            <button class="hotspot-pin ${sceneActiveInfo&&sceneActiveInfo.id===it.id?'active':''}" data-id="${it.id}" style="left:${it.x}%;top:${it.y}%" onclick="tapPanoramaItem('${which}','${it.id}')" aria-label="${it.name}">
              <span class="pin-pulse"></span><span class="pin-dot"></span>
            </button>
          `).join("")}
        </div>
      </div>
      <div id="sceneInfoHost">${sceneActiveInfo ? renderSceneInfoCardHtml(sceneActiveInfo) : ""}</div>
    </div>
  `;
}

window.setSceneMode = function(m, which){ sceneMode = m; questTarget = null; sceneActiveInfo = null; renderTripleScene(document.getElementById("appRoot"), which); };
function renderSceneInfoCardHtml(it){
  return `
    <div class="scene-info-card slide-up-spring">
      <img src="${getPhotoSrc(it.id)}" alt="${it.name}">
      <div style="flex:1">
        <h3>${it.name} <span class="eq-bars" aria-hidden="true"><i></i><i></i><i></i></span></h3>
        <p>${it.sentence}</p>
      </div>
      <button class="btn-launch" style="margin:0;padding:10px 16px" onclick="playRealAnimalSound('${it.id}')">🔊 Sound</button>
    </div>`;
}
function updatePanoramaUIOnly(it){
  document.querySelectorAll(".hotspot-pin").forEach(btn => {
    const isHit = btn.getAttribute("data-id") === it.id;
    btn.classList.toggle("active", isHit);
    if (isHit) {
      btn.classList.remove("pin-pop");
      void btn.offsetWidth;
      btn.classList.add("pin-pop");
    }
  });
  const host = document.getElementById("sceneInfoHost");
  if (host) host.innerHTML = renderSceneInfoCardHtml(it);
}
window.tapPanoramaItem = function(which, id){
  clearIdleHint();
  const items = getWorldItems(which);
  const it = items.find(x => x.id === id); if (!it) return;
  sceneActiveInfo = it;
  updatePanoramaUIOnly(it);
  if (sceneMode === "quest" && questTarget) {
    if (it.id === questTarget.id) {
      state.tripleStars++; saveState(); bumpStarPills(); spawnFloatBadge("⭐ +1 Star!", "#F59E0B");
      playSfx("win"); launchConfetti(); playRealAnimalSound(it.id);
      safeTimeout(() => {
        speakText(randomPraise() + " You found the " + it.name + "!", 0.92, 1.2);
        const others = items.filter(x => x.id !== it.id);
        questTarget = others[Math.floor(Math.random()*others.length)];
        safeTimeout(() => {
          if (currentScreen !== "door_stage") return;
          renderTripleScene(document.getElementById("appRoot"), which);
          const vp = "Now find the " + questTarget.name + "!";
          speakText(vp, 0.88, 1.15);
          scheduleSoloIdleHint(vp, ".hotspot-pin[data-id='" + questTarget.id + "']");
        }, 1500);
      }, 650);
    } else {
      playSfx("tap");
      triggerShake(".hotspot-pin[data-id='" + it.id + "']");
      const vp = "That is the " + it.name + "! Let's find the " + questTarget.name + "!";
      speakText(vp, 0.9, 1.1);
      scheduleSoloIdleHint("Can you find the " + questTarget.name + "?", ".hotspot-pin[data-id='" + questTarget.id + "']");
    }
    return;
  }
  const c = (sceneTapCounts[id] || 0) + 1; sceneTapCounts[id] = c;
  if (c === 1) { playSfx("pop"); speakText(it.name, 0.86, 1.15); }
  else if (c === 2) playRealAnimalSound(it.id);
  else if (c % 2 === 1) speakText(it.sentence, 0.88, 1.1);
  else playRealAnimalSound(it.id);
};

// --- CLONE 2: AUDIO-FIRST "FIND THE PICTURE!" & SOUND-MATCH (6 PACKS) ---
const FINDPIC_PACKS = {
  animals: { label: "🦁 Animals & Sounds", soundFirst: true, ids: ["lion","elephant","cow","dog","cat","rooster","sheep","duck","frog","monkey","horse","parrot","tiger","owl"] },
  vehicles: { label: "🚑 Vehicles & Sirens", soundFirst: true, ids: ["firetruck","ambulance","police","bus","train","airplane","tractor","taxi","bicycle","boat"] },
  foods: { label: "🍎 Fruits & Foods", soundFirst: false, ids: ["apple","banana","mango","pineapple","milk"] },
  nature: { label: "🦋 Ocean & Garden", soundFirst: false, ids: ["dolphin","whale","turtle","crab","butterfly","bee","ladybug","snail","sunflower","rainbow","sun","rose"] },
  shapes: { label: "⭐ Shapes & Colors", custom: [
    { id: "red_circle", name: "Red Circle", bg: "#EF4444", shape: "●", prompt: "Tap the Red Circle!" },
    { id: "blue_square", name: "Blue Square", bg: "#3B82F6", shape: "■", prompt: "Tap the Blue Square!" },
    { id: "yellow_star", name: "Yellow Star", bg: "#EAB308", shape: "★", prompt: "Tap the Yellow Star!" },
    { id: "green_triangle", name: "Green Triangle", bg: "#10B981", shape: "▲", prompt: "Tap the Green Triangle!" },
    { id: "pink_heart", name: "Pink Heart", bg: "#EC4899", shape: "♥", prompt: "Tap the Pink Heart!" }
  ]},
  manners: { label: "💛 Good Manners", custom: [
    { id: "please", name: "Say Please", bg: "#0284C7", shape: "🙏", prompt: "When we ask nicely, we say Please! Tap Say Please!" },
    { id: "thanks", name: "Say Thank You", bg: "#10B981", shape: "💛", prompt: "When someone helps us, we say Thank You! Tap Thank You!" },
    { id: "share", name: "Share Toys", bg: "#F59E0B", shape: "🤝", prompt: "Good friends share their toys! Tap Share Toys!" },
    { id: "wash", name: "Wash Hands", bg: "#06B6D4", shape: "🧼", prompt: "Before eating, we wash our hands! Tap Wash Hands!" },
    { id: "read", name: "Read a Book", bg: "#8B5CF6", shape: "📖", prompt: "Reading books makes our brain strong! Tap Read a Book!" }
  ]}
};
let fpPack = "animals", fpChoices = [], fpTarget = null;

function renderTripleFindPic(root){
  const pack = FINDPIC_PACKS[fpPack] || FINDPIC_PACKS.animals;
  if (pack.custom) {
    const arr = pack.custom.slice(); shuffleArr(arr);
    fpChoices = arr.slice(0, 3);
    fpTarget = fpChoices[Math.floor(Math.random()*fpChoices.length)];
    lastPromptVoice = fpTarget.prompt;
  } else {
    const allItems = getWorldItems("ALL");
    const pool = pack.ids.map(id => allItems.find(x => x.id === id)).filter(Boolean);
    shuffleArr(pool);
    fpChoices = pool.slice(0, 3);
    fpTarget = fpChoices[Math.floor(Math.random()*fpChoices.length)];
    lastPromptVoice = pack.soundFirst ? ("Listen closely! Which one is the " + fpTarget.name + "?") : ("Can you tap the " + fpTarget.name + "?");
  }

  root.innerHTML = `
    <div class="fs-stage kids-stage">
      ${stageHeader("🔊 Find the Picture! (6 Packs)", `<span class="star-pill">⭐ ${state.tripleStars}</span>`, true)}
      <div class="setup-body" style="text-align:center">
        <div class="opt-row" style="justify-content:center;margin-bottom:14px">
          ${Object.keys(FINDPIC_PACKS).map(k=>`<button class="opt-btn ${fpPack===k?'active':''}" onclick="fpPack='${k}';renderTripleFindPic(document.getElementById('appRoot'))">${FINDPIC_PACKS[k].label}</button>`).join("")}
        </div>
        <button class="btn-listen-big" onclick="playFindPicCue()">🔊 Tap to Hear Again!</button>
        <div class="sq-photo-grid">
          ${fpChoices.map(c => pack.custom ? `
            <button class="sq-photo-btn" data-fpid="${c.id}" style="background:${c.bg};color:#fff;padding:24px 12px" onclick="pickFindPic('${c.id}')">
              <div style="font-size:4.5rem">${c.shape}</div>
              <span style="color:#fff">${c.name}</span>
            </button>
          ` : `
            <button class="sq-photo-btn" data-fpid="${c.id}" onclick="pickFindPic('${c.id}')">
              <img src="${getPhotoSrc(c.id)}" alt="${c.name}">
              <span>${c.name}</span>
            </button>
          `).join("")}
        </div>
      </div>
    </div>
  `;
  setTimeout(() => playFindPicCue(), 280);
  scheduleSoloIdleHint(lastPromptVoice, ".sq-photo-btn[data-fpid='" + fpTarget.id + "']");
}

window.playFindPicCue = function(){
  const pack = FINDPIC_PACKS[fpPack];
  if (pack && pack.soundFirst && fpTarget) {
    playRealAnimalSound(fpTarget.id);
    setTimeout(() => speakText("Tap the " + fpTarget.name + "!", 0.88, 1.15), 1400);
  } else if (lastPromptVoice) {
    speakText(lastPromptVoice, 0.88, 1.15);
  }
};

window.pickFindPic = function(id){
  clearIdleHint();
  if (id === fpTarget.id) {
    state.tripleStars++; saveState(); playSfx("win"); launchConfetti();
    speakText(randomPraise() + " That is " + fpTarget.name + "!", 0.92, 1.2);
    setTimeout(() => renderTripleFindPic(document.getElementById("appRoot")), 1350);
  } else {
    const picked = fpChoices.find(x => x.id === id);
    playSfx("tap");
    speakText("That is " + (picked?picked.name:"not it") + "! Let's find " + fpTarget.name + "!", 0.9, 1.1);
    scheduleSoloIdleHint(lastPromptVoice, ".sq-photo-btn[data-fpid='" + fpTarget.id + "']");
  }
};

// --- CLONE 3: REAL-PHOTO SORTING (5 CONCEPTS) ---
const SORT_CONCEPTS = {
  habitat: { label: "🌍 Land / Water / Sky", bins: ["Land", "Water", "Sky"], items: [
    {id:"elephant",name:"Elephant",bin:"Land"},{id:"lion",name:"Lion",bin:"Land"},{id:"cow",name:"Cow",bin:"Land"},{id:"tractor",name:"Tractor",bin:"Land"},
    {id:"dolphin",name:"Dolphin",bin:"Water"},{id:"whale",name:"Whale",bin:"Water"},{id:"boat",name:"Boat",bin:"Water"},{id:"duck",name:"Duck",bin:"Water"},
    {id:"airplane",name:"Airplane",bin:"Sky"},{id:"parrot",name:"Parrot",bin:"Sky"},{id:"owl",name:"Owl",bin:"Sky"},{id:"rainbow",name:"Rainbow",bin:"Sky"}
  ]},
  size: { label: "🐘 Big vs Small", bins: ["Big", "Small"], items: [
    {id:"elephant",name:"Elephant",bin:"Big"},{id:"whale",name:"Whale",bin:"Big"},{id:"bus",name:"School Bus",bin:"Big"},{id:"train",name:"Train",bin:"Big"},
    {id:"bee",name:"Honeybee",bin:"Small"},{id:"ladybug",name:"Ladybug",bin:"Small"},{id:"snail",name:"Snail",bin:"Small"},{id:"frog",name:"Frog",bin:"Small"}
  ]},
  kind: { label: "🍎 Fruits vs Animals", bins: ["Fruit", "Animal"], items: [
    {id:"apple",name:"Apple",bin:"Fruit"},{id:"banana",name:"Banana",bin:"Fruit"},{id:"mango",name:"Mango",bin:"Fruit"},{id:"pineapple",name:"Pineapple",bin:"Fruit"},
    {id:"tiger",name:"Tiger",bin:"Animal"},{id:"dog",name:"Dog",bin:"Animal"},{id:"monkey",name:"Monkey",bin:"Animal"},{id:"sheep",name:"Sheep",bin:"Animal"}
  ]},
  daynight: { label: "☀️ Day vs Night", bins: ["Daytime", "Nighttime"], items: [
    {id:"sun",name:"Sun",bin:"Daytime"},{id:"sunflower",name:"Sunflower",bin:"Daytime"},{id:"rooster",name:"Rooster",bin:"Daytime"},{id:"bus",name:"School Bus",bin:"Daytime"},
    {id:"owl",name:"Owl",bin:"Nighttime"},{id:"lamp",name:"Bedside Lamp",bin:"Nighttime"}
  ]},
  temp: { label: "🔥 Hot vs Cold", bins: ["Warm / Hot", "Cool / Wet"], items: [
    {id:"sun",name:"Warm Sun",bin:"Warm / Hot"},{id:"firetruck",name:"Fire Truck",bin:"Warm / Hot"},{id:"lamp",name:"Warm Lamp",bin:"Warm / Hot"},
    {id:"rain_cloud",name:"Rain Cloud",bin:"Cool / Wet"},{id:"whale",name:"Cool Ocean Whale",bin:"Cool / Wet"},{id:"milk",name:"Cold Milk",bin:"Cool / Wet"}
  ]}
};
let sortMode = "habitat", sortItem = null;

function renderTripleSorting(root){
  const cfg = SORT_CONCEPTS[sortMode] || SORT_CONCEPTS.habitat;
  sortItem = cfg.items[Math.floor(Math.random()*cfg.items.length)];
  const vp = "Where does the " + sortItem.name + " belong? Tap the right box!";
  speakText(vp, 0.88, 1.15);
  scheduleSoloIdleHint(vp, ".sort-bin[data-bin='" + sortItem.bin + "']");
  root.innerHTML = `
    <div class="fs-stage kids-stage">
      ${stageHeader("🧺 Real-Photo Sorting (5 Concepts)", `<button class="btn-replay-sm" onclick="replayPromptVoice()">🔊</button><span class="star-pill">⭐ ${state.tripleStars}</span>`, true)}
      <div class="setup-body" style="text-align:center">
        <div class="opt-row" style="justify-content:center;margin-bottom:14px">
          ${Object.keys(SORT_CONCEPTS).map(k=>`<button class="opt-btn ${sortMode===k?'active':''}" onclick="sortMode='${k}';renderTripleSorting(document.getElementById('appRoot'))">${SORT_CONCEPTS[k].label}</button>`).join("")}
        </div>
        <div class="real-photo-card" style="margin:0 auto 18px;max-width:340px" onclick="speakText('${escapeJs(sortItem.name)}',0.88,1.15)">
          <img src="${getPhotoSrc(sortItem.id)}" alt="${sortItem.name}">
          <h2 style="font-size:1.6rem">${sortItem.name}</h2>
        </div>
        <div class="opt-row" style="justify-content:center;gap:14px">
          ${cfg.bins.map(b=>`<button class="sort-bin" data-bin="${b}" onclick="checkSort('${escapeJs(b)}')">${b}</button>`).join("")}
        </div>
      </div>
    </div>
  `;
}
window.checkSort = function(bin){
  clearIdleHint();
  if (bin === sortItem.bin) {
    state.tripleStars++; saveState(); playSfx("win"); launchConfetti();
    speakText(randomPraise() + " " + sortItem.name + " goes in " + bin + "!", 0.92, 1.2);
    setTimeout(() => renderTripleSorting(document.getElementById("appRoot")), 1300);
  } else {
    playSfx("tap");
    speakText("Good try! Think again, where does " + sortItem.name + " go?", 0.9, 1.1);
    scheduleSoloIdleHint(lastPromptVoice, ".sort-bin[data-bin='" + sortItem.bin + "']");
  }
};

// --- CLONE 4: TRACING STUDIO (4 MODES: A-Z, a-z, 1-20, SHAPES) ---
const TRACE_SETS = {
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""),
  lower: "abcdefghijklmnopqrstuvwxyz".split(""),
  nums: ["1","2","3","4","5","6","7","8","9","10","11","12","13","14","15","16","17","18","19","20"],
  shapes: ["Circle","Square","Triangle","Star","Heart"]
};
let traceSetKey = "upper", traceIdx = 0, traceColor = "#EF4444";

function renderTripleTracing(root){
  const list = TRACE_SETS[traceSetKey] || TRACE_SETS.upper;
  const item = list[traceIdx % list.length];
  const ph = traceSetKey === "shapes" ? ("Trace the " + item + "!") : ("Trace " + item + "!");
  const colors = ["#EF4444","#F59E0B","#10B981","#3B82F6","#8B5CF6","#EC4899"];
  lastPromptVoice = ph;
  root.innerHTML = `
    <div class="fs-stage kids-stage">
      ${stageHeader("✏️ Tracing Studio (4 Modes)", `<span class="star-pill">⭐ ${state.tripleStars}</span>`, true)}
      <div class="trace-wrap">
        <div class="opt-row" style="justify-content:center">
          <button class="opt-btn ${traceSetKey==='upper'?'active':''}" onclick="traceSetKey='upper';traceIdx=0;renderTripleTracing(document.getElementById('appRoot'))">A–Z</button>
          <button class="opt-btn ${traceSetKey==='lower'?'active':''}" onclick="traceSetKey='lower';traceIdx=0;renderTripleTracing(document.getElementById('appRoot'))">a–z</button>
          <button class="opt-btn ${traceSetKey==='nums'?'active':''}" onclick="traceSetKey='nums';traceIdx=0;renderTripleTracing(document.getElementById('appRoot'))">1–20</button>
          <button class="opt-btn ${traceSetKey==='shapes'?'active':''}" onclick="traceSetKey='shapes';traceIdx=0;renderTripleTracing(document.getElementById('appRoot'))">⭐ Shapes</button>
        </div>
        <div class="trace-top">
          <button class="kids-big-btn" onclick="stepTrace(-1)">⬅</button>
          <div class="trace-phonics" onclick="replayPromptVoice()">🔊 ${ph}</div>
          <button class="kids-big-btn" onclick="stepTrace(1)">➡</button>
        </div>
        <div class="trace-canvas-box"><canvas id="traceCanvas" width="560" height="340"></canvas></div>
        <div class="trace-tools">
          ${colors.map(c=>`<button class="crayon-btn ${traceColor===c?'active':''}" style="background:${c}" onclick="traceColor='${c}';renderTripleTracing(document.getElementById('appRoot'))"></button>`).join("")}
          <button class="opt-btn" onclick="initTraceCanvas()">🧽 Clear</button>
          <button class="btn-launch" style="margin:0;padding:10px 22px" onclick="finishTraceChar()">⭐ Done!</button>
        </div>
      </div>
    </div>
  `;
  initTraceCanvas();
  speakText(ph, 0.88, 1.15);
}
window.stepTrace = function(d){ const list = TRACE_SETS[traceSetKey]; traceIdx = (traceIdx + d + list.length) % list.length; renderTripleTracing(document.getElementById("appRoot")); };
window.finishTraceChar = function(){ state.tripleStars++; saveState(); bumpStarPills(); spawnFloatBadge("⭐ +1 Star!", "#F59E0B"); playSfx("win"); launchConfetti(); speakText(randomPraise(), 0.94, 1.2); safeTimeout(()=>stepTrace(1), 1150); };
window.initTraceCanvas = function(){
  const canvas = document.getElementById("traceCanvas"); if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const item = TRACE_SETS[traceSetKey][traceIdx % TRACE_SETS[traceSetKey].length];
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#CBD5E1"; ctx.lineWidth = 2; ctx.setLineDash([8,8]);
  ctx.beginPath(); ctx.moveTo(20, 65); ctx.lineTo(540, 65); ctx.moveTo(20, 275); ctx.lineTo(540, 275); ctx.stroke();
  ctx.setLineDash([10,10]); ctx.strokeStyle = "#94A3B8"; ctx.lineWidth = 6; ctx.fillStyle = "#E2E8F0";

  const cx = canvas.width/2, cy = canvas.height/2;
  if (traceSetKey === "shapes") {
    ctx.beginPath();
    if (item === "Circle") ctx.arc(cx, cy, 110, 0, Math.PI*2);
    else if (item === "Square") ctx.rect(cx-105, cy-105, 210, 210);
    else if (item === "Triangle") { ctx.moveTo(cx, cy-115); ctx.lineTo(cx+120, cy+100); ctx.lineTo(cx-120, cy+100); ctx.closePath(); }
    else if (item === "Star") {
      for (let i=0; i<10; i++) { const r=i%2===0?115:52, a=-Math.PI/2+i*Math.PI/5; ctx[i?'lineTo':'moveTo'](cx+Math.cos(a)*r, cy+Math.sin(a)*r); }
      ctx.closePath();
    } else {
      ctx.moveTo(cx, cy+95); ctx.bezierCurveTo(cx-140, cy+10, cx-120, cy-120, cx, cy-45); ctx.bezierCurveTo(cx+120, cy-120, cx+140, cy+10, cx, cy+95);
    }
    ctx.fill(); ctx.stroke();
  } else {
    ctx.font = "900 220px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(item, cx, cy+10); ctx.strokeText(item, cx, cy+10);
  }
  ctx.setLineDash([]);
  let drawing = false;
  const pt = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) }; };
  canvas.onpointerdown = (e) => { e.preventDefault(); drawing = true; try { canvas.setPointerCapture(e.pointerId); } catch(_){} const p = pt(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
  canvas.onpointermove = (e) => { if (!drawing) return; e.preventDefault(); const p = pt(e); ctx.lineTo(p.x, p.y); ctx.strokeStyle = traceColor; ctx.lineWidth = 22; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke(); };
  canvas.onpointerup = (e) => { drawing = false; try { canvas.releasePointerCapture(e.pointerId); } catch(_){} };
  canvas.onpointercancel = () => { drawing = false; };
};

// --- CLONE 5: BALLOON POP (5 MODES: ABC, 123, COLORS, SHAPES, SIGHT WORDS) ---
let balloonMode = "ABC", balloonTarget = "A";
function renderTripleBalloons(root){
  const pools = {
    ABC: "ABCDEFGHIJKLMNOPQRSTUV".split(""),
    "123": ["1","2","3","4","5","6","7","8","9","10"],
    COLORS: ["Red","Blue","Green","Yellow","Purple","Orange"],
    SHAPES: ["● Circle","■ Square","▲ Triangle","★ Star","♥ Heart"],
    WORDS: ["CAT","DOG","SUN","BUS","CUP","HAT","BEE","COW"]
  };
  const colorMap = { Red:"#EF4444", Blue:"#3B82F6", Green:"#10B981", Yellow:"#EAB308", Purple:"#8B5CF6", Orange:"#F97316" };
  const palette = ["#EF4444","#3B82F6","#10B981","#F59E0B","#8B5CF6","#EC4899"];
  const list = (pools[balloonMode] || pools.ABC).slice(); shuffleArr(list);
  const shown = list.slice(0, 6);
  balloonTarget = shown[Math.floor(Math.random()*shown.length)];
  const speakLbl = balloonTarget.replace(/^[^\w]+\s*/, "");
  const vp = "Pop " + speakLbl + "!";
  speakText(vp, 0.9, 1.18);
  scheduleSoloIdleHint(vp, ".balloon-btn[data-val='" + balloonTarget + "']");

  root.innerHTML = `
    <div class="fs-stage kids-stage">
      ${stageHeader("🎈 Balloon Pop (5 Modes)", `<button class="btn-replay-sm" onclick="replayPromptVoice()">🔊</button><span class="star-pill">⭐ ${state.tripleStars}</span>`, true)}
      <div class="opt-row" style="justify-content:center;padding:10px">
        ${["ABC","123","COLORS","SHAPES","WORDS"].map(m=>`<button class="opt-btn ${balloonMode===m?'active':''}" onclick="balloonMode='${m}';renderTripleBalloons(document.getElementById('appRoot'))">${m}</button>`).join("")}
      </div>
      <div class="quest-banner" onclick="replayPromptVoice()">🔊 <strong>${vp}</strong></div>
      <div class="balloon-sky">
        ${shown.map((val,i)=>{
          const bg = balloonMode==="COLORS" ? (colorMap[val]||palette[i]) : palette[i%palette.length];
          return `<button class="balloon-btn" data-val="${escapeHtml(val)}" style="background:${bg};animation-delay:${i*0.16}s;font-size:${val.length>4?'1.2rem':'2rem'}" onclick="popBalloon('${escapeJs(val)}',this)">${escapeHtml(val)}</button>`;
        }).join("")}
      </div>
    </div>
  `;
}
window.popBalloon = function(val, btn){
  clearIdleHint();
  if (val === balloonTarget) {
    playSfx("pop"); playSfx("ok"); btn.style.transform="scale(1.4)"; btn.style.opacity="0";
    state.tripleStars++; saveState(); launchConfetti();
    speakText(randomPraise() + " " + val.replace(/^[^\w]+\s*/,"") + "!", 0.95, 1.2);
    setTimeout(()=>renderTripleBalloons(document.getElementById("appRoot")), 950);
  } else {
    playSfx("tap"); speakText("Try again! " + lastPromptVoice, 0.9, 1.1);
    scheduleSoloIdleHint(lastPromptVoice, ".balloon-btn[data-val='" + balloonTarget + "']");
  }
};

// --- CLONE 6: 4-PIECE REAL-PHOTO PUZZLES (4 PACKS: Jungle, Farm, Ocean, Vehicles) ---
const PUZZLE_PACKS = {
  jungle: ["elephant","lion","tiger","peacock","monkey"],
  farm: ["cow","horse","rooster","dog","cat"],
  ocean: ["dolphin","whale","turtle","octopus","clownfish"],
  vehicles: ["firetruck","ambulance","police","train","bus"]
};
let pzPack = "jungle", pzImg = "elephant", pzOrder = [2,0,3,1], pzSel = -1;

function initPuzzle(pack, img){
  pzPack = pack || pzPack;
  const list = PUZZLE_PACKS[pzPack];
  pzImg = img || list[Math.floor(Math.random()*list.length)];
  pzOrder = [0,1,2,3];
  while (pzOrder.every((v,i)=>v===i)) shuffleArr(pzOrder);
  pzSel = -1;
}

function renderTriplePuzzles(root){
  if (!PUZZLE_PACKS[pzPack].includes(pzImg)) initPuzzle(pzPack);
  const vp = "Tap two pieces to swap and complete the " + pzImg + " photo!";
  lastPromptVoice = vp;
  root.innerHTML = `
    <div class="fs-stage kids-stage">
      ${stageHeader("🧩 4-Piece Real-Photo Puzzles", `<button class="btn-replay-sm" onclick="replayPromptVoice()">🔊</button><span class="star-pill">⭐ ${state.tripleStars}</span>`, true)}
      <div class="setup-body" style="text-align:center">
        <div class="opt-row" style="justify-content:center;margin-bottom:12px">
          ${Object.keys(PUZZLE_PACKS).map(k=>`<button class="opt-btn ${pzPack===k?'active':''}" onclick="initPuzzle('${k}');renderTriplePuzzles(document.getElementById('appRoot'))">${k.toUpperCase()}</button>`).join("")}
        </div>
        <div class="puzzle-grid">
          ${pzOrder.map((piece, slot) => {
            const bx = (piece % 2) * 100, by = Math.floor(piece / 2) * 100;
            return `<button class="pz-tile ${pzSel===slot?'sel':''}" style="background-image:url('${getPhotoSrc(pzImg)}');background-position:${bx}% ${by}%" onclick="tapPuzzleSlot(${slot})"></button>`;
          }).join("")}
        </div>
        <div style="margin-top:14px"><button class="opt-btn active" onclick="initPuzzle('${pzPack}');renderTriplePuzzles(document.getElementById('appRoot'))">🔀 Next Photo Puzzle</button></div>
      </div>
    </div>
  `;
}
window.tapPuzzleSlot = function(slot){
  playSfx("tap");
  if (pzSel < 0) { pzSel = slot; renderTriplePuzzles(document.getElementById("appRoot")); return; }
  const tmp = pzOrder[pzSel]; pzOrder[pzSel] = pzOrder[slot]; pzOrder[slot] = tmp; pzSel = -1;
  if (pzOrder.every((v,i)=>v===i)) {
    state.tripleStars++; saveState(); playSfx("win"); launchConfetti();
    playRealAnimalSound(pzImg);
    setTimeout(()=>speakText(randomPraise() + " You solved the " + pzImg + " puzzle!", 0.92, 1.2), 700);
  }
  renderTriplePuzzles(document.getElementById("appRoot"));
};

// --- CLONE 7: MUSICAL & PRETEND PLAY (Phone + 8-Key Xylophone + Counting Drum Pad) ---
let musicTab = "phone", drumCount = 0;
function renderTripleMusic(root){
  const contacts = ["elephant","lion","cow","dog","cat","rooster","firetruck","ambulance","train"];
  const xyloNotes = [
    {n:"C",f:261.6,c:"#EF4444"},{n:"D",f:293.7,c:"#F97316"},{n:"E",f:329.6,c:"#EAB308"},{n:"F",f:349.2,c:"#22C55E"},
    {n:"G",f:392.0,c:"#06B6D4"},{n:"A",f:440.0,c:"#3B82F6"},{n:"B",f:493.9,c:"#8B5CF6"},{n:"C2",f:523.3,c:"#EC4899"}
  ];
  let body = "";
  if (musicTab === "phone") {
    body = `
      <div class="quest-banner" style="background:#0284C7;border-radius:14px;margin-bottom:14px">📞 Tap any friend to call them and hear their real sound!</div>
      <div class="phone-grid">
        ${contacts.map(id=>`<button class="phone-btn" onclick="callAnimalFriend('${id}')"><img src="${getPhotoSrc(id)}" alt="${id}"><span>📞 ${id.toUpperCase()}</span></button>`).join("")}
      </div>
    `;
  } else if (musicTab === "xylo") {
    body = `
      <div class="quest-banner" style="background:#7C3AED;border-radius:14px;margin-bottom:14px">🎹 Tap the Rainbow Xylophone keys to make music!</div>
      <div class="xylo-row">
        ${xyloNotes.map((k,i)=>`<button class="xylo-key" style="background:${k.c};height:${230-i*12}px" onclick="playTone(${k.f},0.45,'triangle',0.25)">${k.n}</button>`).join("")}
      </div>
    `;
  } else {
    body = `
      <div class="quest-banner" style="background:#EA580C;border-radius:14px;margin-bottom:14px">🥁 Tap the drums to count 1 to 10 in rhythm!</div>
      <div style="font-size:3rem;font-weight:900;margin-bottom:14px">Count: ${drumCount}</div>
      <div class="opt-row" style="justify-content:center;gap:16px">
        ${[{l:"BOOM",f:110,c:"#EF4444"},{l:"CLAP",f:320,c:"#F59E0B"},{l:"DING",f:660,c:"#10B981"},{l:"POP",f:880,c:"#3B82F6"}].map(d=>`
          <button class="drum-pad" style="background:${d.c}" onclick="hitDrum(${d.f})">${d.l}</button>
        `).join("")}
      </div>
    `;
  }

  root.innerHTML = `
    <div class="fs-stage kids-stage">
      ${stageHeader("🎵 Phone, Xylophone & Drums", `<span class="star-pill">⭐ ${state.tripleStars}</span>`, true)}
      <div class="setup-body" style="text-align:center">
        <div class="opt-row" style="justify-content:center;margin-bottom:14px">
          <button class="opt-btn ${musicTab==='phone'?'active':''}" onclick="musicTab='phone';renderTripleMusic(document.getElementById('appRoot'))">📞 Animal Phone</button>
          <button class="opt-btn ${musicTab==='xylo'?'active':''}" onclick="musicTab='xylo';renderTripleMusic(document.getElementById('appRoot'))">🎹 Rainbow Xylophone</button>
          <button class="opt-btn ${musicTab==='drums'?'active':''}" onclick="musicTab='drums';drumCount=0;renderTripleMusic(document.getElementById('appRoot'))">🥁 Counting Drums</button>
        </div>
        ${body}
      </div>
    </div>
  `;
}
window.callAnimalFriend = function(id){
  playSfx("ring");
  setTimeout(()=>{ playRealAnimalSound(id); }, 350);
  setTimeout(()=>{ speakText("Hello! This is the " + id + "! Have a happy day!", 0.9, 1.15); }, 1800);
};
window.hitDrum = function(freq){
  playTone(freq, 0.2, "triangle", 0.28);
  drumCount = (drumCount % 10) + 1;
  speakText(String(drumCount), 1.0, 1.2);
  if (drumCount === 10) { state.tripleStars++; saveState(); launchConfetti(); }
  renderTripleMusic(document.getElementById("appRoot"));
};
window.playTone = playTone;

// --- CLONE 8: ALL 54 REAL-PHOTO WORD BOARDS (Filterable by all 6 Worlds) ---
let tCardWorld = "ALL", tCardIdx = 0, tCardTaps = 0;
function renderTripleCards(root){
  const list = getWorldItems(tCardWorld);
  const c = list[tCardIdx % list.length];
  root.innerHTML = `
    <div class="fs-stage kids-stage">
      ${stageHeader("📷 Real Photo Word Boards", `<span class="pill-info">${(tCardIdx%list.length)+1}/${list.length}</span>`, true)}
      <div class="opt-row" style="justify-content:center;padding:10px">
        ${[["ALL","All 54"],["jungle","Jungle"],["farm","Farm"],["ocean","Ocean"],["home","Home"],["city","City"],["garden","Garden"]].map(([k,l])=>`<button class="opt-btn ${tCardWorld===k?'active':''}" onclick="tCardWorld='${k}';tCardIdx=0;tCardTaps=0;renderTripleCards(document.getElementById('appRoot'))">${l}</button>`).join("")}
      </div>
      <div class="kids-card-stage">
        <button class="kids-big-btn" onclick="tCardIdx=(tCardIdx-1+${list.length})%${list.length};tCardTaps=0;renderTripleCards(document.getElementById('appRoot'))">⬅</button>
        <div class="real-photo-card" onclick="tapTriplePhotoCard('${c.id}','${escapeJs(c.name)}','${escapeJs(c.sentence)}')">
          <img src="${getPhotoSrc(c.id)}" alt="${c.name}">
          <h2>${c.name}</h2><p>${c.sentence}</p>
          <div class="tap-hint">👆 Tap 1: Name • Tap 2: Real Sound • Tap 3: Sentence</div>
        </div>
        <button class="kids-big-btn" onclick="tCardIdx=(tCardIdx+1)%${list.length};tCardTaps=0;renderTripleCards(document.getElementById('appRoot'))">➡</button>
      </div>
    </div>
  `;
}
window.tapTriplePhotoCard = function(id, name, sent){
  tCardTaps++;
  if (tCardTaps === 1) { playSfx("pop"); speakText(name, 0.86, 1.15); }
  else if (tCardTaps === 2) playRealAnimalSound(id);
  else if (tCardTaps % 2 === 1) speakText(sent, 0.88, 1.1);
  else playRealAnimalSound(id);
};

// =========================================================================
// 13. MASTER ADMIN PANEL (PIN 1234 — Analytics, Screen-Time, Concept Toggles)
// =========================================================================
function renderAdminDoor(root){
  const s = state.settings;
  const c = s.concepts || DEFAULT_CONCEPTS;
  const conceptMeta = [
    ["w_jungle","World 1: Wild Jungle"],["w_farm","World 2: Farm & Vehicles"],["w_ocean","World 3: Ocean & Beach"],
    ["w_home","World 4: Home & Kitchen"],["w_city","World 5: Busy City"],["w_garden","World 6: Garden & Weather"],
    ["g_findpic","Game: Find the Picture (6 Packs)"],["g_sorting","Game: Real-Photo Sorting (5)"],["g_tracing","Game: Tracing Studio (4)"],
    ["g_balloons","Game: Balloon Pop (5)"],["g_puzzles","Game: 4-Piece Puzzles (4)"],["g_music","Game: Phone, Xylo & Drums"]
  ];

  root.innerHTML = `
    <div class="fs-stage">
      ${stageHeader("⚙️ Master Admin v7 (PIN " + state.adminPin + ")", `<button class="opt-btn active" onclick="tryAutoSync(true)">☁️ Sync Now</button>`)}
      <div class="admin-grid">
        <div class="setup-card">
          <h3>📊 Per-Student Analytics, Missions, PINs &amp; Screen-Time</h3>
          <div class="analytics-list">
            ${state.students.map((st,i)=>{
              const acc = st.total ? Math.round((st.correct/st.total)*100) : 0;
              return `
                <div class="an-card" style="border-left:5px solid ${st.color}">
                  <div class="an-head"><strong>${st.name} (G${st.grade})</strong><span>⭐ ${st.xp} XP • 🎯 ${acc}% • 🩺 ${st.mistakes.length} clinic • ⏱ ${Math.floor((st.usedSecToday||0)/60)}m today</span></div>
                  <div class="muted" style="font-size:0.8rem">Weakest: ${escapeHtml(getWeakestTopic(st))}</div>
                  <div class="an-row">
                    <input class="text-input" id="mis_${i}" value="${escapeHtml(st.mission||'')}" placeholder="Today's Mission">
                    <input class="text-input" style="max-width:78px" id="pin_${i}" value="${escapeHtml(st.pin)}" maxlength="4">
                    <select class="sel-input" style="max-width:110px" id="lim_${i}">
                      ${[0,15,30,45,60].map(m=>`<option value="${m}" ${(st.limitMin||0)===m?'selected':''}>${m===0?'No Limit':m+'m/day'}</option>`).join("")}
                    </select>
                    <button class="opt-btn active" onclick="saveStudentAdmin(${i})">Save</button>
                  </div>
                </div>
              `;
            }).join("")}
            <div class="an-card" style="border-left:5px solid #F59E0B">
              <div class="an-head"><strong>Triple I Force (Ages 3–6)</strong><span>⭐ ${state.tripleStars} Stars • ⏱ ${Math.floor((s.tripleUsedSecToday||0)/60)}m today</span></div>
              <div class="an-row">
                <select class="sel-input" style="max-width:160px" onchange="state.settings.tripleLimitMin=Number(this.value);saveState();showToast('Limit saved!','#059669')">
                  ${[0,15,30,45,60].map(m=>`<option value="${m}" ${(s.tripleLimitMin||0)===m?'selected':''}>${m===0?'No Time Limit':m+' min/day'}</option>`).join("")}
                </select>
                <button class="opt-btn" onclick="state.settings.tripleUsedSecToday=0;saveState();renderApp()">Reset Timer</button>
              </div>
            </div>
          </div>
        </div>

        <div class="setup-card">
          <h3>🎛️ Master System ON / OFF Switches</h3>
          <div class="toggle-list">
            ${[
              ["bilingualSinhala","Bilingual Sinhala Definitions (Grades 5 & 7)"],
              ["readAloud","English Read-Aloud"],
              ["doublePoints","Double XP & Arena Points"],
              ["showTripleI","Show Triple I Force on 5-Card Gate"],
              ["autoBootTripleI","Auto-Boot Tablet into Triple I Force"]
            ].map(([k,lbl])=>`<label class="toggle-row"><span>${lbl}</span><input type="checkbox" ${s[k]?'checked':''} onchange="state.settings['${k}']=this.checked;saveState();showToast('Saved!','#059669')"></label>`).join("")}
          </div>
          <h3 style="margin-top:14px">🧩 Triple I Force Concept Toggles (ON/OFF)</h3>
          <div class="concept-toggles">
            ${conceptMeta.map(([k,lbl])=>`<label class="toggle-row" style="padding:7px 10px;font-size:0.82rem"><span>${lbl}</span><input type="checkbox" ${c[k]!==false?'checked':''} onchange="state.settings.concepts['${k}']=this.checked;saveState();showToast('Updated!','#059669')"></label>`).join("")}
          </div>
          <h3 style="margin-top:14px">🔐 Master PIN, Sheets Sync &amp; Offline Audio</h3>
          <div class="an-row">
            <input class="text-input" id="adminPinInp" value="${escapeHtml(state.adminPin)}" maxlength="4" style="max-width:95px">
            <input class="text-input" id="sheetsUrlInp" value="${escapeHtml(s.sheetsUrl||'')}" placeholder="Google Apps Script URL">
            <button class="opt-btn active" onclick="saveMasterSystem()">Save</button>
          </div>
          <div class="opt-row" style="margin-top:10px">
            <button class="opt-btn active" onclick="cacheAllRealSounds()">⬇️ Cache Real Sounds Offline</button>
            <button class="opt-btn" onclick="exportBackupJson()">💾 Export JSON</button>
            <button class="opt-btn" onclick="document.getElementById('importFile').click()">📂 Import JSON</button>
            <input type="file" id="importFile" accept=".json" style="display:none" onchange="importBackupJson(event)">
            <button class="opt-btn" onclick="state.seenIds={};saveState();showToast('Seen Qs reset!','#0284C7')">🔄 Reset Seen Qs</button>
          </div>
          <div id="cacheStatus" class="muted" style="margin-top:8px;font-size:0.82rem">Sync Queue: ${state.syncQueue.length} • Last sync: ${state.lastSync || "Not yet"}</div>
        </div>
      </div>
    </div>
  `;
}

window.saveStudentAdmin = function(i){
  state.students[i].mission = document.getElementById("mis_"+i)?.value || "";
  const pin = (document.getElementById("pin_"+i)?.value || "").replace(/\D/g,"");
  if (pin.length === 4) state.students[i].pin = pin;
  state.students[i].limitMin = Number(document.getElementById("lim_"+i)?.value || 0);
  saveState(); showToast("Updated " + state.students[i].name + "!", "#059669");
};
window.saveMasterSystem = function(){
  const p = (document.getElementById("adminPinInp")?.value || "").replace(/\D/g,"");
  if (p.length === 4) state.adminPin = p;
  state.settings.sheetsUrl = (document.getElementById("sheetsUrlInp")?.value || "").trim();
  saveState(); showToast("Master Settings Saved!", "#059669");
};
window.cacheAllRealSounds = async function(){
  const stEl = document.getElementById("cacheStatus");
  if (!("caches" in window)) { showToast("Works on live HTTPS GitHub Pages", "#B45309"); return; }
  const urls = Object.values(REAL_AUDIO_URLS); let ok = 0;
  try {
    const cache = await caches.open("aiia-force-v7-audio");
    for (const u of urls) {
      try { const res = await fetch(u, { mode: "cors" }); if (res.ok) { await cache.put(u, res); ok++; } } catch (e) {}
      if (stEl) stEl.textContent = "Caching real sounds: " + ok + "/" + urls.length + "...";
    }
    showToast("Cached " + ok + "/" + urls.length + " real sounds!", "#059669");
  } catch (e) { showToast("Connect to Wi-Fi on GitHub Pages to cache", "#B45309"); }
};
window.exportBackupJson = function(){
  const blob = new Blob([JSON.stringify(state,null,2)], {type:"application/json"});
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "AIIA_FORCE_v7_Backup.json"; a.click();
};
window.importBackupJson = function(ev){
  const f = ev.target.files && ev.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => { try { const o = JSON.parse(r.result); if (o && Array.isArray(o.students)) { state = Object.assign(state, o); saveState(); showToast("Imported!","#059669"); renderApp(); } } catch (e) { showToast("Invalid JSON","#DC2626"); } };
  r.readAsText(f);
};

// =========================================================================
// 14. UTILITIES & BOOT
// =========================================================================
function shuffleArr(a){ for (let i=a.length-1; i>0; i--) { const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } }
function escapeHtml(s){ return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
function escapeJs(s){ return String(s||"").replace(/\\/g,"\\\\").replace(/'/g,"\\'").replace(/\n/g," "); }
function formatMMSS(sec){ const s=Math.max(0,sec); return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0"); }

window.addEventListener("load", () => {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(()=>{});
  if (state.settings.autoBootTripleI && state.settings.showTripleI) { activeUserIdx = 99; currentScreen = "triple_doors"; }
  renderApp();
  tryAutoSync(false);
});

