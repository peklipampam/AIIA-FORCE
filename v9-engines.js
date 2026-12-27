'use strict';
// Finds the basic form of a printed word, so that "tap any word" also works for plants, carried, moving, went ...
const WORD_IRREGULAR = Object.fromEntries("went:go gone:go goes:go came:come saw:see seen:see took:take taken:take gave:give wrote:write ate:eat eaten:eat drank:drink ran:run made:make said:say told:tell knew:know known:know grew:grow grown:grow thought:think bought:buy taught:teach caught:catch found:find felt:feel kept:keep left:leave lost:lose met:meet sent:send slept:sleep spent:spend stood:stand understood:understand won:win sold:sell held:hold heard:hear built:build brought:bring began:begin begun:begin broke:break chose:choose chosen:choose drove:drive driven:drive fell:fall fallen:fall flew:fly flown:fly forgot:forget forgotten:forget rode:ride ridden:ride rose:rise risen:rise spoke:speak spoken:speak stole:steal stolen:steal swam:swim swum:swim threw:throw thrown:throw wore:wear worn:wear blew:blow blown:blow froze:freeze sang:sing sung:sing sat:sit got:get lay:lie led:lead paid:pay laid:lay shone:shine shook:shake hid:hide bit:bite bitten:bite became:become drew:draw drawn:draw shown:show men:man women:woman teeth:tooth mice:mouse geese:goose halves:half leaves:leaf lives:life wolves:wolf knives:knife shelves:shelf loaves:loaf thieves:thief selves:self better:good worse:bad worst:bad farther:far lying:lie dying:die children:child feet:foot bases:base axes:axis had:have has:have did:do does:do done:do used:use using:use tied:tie died:die being:be been:be am:be doing:do going:go whom:who rang:ring rung:ring forgave:forgive forgiven:forgive swore:swear sworn:swear tore:tear torn:tear wove:weave woven:weave bent:bend drunk:drink sunk:sink sank:sink shrank:shrink shrunk:shrink forbade:forbid forbidden:forbid forsook:forsake forsaken:forsake hidden:hide woke:wake woken:wake sought:seek struck:strike color:colour colors:colour colorful:colourful heroes:hero potatoes:potato mangoes:mango".split(" ").map(x => x.split(":")));
const WORD_COMPARE = new Set("fast slow big small large long short tall high low heavy light hot cold warm cool strong weak old young easy hard wide narrow deep clean dirty safe dry wet cheap near loud soft quick clear simple healthy smart fresh kind great close bright dark rich poor calm brave gentle happy sad early late thick thin sharp smooth rough strict polite careful usual correct exact main natural special direct equal regular immediate complete perfect silent quiet proper accurate extreme sudden different free fair honest patient slight few neat secret faithful equal actual whole firm true tidy noisy tasty".split(" "));
function wordForms(w){
  const f = [w], add = x => { if (x.length > 1 && !f.includes(x)) f.push(x); }, un = x => { if (/([bdglmnprt])\1$/.test(x)) add(x.slice(0, -1)); };
  if (Object.prototype.hasOwnProperty.call(WORD_IRREGULAR, w)) add(WORD_IRREGULAR[w]);
  if (/ies$/.test(w)) add(w.slice(0, -3) + "y");
  if (/s$/.test(w) && !/ss$/.test(w)) { add(w.slice(0, -1)); if (/(s|x|z|ch|sh|o)es$/.test(w)) add(w.slice(0, -2)); }
  if (/ied$/.test(w)) add(w.slice(0, -3) + "y");
  if (/[^e]ed$/.test(w) && w.length > 4) { add(w.slice(0, -1)); add(w.slice(0, -2)); un(w.slice(0, -2)); }
  if (/ing$/.test(w) && w.length > 5) { const b = w.slice(0, -3); add(b + "e"); add(b); un(b); }
  const c = x => { if (WORD_COMPARE.has(x)) add(x); }, m = w.match(/^(.+?)(er|est|ly)$/);
  if (m) { const b = m[1]; c(b); c(b + "e"); if (/i$/.test(b)) c(b.slice(0, -1) + "y"); if (/(.)\1$/.test(b)) c(b.slice(0, -1)); }
  return f;
}
// Every place that can explain a word: story dictionary, lesson word list (once it is loaded), everyday words
const WORD_COMMON = Object.fromEntries(String((window.AIIA_V91 || {}).common || "").split("|").filter(Boolean).map(x => { const i = x.indexOf("="); return [x.slice(0, i), x.slice(i + 1)]; }));
let wordLexMap = null;
function findWord(clean){
  const D = (window.AIIA_CONTENT && window.AIIA_CONTENT.dict) || {}, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  if (!wordLexMap && v9Lex) { wordLexMap = {}; v9Lex.entries.forEach(e => { if (!own(wordLexMap, e.word)) wordLexMap[e.word] = e; }); }
  for (const w of wordForms(clean)) {
    if (own(D, w)) return { w, en: D[w].en || D[w].def || "", si: D[w].si || "", audio: wordLexMap && own(wordLexMap, w) ? wordLexMap[w].audio : "" };
    if (wordLexMap && own(wordLexMap, w)) { const e = wordLexMap[w]; return { w, en: e.en_meaning, si: e.si_meaning, audio: e.audio }; }
    if (own(WORD_COMMON, w)) return { w, en: "", si: WORD_COMMON[w], audio: "" };
  }
  return null;
}
'use strict';
// =========================================================================
// AIIA FORCE v9.3.0 — THE DOORS
// app.js owns state, PIN, sync, games and the exam runner. This file owns the student home, the five doors,
// lessons, daily mission, words, awards, host studio, offline packs, parent admin and the Triple I extras.
// Both files are plain scripts and share the same global names.
// =========================================================================
const V91 = window.AIIA_V91 || {};
const DAY_MS = 86400000;
const esc = escapeHtml, ejs = escapeJs;
const me = () => state.students[activeUserIdx] || state.students[0];
const cnt = o => Object.keys(o || {}).length;
const plural = (n, one, many) => n + " " + (n === 1 ? one : many || one + "s");
const siOn = st => state.settings.bilingualSinhala && (st || me()).langMode !== "en";
const siText = (st, pack) => pack.exam_medium === "si" || (siOn(st) && st.langMode === "si"); // buttons and hints of a lesson in Sinhala
const page = (title, right, body, cls) => `<div class="fs-stage ${cls || ""}">${studentBar(title, right || "")}<div class="setup-body">${body}</div></div>`;
const btn = (label, js, cls, extra) => `<button class="${cls || "opt-btn"}" ${extra || ""} onclick="${js}">${label}</button>`;
const speakBtn = (clip, text) => `<button class="btn-mini-spk" aria-label="Listen" onclick="say('${ejs(clip || "none")}','${ejs(text)}',0.88,1)">🔊</button>`;
const mixed = a => { const b = a.slice(); shuffleArr(b); return b; };
// answer options in a new order; the right one never stands at the same place three times in a row
let lastSpots = [];
function optMix(opts){
  let b, at, n = 0; do { b = mixed(opts); at = b.findIndex(o => o.ok || o.isCorrect); } while (lastSpots.length > 1 && lastSpots.every(x => x === at) && ++n < 20);
  lastSpots = lastSpots.concat(at).slice(-2); return b;
}
window.AIIA_DOORS = {};
const DOORS = window.AIIA_DOORS;

// --- A. PACKS IN MEMORY ----------------------------------------------------
let v9Catalog = null, v9Lex = null, v9RenderSeq = 0;
const v9Packs = {}, v9Fail = {};
function jget(url, fresh){ return fetch(url, fresh ? { cache: "reload" } : undefined).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }); }
function ensureCatalog(fresh){ return v9Catalog && !fresh ? Promise.resolve(v9Catalog) : jget("./catalog.json", fresh).then(c => (v9Catalog = c)); }
function ensurePack(p){
  if (v9Packs[p.pack_id]) return Promise.resolve(v9Packs[p.pack_id]);
  return jheal(p.file, d => d.pack_id === p.pack_id).then(d => { v9Packs[p.pack_id] = d; delete v9Fail[p.pack_id]; registerPackQuestions(d); return d; }).catch(() => { v9Fail[p.pack_id] = true; return null; });
}
// A damaged or missing copy is fetched again from the server, and the good copy replaces the bad one
function jheal(url, right){
  const test = d => { if (!d || !right(d)) throw new Error("wrong file"); return d; };
  return jget(url).then(test).catch(() => fetch(url, { cache: "reload" }).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); const copy = r.clone(); return r.json().then(test).then(d => { if ("caches" in window) caches.open(window.AIIA_CONFIG.packsCache).then(c => c.put(url, copy)).catch(() => {}); return d; }); }));
}
window.retryPacks = function(){ Object.keys(v9Fail).forEach(k => delete v9Fail[k]); renderApp(); };
// The school year has three terms. A term opens one week before it begins; a parent can choose another one in Admin.
const packTerm = p => Number((p || {}).term || 1);
function termStart(n){ const d = V91.dates || {}, t = (state.settings.calendar === "muslim" && d["term" + n + "_muslim"]) || d["term" + n]; return Array.isArray(t) ? t[0][0] : (t || {}).from || ""; }
function termEnd(n){ const d = V91.dates || {}, t = (state.settings.calendar === "muslim" && d["term" + n + "_muslim"]) || d["term" + n]; return Array.isArray(t) ? t[t.length - 1][1] : (t || {}).to || ""; }
function termByDate(day){
  const at = day ? new Date(day + "T12:00:00") : new Date(), now = dateStr(new Date(at.getTime() + 7 * DAY_MS)), m = at.getMonth(), y = termStart(1).slice(0, 4);
  if (y && dateStr(at).slice(0, 4) > y) return m < 4 ? 1 : m < 8 ? 2 : 3; // the dates of a later year are not known yet
  return termStart(3) && now >= termStart(3) ? 3 : termStart(2) && now >= termStart(2) ? 2 : 1;
}
function termNow(){ const f = Number((state.settings || {}).termMode || 0); return f >= 1 && f <= 3 ? f : termByDate(); }
// Only packs of the child's own grade that a parent has not switched off. Without a term: the current one.
const packsOf = grade => ((v9Catalog || {}).packs || []).filter(p => Number(p.grade) === Number(grade) && !(state.settings.packsOff || {})[p.pack_id]);
function packList(grade, term){ return packsOf(grade).filter(p => packTerm(p) === (term || termNow())); }
const packsSoFar = grade => packsOf(grade).filter(p => packTerm(p) <= termNow()); // for repairs, words and older marks
function ensureGrade(grade){ return ensureCatalog().then(() => Promise.all(packsSoFar(grade).map(ensurePack))); }
// The pack of a subject for this term, or its newest earlier one: packFor("g5_islam")
const packFor = subject => { for (let t = termNow(); t > 0; t--) { const p = ((v9Catalog || {}).packs || []).find(x => x.pack_id === subject + "_t" + t); if (p) return p.pack_id; } return subject + "_t1"; };
function ensureLexicon(){ return v9Lex ? Promise.resolve(v9Lex) : jheal("./master_lexicon.json", d => Array.isArray(d.entries)).then(d => (v9Lex = d)); }
// recorded words of this term and the terms before
function loadWordAudio(){ ((v9Catalog || {}).audio || []).filter(a => /^lexicon_t[1-3]$/.test(a.id) && Number(a.id.slice(-1)) <= termNow()).forEach(a => loadAudioPack(a.id)); }
const myPacks = st => packList((st || me()).grade).map(p => v9Packs[p.pack_id]).filter(Boolean);
// Draw at once when the data is on the tablet. Otherwise show a wait card, load, and draw again.
let v9LoadFailed = false;
function ready(root, title, needWords, more){ // more: ids of packs from a later term that this page shows
  const st = me(), extra = () => packsOf(st.grade).filter(p => (more || []).includes(p.pack_id)), open = v9Catalog && packsSoFar(st.grade).concat(extra()).every(p => v9Packs[p.pack_id] || v9Fail[p.pack_id]);
  if (open && (!needWords || v9Lex)) return true;
  if (v9LoadFailed) {
    v9LoadFailed = false;
    root.innerHTML = page(title, "", `<div class="setup-card"><h3>These lessons are not on this tablet yet</h3><p class="lead">Connect to Wi-Fi once. The app then keeps them for offline use.</p>${btn("Try again", "renderApp()", "btn-launch")}</div>`);
    return false;
  }
  const seq = ++v9RenderSeq, door = currentDoor;
  root.innerHTML = page(title, "", `<div class="setup-card"><p class="lead">Opening...</p></div>`);
  Promise.all([ensureGrade(st.grade).then(() => Promise.all(extra().map(ensurePack))), needWords ? ensureLexicon() : null]).then(() => true).catch(() => false).then(ok => {
    if (seq !== v9RenderSeq || curScreen() !== "door_stage" || currentDoor !== door) return;
    v9LoadFailed = !ok; renderApp();
  });
  return false;
}
function findUnit(uid){ for (const id of Object.keys(v9Packs)) { const i = v9Packs[id].units.findIndex(u => u.unit_id === uid); if (i >= 0) return { pack: v9Packs[id], unit: v9Packs[id].units[i], idx: i }; } return null; }
const isSeal = (st, uid) => !!(st.seals || {})[uid], isGreen = (st, uid) => !!(st.completedUnits || {})[uid] || isSeal(st, uid), isFlagged = (st, uid) => !!(st.flaggedUnits || {})[uid];
const nowUnit = (st, pack) => pack.units.find(u => !isGreen(st, u.unit_id)) || null;

// --- B. UNIT MARKS, SEALS AND THE SILENT TRUST CHECK -------------------------
function touch(st){ st.updatedAt = Date.now(); saveState(); }
function touchParent(st){ st.cfgAt = Date.now(); touch(st); } // a change made by a parent
window.queueTrustCheck = function(st, uid){
  if (isSeal(st, uid) || (st.trustQueue || []).some(t => t.uid === uid)) return;
  st.trustQueue = (st.trustQueue || []).concat([{ uid, due: Date.now() + (2 + Math.floor(Math.random() * 3)) * DAY_MS }]);
};
function setGreen(st, uid){ if (!isGreen(st, uid)) logDay(st, { u: 1 }); st.completedUnits[uid] = Date.now(); delete st.flaggedUnits[uid]; st.unitClock[uid] = Date.now(); planRev(st, uid); }
function sealUnit(st, uid){
  const fresh = !isSeal(st, uid);
  setGreen(st, uid);
  st.seals[uid] = st.seals[uid] || Date.now();
  st.trustQueue = (st.trustQueue || []).filter(t => t.uid !== uid);
  if (!st.badges.includes("unit_seal_1")) st.badges.push("unit_seal_1");
  touch(st);
  if (fresh) enqueueSync("seal", { uid });
  return fresh;
}
function unGreen(st, uid, flag){ delete st.completedUnits[uid]; if (st.rev) delete st.rev[uid]; st.unitClock[uid] = Date.now(); st.trustQueue = (st.trustQueue || []).filter(t => t.uid !== uid); if (flag) st.flaggedUnits[uid] = true; touch(st); }
window.markUnit = function(uid, what){
  const st = state.students[activeUserIdx]; if (!st) return;
  if (what === "know") {
    if (!window.lessonRead(uid)) { showToast("Read every part first", "#B45309"); return; }
    if (st.gate && !isSeal(st, uid)) { showToast("Answer two questions first"); window.startUnitTest(uid); return; }
    setGreen(st, uid); window.queueTrustCheck(st, uid); playSfx("ok"); showToast("Marked. You can skip this page.", "#059669");
  } else if (what === "flag") {
    if (isFlagged(st, uid)) delete st.flaggedUnits[uid]; else st.flaggedUnits[uid] = true;
    st.unitClock[uid] = Date.now(); playSfx("tap"); if (isFlagged(st, uid)) showToast("Saved for revision", "#B45309");
  } else unGreen(st, uid, false);
  touch(st); enqueueSync("syllabus_unit", { uid, done: isGreen(st, uid), flag: isFlagged(st, uid) }); renderApp();
};

// --- C. ONE SMALL QUIZ ENGINE FOR LESSONS, MISSION, PUZZLES AND LEGENDS -------
// item: { q, en?, si?, svg?, opts:[{txt|svg, ok}], why, tuple? (bank question), topic? (generated), unit? }
let quiz = null;
function startQuiz(key, items, o){ quiz = Object.assign({ key, items, i: 0, picked: -1, right: 0, miss: [], done: false, t0: Date.now() }, o || {}); renderApp(); }
const quizOn = key => quiz && quiz.key === key;
function packItem(pack, unit, i){
  const q = unit.questions[i], si = pack.exam_medium === "si", o = si && q.o_si ? q.o_si : q.o, more = (si && q.o_si ? q.x_si : q.x) || [], two = !si && q.o_si && siOn(), siTop = !si && !!q.q_si && siOn() && me().langMode === "si", tr = two ? q.o_si.filter((_, k) => k !== q.a).concat(q.x_si || []) : [];
  // a question with more than three wrong answers shows other ones each time
  const wrong = mixed(o.filter((_, k) => k !== q.a).concat(more).map((txt, k) => ({ txt, sub: tr[k] || "", ok: false }))).slice(0, 3), opts = optMix([{ txt: o[q.a], sub: two ? q.o_si[q.a] : "", ok: true }].concat(wrong)).map(x => siTop && x.sub ? Object.assign(x, { txt: x.sub, sub: x.txt }) : x);
  const it = { q: si && q.q_si ? q.q_si : q.q, en: si && q.q_si ? q.q : "", si: !si && q.q_si && siOn() ? q.q_si : "", opts, why: si && q.why_si ? q.why_si : q.why, why2: !si && q.why_si && siOn() ? q.why_si : "", tuple: packTuples.get("pk:" + unit.unit_id + ":" + i), unit: unit.unit_id, part: q.s, subject: pack.subject, icon: pack.icon };
  return siTop && it.si ? Object.assign(it, { q: it.si, si: it.q, why: it.why2 || it.why, why2: it.why2 ? it.why : "" }) : it;
}
function bankItem(q){ const m = /^pk:(.+):(\d+)$/.exec(q[0]), f = m && findUnit(m[1]); return f ? packItem(f.pack, f.unit, Number(m[2])) : { q: q[3], opts: optMix(q[4].map((t, k) => ({ txt: t, ok: k === 0 }))), why: q[5], tuple: q, en: q[6] || "" }; }
function iqItem(p){ return { q: p.q, en: p.en, svg: p.svg, opts: optMix(p.opts.map((o, k) => typeof o === "object" ? { svg: o.svg, ok: k === 0 } : { txt: o, ok: k === 0 })), why: p.tip, topic: "G5 IQ " + ({ fig: "pictures", num: "numbers", log: "logic" })[p.kind] }; }
// the answers can be tapped as soon as the question can have been read
function quizHold(it){
  if (quiz.heldFor !== quiz.i) { quiz.heldFor = quiz.i; const w = (it.q + " " + (it.kind ? "" : it.opts.map(o => o.txt || "").join(" "))).split(/\s+/).length; quiz.openAt = Date.now() + (noWait() || !readFirst() ? 0 : Math.max(1000, Math.min(7000, w * 160))); }
  const left = quiz.openAt - Date.now(); if (left > 0) setTimeout(() => { document.querySelectorAll("button.hold").forEach(b => { b.disabled = false; b.classList.remove("hold"); }); }, left + 20);
  return left > 0;
}
function quizHtml(){
  const it = quiz.items[quiz.i], done = quiz.picked >= 0, figs = !it.kind && it.opts.some(o => o.svg), ok = done && quiz.ok, hold = !done && quizHold(it);
  return `
    <div class="row"><span class="tag">${quiz.label || "Question"} ${quiz.items.length > 1 ? quiz.i + 1 + " / " + quiz.items.length : ""}</span>${it.subject ? `<span class="muted" style="font-size:.82rem">${it.icon || ""} ${esc(it.subject)}</span>` : ""}</div>
    ${fxContext(it)}
    <h3 class="exam-stem pre-line" style="color:#F8FAFC">${esc(it.q)}</h3>
    ${it.si ? `<div class="si-block pre-line">${esc(it.si)}</div>` : ""}
    ${it.svg ? `<div class="iq-fig">${it.svg}</div>` : ""}
    ${it.en && !quiz.noEnglish ? `<details style="margin:0 0 8px"><summary class="muted" style="cursor:pointer;font-size:.84rem;min-height:32px">Show in English</summary><p style="margin:4px 0">${esc(it.en)}</p></details>` : ""}
    ${it.hint && !done ? `<details class="fx-hint"><summary>💡 ${FX(quiz.siUi).hint}</summary><p>${esc(it.hint)}</p></details>` : ""}
    ${it.kind ? fxHtml(it, done) : `<div class="ans-grid ${figs ? "figs" : ""}">${it.opts.map((o, k) => `<button class="ans-btn ${o.svg ? "fig" : ""} ${done ? (o.ok ? "opt-ok" : k === quiz.picked ? "opt-no" : "opt-dim") : hold ? "hold" : ""}" ${done || hold ? "disabled" : ""} onclick="quizPick(${k})">${o.svg || esc(o.txt)}${o.sub ? `<small>${esc(o.sub)}</small>` : ""}</button>`).join("")}</div>`}
    ${done ? `<div class="${ok ? "fb-ok" : "fb-no"} pre-line" style="margin-top:12px">${ok ? (quiz.siUi ? "✅ නිවැරදියි!" : "✅ Correct!") : it.kind ? (it.kind === "pair" ? (quiz.siUi ? "සියල්ල ගැළපුවා. තව පුහුණු වෙමු." : "All matched. Read the pairs once more.") : FX(quiz.siUi).right + (it.kind === "ord" ? ":\n" : ": ") + esc(fxAnswer(it))) : (quiz.siUi ? "නිවැරදි පිළිතුර කොළ පාටින් පෙන්වයි." : "Not this time. The right answer is green.")}</div>
      ${it.why ? `<div class="note pre-line">💡 ${esc(it.why)}${it.why2 && it.why2 !== it.why ? `<br><span style="color:#FDE68A">${esc(it.why2)}</span>` : ""}</div>` : ""}
      ${quiz.askSure && ok ? btn(quiz.sure === quiz.i ? "✓ Noted. It comes back soon" : quiz.siUi ? "🤷 මම අනුමාන කළා" : "🤷 I only guessed", "quizGuessed()", "opt-btn", quiz.sure === quiz.i ? "disabled" : "") : ""}
      ${btn((quiz.i + 1 < quiz.items.length ? (quiz.siUi ? "ඊළඟ" : "Next") : quiz.nextText ? quiz.nextText(ok) : (quiz.siUi ? "අවසන්" : "Finish")) + " →", "quizNext()", "btn-launch full-w", "data-next")}` : ""}`;
}
window.quizPick = function(k){ if (quiz && quiz.picked < 0 && Date.now() >= (quiz.openAt || 0)) quizDone(!!quiz.items[quiz.i].opts[k].ok, k); };
window.quizGuessed = function(){ if (!quiz || quiz.picked < 0) return; quiz.sure = quiz.i; if (quiz.onGuess) quiz.onGuess(quiz.items[quiz.i]); renderApp(); };
// the answer is given: counts it, tells the lesson or mission, shows the explanation
function quizDone(ok, k){
  if (!quiz || quiz.picked >= 0) return;
  const it = quiz.items[quiz.i]; quiz.picked = k || 0; quiz.ok = ok;
  playSfx(ok ? "ok" : "no");
  if (ok) quiz.right++; else quiz.miss.push(it);
  if (activeUserIdx >= 0 && activeUserIdx < 4) { if (it.tuple) recordStudentAnswer(activeUserIdx, it.tuple, ok, Date.now() - quiz.t0); else if (it.topic) recordGenerated(activeUserIdx, it.topic, ok); }
  if (quiz.onPick) quiz.onPick(it, ok);
  renderApp(); quizInView(true);
}
// a new question or a result starts at the top of its card; after an answer the Next button is on the screen
function quizInView(picked){
  if (picked) { const n = document.querySelector("[data-next]"), r = n && n.getBoundingClientRect(); if (r && r.bottom > window.innerHeight) n.scrollIntoView({ block: "end" }); return; }
  const c = document.getElementById("unitQuiz"), r = c && c.getBoundingClientRect && c.getBoundingClientRect();
  if (r) { if (r.top < 0 || r.top > window.innerHeight * 0.6) c.scrollIntoView({ block: "start" }); } else if (window.scrollY > 0) window.scrollTo(0, 0);
}
window.quizNext = function(){
  if (!quiz) return;
  quiz.t0 = Date.now();
  if (quiz.i + 1 < quiz.items.length) { quiz.i++; quiz.picked = -1; renderApp(); quizInView(); return; }
  quiz.done = true; const q = quiz;
  if (q.onDone) q.onDone(q); else { quiz = null; renderApp(); }
  quizInView();
};

// --- D. STUDENT HOME: MISSION, FAMILY QUEST, FIVE DOORS -----------------------
const daysTo = iso => Math.round((new Date(iso + "T00:00:00") - new Date(todayStr() + "T00:00:00")) / DAY_MS);
function dateLine(st){
  const d = V91.dates || {}, out = [];
  if (st.grade === 5 && d.scholarship && daysTo(d.scholarship.date) >= 0) out.push(`Scholarship exam in ${plural(daysTo(d.scholarship.date), "day")} (1 August 2027)`);
  for (let n = 1; n <= 3; n++) { const from = termStart(n), end = termEnd(n); if (!from || !end || daysTo(end) < 0) continue;
    out.push(daysTo(from) > 0 ? (n === 1 ? "School starts" : "Term " + n + " starts") + ` in ${plural(daysTo(from), "day")}` : `Term ${n} ends in ${plural(daysTo(end), "day")}`); break; }
  return out.join(" • ");
}
const familySeals = () => state.students.reduce((a, s) => a + cnt(s.seals), 0);
window.renderV9StudentHome = function(root){
  const st = me(), exam = !!state.settings.examSeason, md = missionToday(st), goal = Math.max(1, Number(state.settings.questGoal || 20)), fam = familySeals(), pct = Math.min(100, Math.round((fam / goal) * 100));
  const own = cnt(st.seals), dl = dateLine(st), plan = termPlan(st), due = dueRev(st).length, note = st.mission && !OLD_MISSIONS.includes(st.mission) ? st.mission : "";
  const doors = [
    ["hub_subjects", "📘", "School Subjects", "Textbook lessons, prep and revision", "linear-gradient(140deg,#1D4ED8,#1E3A8A)"],
    ["hub_english", "📖", "English & Reading", "Stories, words, speaking, games", "linear-gradient(140deg,#047857,#064E3B)"],
    ["hub_mind", "🧠", "Smart Mind & GK", "Legends, riddles, sports, news", "linear-gradient(140deg,#B45309,#78350F)"],
    ["hub_islam", "🕌", "Islamic & Character", "Wudu, salah, duas, good deeds", "linear-gradient(140deg,#6D28D9,#4C1D95)"],
    ["hub_arena", "⚔️", "Arena & Exams", st.grade === 5 ? "ශිෂ්‍යත්ව පුහුණුව, quizzes, mistakes" : "Quizzes, timed papers, mistakes", "linear-gradient(140deg,#BE123C,#881337)"]
  ];
  root.innerHTML = `<div class="fs-stage orient-bg">
    <div class="stage-bar"><button class="btn-back" onclick="goHomeInstant()">🔄 Switch</button><h2 class="stage-title">Salam, ${esc(st.name)}! <span class="grade-pill" style="background:${esc(st.color)}">Grade ${st.grade}</span></h2>
      <div class="stage-right"><span id="syncPill" class="sync-pill"></span><button class="btn-back" onclick="openDoor('v9_award_cabinet')">🏆 ${own}</button></div></div>
    <div class="setup-body">
      <div class="setup-card" style="border-left:5px solid ${exam ? "#EF4444" : "#10B981"}">
        <div class="row"><div><span class="tag ${exam ? "r" : "g"}">${exam ? "Exam season" : "Today’s 5-card mission"}</span>
          <h3 style="margin:8px 0 2px;color:#F8FAFC;font-size:1.12rem">${md.done ? "Done for today. Well done!" : md.i > 0 ? "Card " + (md.i + 1) + " is waiting" : "Five short cards, about ten minutes"}</h3></div>
          ${btn(md.done ? "Do five more" : md.i > 0 ? "▶ Continue" : "▶ Start", "openMission()", "btn-launch", 'style="margin:0"')}</div>
        <div class="steps">${[0, 1, 2, 3, 4].map(i => `<i class="${md.done || i < md.i ? "on" : i === md.i ? "now" : ""}"></i>`).join("")}</div>
        ${note ? `<div class="note">📝 From your parents: ${esc(note)}</div>` : ""}
        ${dl ? `<div class="muted" style="font-size:.84rem">🗓️ ${esc(dl)}</div>` : ""}
      </div>
      ${due ? `<button class="hub-item hot" style="margin-bottom:14px" onclick="openDoor('remember')"><span class="ic">🔔</span><span><b>Do you still know it?</b><small>${plural(due, "lesson")} from before ${due === 1 ? "wants" : "want"} two questions</small></span></button>` : ""}
      ${plan ? planCard(st, plan) : ""}
      <div class="setup-card" style="padding:12px 16px">
        <div class="row" style="font-size:.9rem;margin-bottom:6px"><strong>🤝 Family quest</strong><span>${fam} / ${goal} seals</span></div><div class="bar"><i style="width:${pct}%"></i></div>
        <div class="row" style="margin-top:10px"><span style="flex:1;min-width:0;font-size:.92rem"><strong>Challenge of the day</strong><br><small class="muted">${state.students.map(s => (famHas(s, todayStr()) ? "✅ " : "▫️ ") + esc(s.name)).join("  ")}</small></span>${btn(famHas(st, todayStr()) ? "See" : "Take part", "openDoor('family_day')", "opt-btn" + (famHas(st, todayStr()) ? "" : " active"))}</div>
        ${state.settings.questReward ? `<div class="muted" style="font-size:.84rem;margin-top:6px">${fam >= goal ? "🎉 Reached! " : "When we get there: "}${esc(state.settings.questReward)}</div>` : ""}
        ${st.reward ? `<div class="muted" style="font-size:.84rem;margin-top:4px">${own >= st.rewardGoal ? "🎉 You earned: " : "Your own reward at " + st.rewardGoal + " seals: "}${esc(st.reward)}</div>` : ""}
      </div>
      <div class="five-doors">${doors.map(d => `<button class="home-door" style="background:${d[4]}" onclick="openDoor('${d[0]}')"><span class="ic">${d[1]}</span><b>${d[2]}</b><small>${d[3]}</small></button>`).join("")}</div>
    </div></div>`;
};
// The four texts that older versions filled in by themselves. They are not shown as a note from the parents.
const OLD_MISSIONS = ["Complete 15 Grade 7 Questions today!", "Read 1 Grade 7 Story & save 3 words!", "Practice Grade 5 Scholarship Paper!", "Master 5 words in Bilingual Games!", "Complete 1 Term 1 unit + 5 lexicon cards!"];

// --- E. THE FIVE DOORS --------------------------------------------------------
const item = (door, ic, t, s, hot) => `<button class="hub-item ${hot ? "hot" : ""}" onclick="openDoor('${door}')"><span class="ic">${ic}</span><span><b>${t}</b><small>${s}</small></span></button>`;
const list = a => `<div class="hub-list">${a.join("")}</div>`;
let hubTerm = 0; // the term a child looks at; 0 = the current one
window.setHubTerm = function(t){ hubTerm = t === termNow() ? 0 : t; renderApp(); };
DOORS.hub_subjects = root => {
  const st = me(), T = hubTerm && (hubTerm <= termNow() || state.settings.showLater) ? hubTerm : termNow(); if (!ready(root, "📘 School Subjects", false, packList(st.grade, T).map(p => p.pack_id))) return;
  const ps = packList(st.grade, T).map(p => v9Packs[p.pack_id]).filter(p => p && p.track !== "scholarship"), terms = [1, 2, 3].filter(t => (t <= termNow() || state.settings.showLater) && packList(st.grade, t).some(p => p.track !== "scholarship")), green = ps.reduce((a, p) => a + p.units.filter(u => isGreen(st, u.unit_id)).length, 0), all = ps.reduce((a, p) => a + p.units.length, 0), flags = ps.reduce((a, p) => a + p.units.filter(u => isFlagged(st, u.unit_id)).length, 0);
  root.innerHTML = page("📘 School Subjects", all ? `<span class="pill-info">${green}/${all} lessons</span>` : "", `
    ${list([item("lesson_prep", "🌙", "Get ready for tomorrow", "Three minutes per subject: main idea and new words"), item("lesson_revise", "🔁", "Term revision", "Mixed questions from the lessons you have read" + (flags ? ", " + flags + " saved to read again" : "")), item("library", "📚", "My school books", "Every book and chapter, and what you have read"), item("syllabus_hub", "📅", "Syllabus and Drive books", "Weekly check-in")])}
    ${packList(st.grade).some(p => v9Fail[p.pack_id]) ? `<div class="note warn" style="margin-top:12px">Not opened yet: ${packList(st.grade).filter(p => v9Fail[p.pack_id]).map(p => esc(p.subject)).join(", ")}. Connect to Wi-Fi. ${btn("Try again", "retryPacks()")}</div>` : ""}
    <div class="row" style="margin:16px 0 8px"><h3 class="hub-h" style="margin:0">Term ${T} lessons</h3>${terms.length > 1 ? `<div class="opt-row">${terms.map(t => btn("Term " + t + (t === termNow() ? " • now" : ""), `setHubTerm(${t})`, "opt-btn " + (t === T ? "active" : ""))).join("")}</div>` : ""}</div>
    ${ps.length ? list(ps.map(p => { const d = p.units.filter(u => isGreen(st, u.unit_id)).length, s = p.units.filter(u => isSeal(st, u.unit_id)).length; return `<button class="hub-item" onclick="openSubject('${p.pack_id}')"><span class="ic">${p.icon}</span><span style="flex:1"><b>${esc(p.subject)}</b><small>${d}/${p.units.length} lessons${s ? " • 🏅 " + s : ""}</small><span class="bar" style="display:block;margin-top:6px;height:7px"><i style="width:${Math.round((d / p.units.length) * 100)}%"></i></span></span></button>`; })) : `<div class="setup-card"><p class="lead">${packList(st.grade).length ? "Connect to Wi-Fi once to bring the lessons to this tablet." : "There are no Grade " + st.grade + " lessons yet. They can be made when the new school books are in the Drive."}</p></div>`}`);
};
DOORS.hub_english = root => {
  const st = me();
  root.innerHTML = page("📖 English & Reading", "", `
    ${list([item("v9_lexicon", "🔤", "My words", "School words and everyday words, step by step", true), item("stories", "📖", "Stories", "Tap any word for its meaning"), item("v9_shadowing", "🗣️", "Listen and repeat", "Two minutes of speaking"), item("read_lounge", "🛋️", "Reading lounge", "Free picture books, classics and audiobooks"), item("vocab_bank", "⭐", "Word vault", plural((st.savedWords || []).length, "word") + " saved from your reading"), item("daily_warmup", "☀️", "Three words a day", "Word card and calendar")])}
    <h3 class="hub-h">Games</h3>
    ${list([item("game_flashcards", "🃏", "Flashcards", "Flip and listen"), item("game_spelling", "🐝", "Spelling bee", "Listen and spell"), item("game_sentences", "🧩", "Sentence builder", "Put the words in order"), item("game_synant", "🔄", "Same or opposite", "Synonyms and antonyms"), item("game_grammar", "✍️", "Fix the grammar", "Find the correct sentence")])}`);
};
DOORS.hub_mind = root => {
  const st = me();
  root.innerHTML = page("🧠 Smart Mind & GK", "", list([item("mind_powers", "⚡", "Study superpowers", "Six ways to remember more", true), item("mind_legends", "🌟", "Legends and wonders", plural(cnt(Object.fromEntries(Object.entries(st.mindDone || {}).filter(e => e[0].startsWith("lg_")))), "story", "stories") + " of " + (V91.legends || []).length + " finished"), item("mind_riddles", "🧩", "Logic riddles", "Think first, then ask for a hint"), item("sports_hub", "🏏", "Sports", "Rugby, football and cricket rules"), item("maths_gym", "♾️", "Endless maths", "New sums without end, with the working shown"), item("game_maths", "🔢", "Mental maths", "Quick sums"), item("mind_pulse", "🌍", "World news for children", (w => w && w.news.length ? "This week: " + plural(w.news.length, "story", "stories") : "Open with a grown-up")(weekNow()))]));
};
DOORS.hub_islam = root => {
  const st = me(), duas = ((window.AIIA_CONTENT.shafii || {}).duas || []).length;
  root.innerHTML = page("🕌 Islamic & Character", "", list([item("shafii_hub", "💧", "Wudu, salah, duas and tasbih", plural(cnt(Object.fromEntries(Object.entries(st.duaDone || {}).filter(e => e[1]))), "dua or surah", "duas and surahs") + " learned", true), item("deeds_jar", "🏺", "Good deeds jar", plural((st.goodDeeds || []).length, "star") + " inside"), `<button class="hub-item" onclick="startQuickTopicPractice('Islamic & Values','🕌 Islamic quiz')"><span class="ic">🎯</span><span><b>Islamic quiz</b><small>Short questions with explanations</small></span></button>`].concat(st.grade === 5 && v9Packs[packFor("g5_islam")] ? [`<button class="hub-item" onclick="openSubject('${packFor("g5_islam")}')"><span class="ic">🕌</span><span><b>Islam lessons (Grade 5 book)</b><small>From the school textbook</small></span></button>`] : [])));
  if (st.grade === 5 && !v9Packs[packFor("g5_islam")] && !v9Fail[packFor("g5_islam")]) { const seq = ++v9RenderSeq; ensureGrade(5).then(() => { if (seq === v9RenderSeq && currentDoor === "hub_islam" && curScreen() === "door_stage") renderApp(); }).catch(() => {}); }
};
DOORS.hub_arena = root => {
  const st = me(), g5 = st.grade === 5, best = (st.examLog || []).filter(x => x.k === "p1").reduce((a, x) => Math.max(a, x.s), 0);
  root.innerHTML = page("⚔️ Arena & Exams", "", `
    ${g5 ? `<h3 class="hub-h">ශිෂ්‍යත්ව විභාගය (සිංහල)</h3>${list([item("v91_paper1", "🏅", "I පත්‍රය: පුහුණු විභාගය", "ප්‍රශ්න 40 • මිනිත්තු 60" + (best ? " • හොඳ ම ලකුණ " + best : ""), true), item("v9_spatial_iq", "🧩", "තර්ක සහ රූප පුහුණුව", "Pictures, numbers and logic, no end"), `<button class="hub-item" onclick="openSubject('${packFor("g5_schol_p1")}')"><span class="ic">🧠</span><span><b>I පත්‍රය: පාඩම්</b><small>Number patterns, codes, directions</small></span></button>`, `<button class="hub-item" onclick="openSubject('${packFor("g5_schol_p2")}')"><span class="ic">✍️</span><span><b>II පත්‍රය: පාඩම්</b><small>Short answers and maths with working</small></span></button>`])}<h3 class="hub-h">Everything else</h3>` : ""}
    ${list([item("quiz_arena", "⚔️", "Quiz arena", "Alone, with your classmate, or all four"), item("focus_games", "🎯", "Focus games", "Tap 1 to 25 and fifteen more, for one to eight players", true), item("exam_sim", "⏱️", "Timed papers", "Choose a paper and beat the clock"), item("v91_packtest", "📘", `Term ${termNow()} textbook test`, "20 questions from the lessons you have read"), item("maths_gym", "♾️", "Endless maths", "New sums without end, with the working shown"), item("v91_workshop", "🧩", "Question workshop", "Type, match, put in order, read a table"), item("weak_clinic", "🩺", "Mistake clinic", st.mistakes.length ? plural(st.mistakes.length, "question") + " to repair" : "Nothing to repair now"), item("mistake_sheet", "🖨️", "Print my mistakes", "A sheet for the notebook"), item("written_papers", "📄", "Written papers", "A new paper for every subject and term, with answers"), item("trophies", "🎖️", "Badges", plural(st.badges.length, "badge"))])}`);
};

// --- F. LESSONS: SUBJECT -> UNIT -> PAGES ---------------------------------------
let lessonPack = "", lessonUnit = "", lessonNb = false;
window.openSubject = function(packId){ lessonPack = packId; window.openDoor("lesson_subject"); };
window.openUnit = function(packId, uid){ lessonPack = packId; lessonUnit = uid; lessonNb = false; if (!quiz || quiz.unit !== uid) quiz = null; if (!readClock || !readClock.key.startsWith(uid + ":")) readClock = null; if (curScreen() === "door_stage" && currentDoor === "lesson_unit") { renderApp(); window.scrollTo(0, 0); } else window.openDoor("lesson_unit"); };
const syllabusOf = packId => { const g = (v9Packs[packId] || {}).grade; const s = (((window.AIIA_CONTENT.syllabus || {})[String(g)] || {}).subjects || []).find(x => (x.units || []).some(u => u.pack === packId)); return s || null; };
const markTag = (st, uid) => isSeal(st, uid) ? `<span class="tag g">🏅 Sealed</span>` : isGreen(st, uid) ? `<span class="tag g">✓ Done</span>` : isFlagged(st, uid) ? `<span class="tag a">🔖 Read again</span>` : partsRead(st, uid) ? `<span class="tag">📖 ${bitCount(partsRead(st, uid))} read</span>` : `<span class="tag">New</span>`;
DOORS.lesson_subject = root => {
  const st = me(); if (!ready(root, "Lessons", false, [lessonPack])) return;
  const p = v9Packs[lessonPack]; if (!p || Number(p.grade) !== Number(st.grade)) { root.innerHTML = page("Lessons", "", `<div class="setup-card"><p class="lead">This subject is not on this tablet yet. Connect to Wi-Fi and try again.</p></div>`); return; }
  const sy = syllabusOf(p.pack_id), cur = nowUnit(st, p);
  root.innerHTML = page(`${p.icon} ${esc(siOn(st) && p.exam_medium === "si" ? p.subject_si : p.subject)}`, `<span class="pill-info">Term ${packTerm(p)}</span>`, `
    <div class="setup-card"><div class="row"><div><strong>${esc(p.book)}</strong><div class="muted" style="font-size:.82rem;margin-top:3px">${esc(p.term_source)}</div></div>${sy && /^https/.test(sy.tbUrl || "") ? `<a class="opt-btn" style="text-decoration:none" target="_blank" rel="noopener" href="${esc(sy.tbUrl)}">Open the book ↗</a>` : ""}</div></div>
    <div class="hub-list">${p.units.map(u => `<button class="hub-item ${cur && cur.unit_id === u.unit_id ? "hot" : ""}" onclick="openUnit('${p.pack_id}','${u.unit_id}')"><span class="ic" style="font-size:1.1rem;font-weight:900">${u.unit_num}</span><span style="flex:1"><b>${esc(u.title)}</b>${siOn(st) ? `<small>${esc(u.title_si)}</small>` : ""}<small>${u.pages ? (/^[0-9]/.test(u.pages) ? "p. " : "") + esc(u.pages) : ""}</small></span>${markTag(st, u.unit_id)}</button>`).join("")}</div>`);
};
function bestSection(u, it){ // the part of the lesson that a missed question belongs to
  if (it.part >= 0 && u.key_points[it.part]) return u.key_points[it.part];
  const words = new Set((it.q + " " + it.why + " " + (it.en || "")).toLowerCase().match(/[a-z]{4,}|[\u0D80-\u0DFF]{3,}/g) || []);
  let best = u.key_points[0], score = -1;
  u.key_points.forEach(k => { const n = (k.title + " " + k.points.join(" ")).toLowerCase().match(/[a-z]{4,}|[\u0D80-\u0DFF]{3,}/g) || []; const c = n.filter(w => words.has(w)).length / Math.sqrt(n.length + 1); if (c > score) { score = c; best = k; } });
  return best;
}
const atLesson = () => curScreen() === "door_stage" && currentDoor === "lesson_unit";
function toView(id){ const el = document.getElementById(id); if (el && el.scrollIntoView) el.scrollIntoView({ block: "start" }); }
// "Test me": two questions from different parts, both right = seal. A miss shows what to read again and offers a new try.
window.startUnitTest = function(uid){
  const f = findUnit(uid); if (!f) return;
  const st = me(); if (!isRead(st, f.unit)) { showToast("Read every part first. Then the test opens.", "#B45309"); if (!atLesson() || lessonUnit !== uid) window.openUnit(f.pack.pack_id, uid); else { quiz = null; renderApp(); toView("readNow"); } return; }
  lessonPack = f.pack.pack_id; lessonUnit = uid; const siP = siText(st, f.pack);
  quiz = { key: "unit", unit: uid, label: siP ? "ප්‍රශ්නය" : "Test me", siUi: siP, items: nextQs(st, f.unit, 2).map(i => packItem(f.pack, f.unit, i)), i: 0, picked: -1, right: 0, miss: [], done: false, t0: Date.now(), onDone: unitTestDone };
  if (atLesson()) { renderApp(); toView("unitQuiz"); } else window.openDoor("lesson_unit");
};
function unitTestDone(q){
  const st = me(), f = findUnit(q.unit);
  if (q.right === q.items.length) { q.pass = true; q.fresh = sealUnit(st, q.unit); if (q.fresh) { playSfx("win"); launchConfetti(false); } }
  else { q.pass = false; q.look = q.miss.map(m => ({ k: bestSection(f.unit, m), why: m.why })).filter((x, i, a) => a.findIndex(y => y.k === x.k) === i); q.again = Date.now() + (noWait() || !readFirst() ? 0 : q.look.reduce((a, x) => a + readNeed(f.unit, f.unit.key_points.indexOf(x.k)), 0) * 500); if (isGreen(st, q.unit) && !isSeal(st, q.unit)) unGreen(st, q.unit, true); }
  renderApp();
}
// two word questions that are new every time: the other answers come from the whole subject
function wordItems(st, pack, u, n){
  const key = s => s.toLowerCase().trim(), pool = pack.units.flatMap(x => x.vocab), si = siOn(st) || pack.exam_medium === "si";
  return mixed(u.vocab.slice()).slice(0, n).map((v, k) => {
    const seen = new Set([key(v.word), key(v.en), key(v.si)]), others = mixed(pool.slice()).filter(x => { const a = [key(x.word), key(x.en), key(x.si)]; if (a.some(t => seen.has(t))) return false; a.forEach(t => seen.add(t)); return true; }).slice(0, 3); if (others.length < 3) return null;
    const asWord = k % 2 === 0, opt = (x, ok) => asWord ? { txt: x.word, ok } : { txt: x.en, sub: si ? x.si : "", ok };
    return { q: asWord ? `Which word means “${v.en}”?` : `What does “${v.word}” mean?`, si: asWord && si ? v.si : "", opts: optMix([opt(v, true)].concat(others.map(x => opt(x, false)))), why: v.word + ": " + v.en, why2: si ? v.si : "", topic: "Words", subject: pack.subject, icon: pack.icon }; }).filter(Boolean);
}
// practice: up to eight questions, the ones that were not asked for the longest time, and two about the words
window.practiseUnit = function(uid){
  const f = findUnit(uid); if (!f || !isRead(me(), f.unit)) return; const siP = siText(me(), f.pack);
  quiz = { key: "unit", unit: uid, all: true, label: siP ? "ප්‍රශ්නය" : "Practice", siUi: siP, items: mixed(nextQs(me(), f.unit, 6).map(i => packItem(f.pack, f.unit, i)).concat(wordItems(me(), f.pack, f.unit, 2))), i: 0, picked: -1, right: 0, miss: [], done: false, t0: Date.now(), onDone: () => { renderApp(); } };
  renderApp(); toView("unitQuiz");
};
let nbTimer = 0;
window.notebookMode = function(on){ lessonNb = on; nbTimer = on ? Date.now() + 5 * 60000 : 0; renderApp(); };
window.teachBack = function(){
  let left = 30; const el = document.getElementById("teachClock"); if (!el) return;
  el.textContent = "30"; clearInterval(window.teachIv);
  window.teachIv = setInterval(() => { left--; const e = document.getElementById("teachClock"); if (!e || left < 0) { clearInterval(window.teachIv); if (e) { e.textContent = "✓"; playSfx("ok"); } return; } e.textContent = left; }, 1000);
  activeIntervals.push(window.teachIv);
};

// --- F2. READ FIRST, THEN ANSWER -------------------------------------------------
// The parts of a lesson open one after the other. The button appears when the part can have been read,
// then the text closes and one question about it follows. A miss leads back to the text and to another question.
let readClock = null, readMiss = null; // { key: "unit:part", from, need } and the explanation of the missed question
const inSinhala = x => /[\u0D80-\u0DFF]/.test(x);
function readNeed(u, k){ const s = u.key_points[k]; if (!s) return 0; const main = [s.title].concat(s.points, ...(s.eg || [])).join(" "); return Math.max(8, Math.min(70, Math.round(main.split(/\s+/).length / (inSinhala(main) ? 1.8 : 2.4)))); }
function readLeft(u, k){ const key = u.unit_id + ":" + k; if (!readClock || readClock.key !== key) readClock = { key, from: Date.now(), need: readNeed(u, k) }; return noWait() ? 0 : Math.max(0, Math.ceil(readClock.need - (Date.now() - readClock.from) / 1000)); }
const pagesOf = (s, siT) => siT ? s.pages.replace(/^(?=[0-9])/, "පිටු ").replace(/^Worksheets? /, "වැඩ පත්‍රිකා ").replace(/^Theme /, "තේමාව ") : (/^[0-9]/.test(s.pages) ? "p. " : "") + s.pages;
const egHtml = e => `<div class="eg"><strong>✏️ ${esc(e[0])}</strong>${e.slice(1).map(x => `<div>${esc(x)}</div>`).join("")}</div>`;
// the text of one part, in the languages of the child
function partHtml(st, pack, u, k){
  const s = u.key_points[k], two = pack.exam_medium !== "si" && s.points_si && siOn(st), siTop = two && st.langMode === "si";
  const li = s.points.map((x, i) => { const a = makeTappableText(x), b = two ? esc(s.points_si[i] || "") : ""; return `<li>${siTop ? `${b}<div class="muted">${a}</div>` : a + (b ? `<div class="si-line">${b}</div>` : "")}</li>`; }).join("");
  return `<ul>${li}</ul>${(two && siTop && s.eg_si ? s.eg_si : s.eg || []).map(egHtml).join("")}${two && !siTop && s.eg_si ? `<details class="eg-si"><summary>සිංහලෙන්</summary>${s.eg_si.map(egHtml).join("")}</details>` : ""}${u.diagrams[k + 1] ? `<div style="padding:0 12px 10px">${diaHtml(u.diagrams[k + 1])}</div>` : ""}${s.ex ? `<p class="muted" style="margin:8px 14px 12px">📓 Practise in the book: ${esc(s.ex)}</p>` : ""}`;
}
const partTitle = (st, pack, s) => esc(s.title_si && pack.exam_medium !== "si" && siOn(st) && st.langMode === "si" ? s.title_si : s.title) + (s.title_si && pack.exam_medium !== "si" && siOn(st) && st.langMode !== "si" ? ` <small class="si-line" style="display:inline">${esc(s.title_si)}</small>` : "");
const diaHtml = d => d.svg ? `<div class="dia">${d.svg}</div>` : `<div class="dia"><img src="${esc(d.src)}" alt="${esc(d.caption || "Textbook picture")}" loading="lazy" onerror="this.parentNode.style.display='none'"><div class="cap">${esc(d.caption || "")}</div></div>`;
window.readAloud = function(uid, k){ const f = findUnit(uid); if (!f) return; const s = f.unit.key_points[k]; speakText([s.title].concat(s.points).join(". ").replace(/\.\./g, "."), 0.88, 1); };
// one part is read: remember it, open the next one
function markPart(st, uid, k){ st.read = st.read || {}; if (Number(st.read[uid] || 0) & (1 << k)) return; st.read[uid] = Number(st.read[uid] || 0) | (1 << k); logDay(st, { p: 1 }); touch(st); enqueueSync("read", { uid, k }); }
window.askPart = function(uid, k){
  const f = findUnit(uid), st = me(); if (!f || readLeft(f.unit, k) > 0) return;
  const has = q => q.s === k, siP = siText(st, f.pack); if (!f.unit.questions.some(has)) { markPart(st, uid, k); readMiss = null; playSfx("ok"); renderApp(); toView(isRead(st, f.unit) ? "readDone" : "readNow"); return; }
  quiz = { key: "part", unit: uid, part: k, label: siP ? "ප්‍රශ්නය" : "Question about this part", siUi: siP, items: nextQs(st, f.unit, 1, has).map(i => packItem(f.pack, f.unit, i)), i: 0, picked: -1, right: 0, miss: [], done: false, t0: Date.now(), onDone: partDone, nextText: ok => !ok ? (siP ? "නැවත කියවමු" : "Read this part again") : bitCount(partsRead(st, uid)) + 1 < f.unit.key_points.length ? (siP ? "ඊළඟ කොටස" : "Next part") : siP ? "පරීක්ෂණයට" : "On to the test" };
  renderApp(); toView("unitQuiz");
};
window.backToPart = function(){ quiz = null; readClock = null; renderApp(); toView("readNow"); };
function partDone(q){
  const st = me(), f = findUnit(q.unit), ok = q.right > 0; quiz = null;
  if (ok) { markPart(st, q.unit, q.part); readMiss = null; if (isRead(st, f.unit)) { playSfx("win"); showToast("Every part is read. Now show what you know.", "#059669"); } }
  else { readMiss = { key: q.unit + ":" + q.part, why: (q.miss[0] || {}).why || "" }; readClock = { key: q.unit + ":" + q.part, from: Date.now(), need: Math.ceil(readNeed(f.unit, q.part) / 2) }; }
  renderApp(); toView(ok && isRead(st, f.unit) ? "readDone" : "readNow");
}
function readerHtml(st, pack, u){
  const uid = u.unit_id, siPack = pack.exam_medium === "si", siT = siText(st, pack), n = u.key_points.length, cur = u.key_points.findIndex((_, k) => !(partsRead(st, uid) & (1 << k))), s = u.key_points[cur], ask = quizOn("part") && quiz.unit === uid && quiz.part === cur, miss = readMiss && readMiss.key === uid + ":" + cur ? readMiss : null, left = ask ? 0 : readLeft(u, cur), k = u.key_points;
  const go = siT ? "මම කියෙව්වා. ප්‍රශ්නය අහන්න →" : "I have read it. Ask me →", wait = x => (siT ? "📖 හොඳින් කියවන්න … " : "📖 Read carefully … ") + x + " s";
  if (left > 0) activeIntervals.push(setInterval(() => { const b = document.getElementById("readBtn"), x = readLeft(u, cur); if (!b) return; if (x > 0) b.textContent = wait(x); else if (b.disabled) { b.disabled = false; b.textContent = go; b.classList.add("ready"); } }, 500));
  return `<div class="note" style="margin-bottom:12px">${siT ? "කොටසින් කොටස කියවන්න. සෑම කොටසකට ම පසු එක් ප්‍රශ්නයක් ඇත. සියල්ල කියවූ පසු පරීක්ෂණය විවෘත වේ." : "Read part by part. One question follows after each part. The test opens when you have read all of them."}</div>
    ${k.slice(0, cur).map((x, i) => `<details class="kp"><summary><div>✅ ${partTitle(st, pack, x)}</div><span>${esc(pagesOf(x, siT))}</span></summary>${partHtml(st, pack, u, i)}</details>`).join("")}
    ${ask ? `<div class="setup-card" id="unitQuiz" style="border-color:#38BDF8">${quizHtml()}${quiz.picked < 0 ? `<div class="opt-row" style="margin-top:12px">${btn(siT ? "↩ නැවත කියවන්නම්" : "↩ Let me read it again", "backToPart()")}</div>` : ""}</div>`
      : `<div class="setup-card read-now" id="readNow"><div class="row"><span class="tag">📖 ${siT ? "කොටස" : "Part"} ${cur + 1} / ${n}</span><span class="muted" style="font-size:.84rem">${esc(pagesOf(s, siT))}</span></div>
      <h3 style="margin:10px 0 4px;color:#F8FAFC">${partTitle(st, pack, s)}</h3>${miss ? `<div class="note warn"><strong>${siT ? "මෙය නැවත කියවමු." : "Read this part once more."}</strong> ${miss.why ? (siT ? "සොයන්න: " : "Look for this: ") + esc(miss.why) : ""}</div>` : ""}
      <div class="kp-body">${partHtml(st, pack, u, cur)}</div>
      ${siPack ? "" : `<div class="opt-row">${btn("🔊 Read it to me", `readAloud('${uid}',${cur})`)}</div>`}
      <button class="btn-launch full-w ${left > 0 ? "" : "ready"}" id="readBtn" ${left > 0 ? "disabled" : ""} data-enter onclick="askPart('${uid}',${cur})">${left > 0 ? wait(left) : go}</button></div>`}
    ${k.slice(cur + 1).map(x => `<div class="kp-lock"><div>🔒 ${partTitle(st, pack, x)}</div><span>${esc(pagesOf(x, siT))}</span></div>`).join("")}`;
}
DOORS.lesson_unit = root => {
  const st = me(); if (!ready(root, "Lesson", false, [lessonPack])) return;
  const f = findUnit(lessonUnit); if (!f || Number(f.pack.grade) !== Number(st.grade)) { root.innerHTML = page("Lesson", "", `<div class="setup-card"><p class="lead">This lesson is not on this tablet yet.</p></div>`); return; }
  const { pack, unit: u, idx } = f, siPack = pack.exam_medium === "si", siT = siText(st, pack), si = siOn(st) || siPack, siFirst = siPack || st.langMode === "si", uid = u.unit_id, next = pack.units[idx + 1], open = isRead(st, u), n = u.key_points.length;
  const en = `<p class="lead">${makeTappableText(u.en_summary)}</p><p class="muted" style="font-size:.84rem;margin:-4px 0 10px">Tap any word to hear it and see its meaning.</p>`, sin = si && u.si_summary ? `<div class="si-block">${esc(u.si_summary)}</div>` : "";
  const test = quizOn("unit") && quiz.unit === uid ? quiz : null;
  root.innerHTML = page(`${pack.icon} ${esc(pack.subject)}`, `<button class="btn-back" onclick="openSubject('${pack.pack_id}')">All lessons</button>`, `
    <div class="setup-card">
      <div class="row"><div><span class="muted" style="font-size:.82rem">${siT ? "පාඩම" : "Lesson"} ${u.unit_num}${u.pages ? " • " + (siT ? esc(pagesOf(u, true)) : (/^[0-9]/.test(u.pages) ? "textbook p. " : "") + esc(u.pages)) : ""}</span><h2 style="margin:4px 0 0;font-size:1.35rem">${esc(siFirst ? u.title_si : u.title)}</h2>${si ? `<div class="muted">${esc(siFirst ? u.title : u.title_si)}</div>` : ""}</div>${markTag(st, uid)}</div>
      ${open ? "" : `<div class="steps" aria-label="Parts read">${u.key_points.map((_, k) => `<i class="${partsRead(st, uid) & (1 << k) ? "on" : k === bitCount(partsRead(st, uid)) ? "now" : ""}"></i>`).join("")}</div>`}
      <div class="opt-row" style="margin-top:12px">
        ${!open ? "" : isGreen(st, uid) && !isSeal(st, uid) ? btn("↩ Not finished", `markUnit('${uid}','undo')`) : isSeal(st, uid) ? "" : btn("✓ I know this", `markUnit('${uid}','know')`)}
        ${btn(isFlagged(st, uid) ? "🔖 Saved to read again" : "🔖 Read again later", `markUnit('${uid}','flag')`, "opt-btn " + (isFlagged(st, uid) ? "active" : ""))}
        ${open ? btn(isSeal(st, uid) ? "⚡ Test me again" : "⚡ Test me (2 questions)", `startUnitTest('${uid}')`, "opt-btn active") : ""}</div>
    </div>
    ${open ? `<div id="unitQuiz">${test ? `<div class="setup-card" style="border-color:#38BDF8">${test.done ? unitResult(test, u) : quizHtml()}</div>` : ""}</div>` : ""}
    ${open && !isGreen(st, uid) && !test ? `<div class="setup-card" id="readDone" style="border-color:#34D399;text-align:center"><h3 style="margin:0 0 4px;color:#34D399">${siT ? "සියලු කොටස් කියෙව්වා!" : "You have read the whole lesson"}</h3><p class="lead">${siT ? "ප්‍රශ්න දෙකක් නිවැරදි නම් මුද්‍රාව ලැබේ." : "Two right answers earn the seal."}</p>${btn(siT ? "⚡ පරීක්ෂා කරන්න" : "⚡ Test me now", `startUnitTest('${uid}')`, "btn-launch", "data-enter")}</div>` : ""}
    <div class="setup-card">${siFirst ? sin + (siPack ? `<details><summary class="muted" style="cursor:pointer;min-height:36px">Show in English</summary>${en}</details>` : en) : en + sin}${u.diagrams.slice(0, 1).map(diaHtml).join("")}</div>
    ${open ? u.key_points.map((k, i) => `<details class="kp" ${i === 0 ? "open" : ""}><summary><div>${partTitle(st, pack, k)}</div><span>${esc(pagesOf(k, siT))}</span></summary>${partHtml(st, pack, u, i)}</details>`).join("") : readerHtml(st, pack, u)}
    ${u.diagrams.slice(n + 1).map(diaHtml).join("")}
    <div class="setup-card"><h3>Key words</h3><div class="voc">${u.vocab.map(v => { const w = lexOf(v.word, pack.pack_id); return `<div><div class="row"><strong>${esc(v.word)}</strong>${speakBtn(w ? w.audio : "", v.word)}</div>${si ? `<div style="color:#FDE68A">${esc(v.si)}</div>` : ""}<div class="muted">${esc(v.en)}</div></div>`; }).join("")}</div></div>
    <div class="two-up">
      <div class="setup-card" style="margin:0"><h3>🎤 Teach it back</h3><p class="lead">${esc(siFirst ? u.feynman_teach_back.prompt_si : u.feynman_teach_back.prompt_en)}</p>${si && !siFirst ? `<p class="muted" style="font-size:.9rem">${esc(u.feynman_teach_back.prompt_si)}</p>` : ""}<div class="opt-row">${btn("Start 30 seconds", "teachBack()")}<strong id="teachClock" style="font-size:1.3rem"></strong></div></div>
      <div class="setup-card" style="margin:0"><h3>✍️ Paper and pen</h3><p class="lead">${esc(u.notebook_companion.prompt)}</p>
        ${lessonNb ? `<div class="note"><strong>Write in your notebook now.</strong> <span id="nbClock"></span></div><details><summary style="cursor:pointer;min-height:40px;font-weight:700">I have written it. Show the model answer</summary><p class="pre-line" style="line-height:1.6">${esc(u.notebook_companion.model_answer)}</p><p class="muted">Tick what is right. Correct one thing with another colour.</p></details>` : btn("Start 5 minutes", "notebookMode(true)")}</div>
    </div>
    <div class="opt-row" style="margin-top:14px">${open ? btn(`${siFirst ? "පුහුණුව" : "Practise"} (${Math.min(6, u.questions.length) + 2} ${siFirst ? "ප්‍රශ්න" : "questions"})`, `practiseUnit('${uid}')`) + ((u.formats || []).length ? btn("🧩 " + (siFirst ? "වෙනත් ප්‍රශ්න වර්ග" : "Type, match and order"), `startFormats('${uid}')`) : "") + ((u.gen || []).length ? btn("♾️ " + (siFirst ? "නිමක් නැති ගණිතය" : "Endless practice"), `openGym('${uid}')`) : "") : ""}${next ? btn("Next lesson: " + esc(siFirst ? next.title_si : next.title) + " →", `openUnit('${pack.pack_id}','${next.unit_id}')`, "opt-btn " + (open ? "active" : ""), "data-next") : ""}</div>`);
  if (lessonNb && nbTimer) { const tick = () => { const el = document.getElementById("nbClock"); if (el) el.textContent = formatMMSS(Math.max(0, Math.round((nbTimer - Date.now()) / 1000))); }; tick(); activeIntervals.push(setInterval(tick, 1000)); }
  if (!v9Lex) ensureLexicon().then(() => { if (currentDoor === "lesson_unit" && lessonUnit === uid && !quiz) renderApp(); }).catch(() => {});
  loadWordAudio();
};
function unitResult(q, u){
  const left = Math.max(0, (q.again || 0) - Date.now()); if (left > 0) setTimeout(() => { const b = document.getElementById("againBtn"); if (b) { b.disabled = false; b.textContent = q.siUi ? "අලුත් ප්‍රශ්න දෙකක්" : "Two new questions"; } }, left + 20);
  const again = `<div class="opt-row" style="margin-top:12px"><button class="opt-btn active" id="againBtn" data-enter ${left > 0 ? "disabled" : ""} onclick="startUnitTest('${q.unit}')">${left > 0 ? (q.siUi ? "පළමුව මෙය කියවන්න …" : "Read this first …") : q.siUi ? "අලුත් ප්‍රශ්න දෙකක්" : "Two new questions"}</button>${btn(q.siUi ? "වසන්න" : "Close", "quiz=null;renderApp()")}</div>`;
  if (q.all) return `<h3 style="color:#F8FAFC">${q.right} / ${q.items.length}</h3>${q.miss.length ? `<p class="lead">${q.siUi ? "මේවා නැවත බලන්න:" : "Look at these again:"}</p>${q.miss.map(m => `<div class="note">${esc(m.q)}${fxAnswer(m) ? `<br><strong class="pre-line">${esc(fxAnswer(m))}</strong>` : ""}${m.why ? `<br>💡 ${esc(m.why)}` : ""}</div>`).join("")}` : `<p class="lead">${q.siUi ? "සියල්ල නිවැරදියි." : "All correct."}</p>`}${again}`;
  if (q.pass) return `<h3 style="color:#34D399">🏅 ${q.siUi ? "මුද්‍රාව ලැබුණා!" : q.fresh ? "Lesson sealed. You showed that you know it." : "Still strong. Both answers are right."}</h3><p class="lead">${q.siUi ? "දින කිහිපයකින් නැවත ප්‍රශ්න දෙකක් අසමු." : "In a few days we ask you again, so that it stays."}</p>${btn(q.siUi ? "වසන්න" : "Close", "quiz=null;renderApp()")}`;
  return `<h3 style="color:#FDE68A">${q.siUi ? "තව ටිකයි. මේ කරුණු නැවත කියවමු." : "Almost. Read this once more, then try two new questions."}</h3>${q.look.map(l => `<div class="note"><strong>${esc(l.k.title)}</strong><ul style="margin:6px 0 0;padding-left:20px">${l.k.points.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("")}${again}`;
}
function lexOf(word, packId){ if (!v9Lex) return null; const w = word.toLowerCase(), c = v9Lex.entries.filter(e => e.word === w); return c.find(e => e.appearances.some(a => a.pack === packId)) || c[0] || null; }

// --- G. PREP FOR TOMORROW AND TERM REVISION ---------------------------------------
let prepSubs = null;
window.togglePrep = function(id){ prepSubs = prepSubs || []; prepSubs = prepSubs.includes(id) ? prepSubs.filter(x => x !== id) : prepSubs.concat([id]); renderApp(); };
DOORS.lesson_prep = root => {
  const st = me(); if (!ready(root, "🌙 Get ready for tomorrow")) return;
  const ps = myPacks(st).filter(p => p.track !== "scholarship"), sel = (prepSubs || []).filter(id => ps.some(p => p.pack_id === id));
  root.innerHTML = page("🌙 Get ready for tomorrow", "", `
    <div class="setup-card"><p class="lead">Which subjects do you have tomorrow?</p><div class="opt-row">${ps.map(p => btn(p.icon + " " + esc(p.subject), `togglePrep('${p.pack_id}')`, "opt-btn " + (sel.includes(p.pack_id) ? "active" : ""))).join("")}</div></div>
    ${sel.map(id => { const p = v9Packs[id], u = nowUnit(st, p) || p.units[p.units.length - 1], k = u.key_points[0], q = u.questions[u.questions.length > 2 ? 2 : 0], siP = p.exam_medium === "si"; return `<div class="setup-card"><div class="row"><h3 style="margin:0">${p.icon} ${esc(p.subject)}: ${esc(u.title)}</h3><span class="muted" style="font-size:.82rem">${/^[0-9]/.test(u.pages) ? "p. " : ""}${esc(u.pages)}</span></div>
      <p class="lead" style="margin-top:8px">${esc(siP ? u.si_summary : u.en_summary)}</p>${siOn(st) && !siP ? `<div class="si-block">${esc(u.si_summary)}</div>` : ""}
      <div class="voc">${u.vocab.slice(0, 3).map(v => `<div><strong>${esc(v.word)}</strong>${siOn(st) ? ` <span style="color:#FDE68A">${esc(v.si)}</span>` : ""}<div class="muted">${esc(v.en)}</div></div>`).join("")}</div>
      <ul style="line-height:1.6;padding-left:20px;margin:10px 0">${k.points.slice(0, 2).map(x => `<li>${esc(x)}</li>`).join("")}</ul>
      <div class="note"><strong>Listen for the answer in class:</strong> ${esc(siP && q.q_si ? q.q_si : q.q)}</div>${btn("Open the lesson", `openUnit('${id}','${u.unit_id}')`)}</div>`; }).join("")}`);
};
// lessons for the revision: saved to read again first, then read but not finished, then the finished ones
function reviseUnits(st){ const out = []; packsSoFar(st.grade).map(p => v9Packs[p.pack_id]).filter(Boolean).forEach(p => p.units.forEach(u => { if (!isRead(st, u)) return; const flag = isFlagged(st, u.unit_id), green = isGreen(st, u.unit_id); if (flag || !green || packTerm(p) === termNow()) out.push({ p, u, flag, green }); })); return out.sort((a, b) => Number(b.flag) - Number(a.flag) || Number(a.green) - Number(b.green)); }
let reviseSub = "ALL";
window.setReviseSub = function(v){ reviseSub = v; renderApp(); };
window.startRevision = function(){
  const st = me(), us = mixed(reviseUnits(st).filter(x => reviseSub === "ALL" || x.p.pack_id === reviseSub)), order = us.filter(x => x.flag).concat(us.filter(x => !x.flag && !x.green), us.filter(x => !x.flag && x.green)).slice(0, 10), items = [];
  order.forEach((x, k) => { const n = Math.floor(10 / order.length) + (k < 10 % order.length ? 1 : 0); nextQs(st, x.u, n).forEach(i => items.push(packItem(x.p, x.u, i))); });
  if (!items.length) { showToast("Read a lesson first. The questions come after that.", "#B45309"); return; }
  startQuiz("revise", mixed(items), { label: "Revision", onDone: q => renderApp() });
};
DOORS.lesson_revise = root => {
  const st = me(); if (!ready(root, "🔁 Term revision")) return;
  if (quizOn("revise")) {
    root.innerHTML = page("🔁 Term revision", "", `<div class="setup-card">${quiz.done ? `<h3 style="color:#F8FAFC">${quiz.right} / ${quiz.items.length}</h3>${quiz.miss.map(m => `<div class="note"><strong>${m.icon} ${esc(m.subject)}</strong><br>${esc(m.q)}<br>💡 ${esc(m.why)}<br>${btn("Open this lesson", `quiz=null;openUnit('${(findUnit(m.unit) || { pack: {} }).pack.pack_id}','${m.unit}')`)}</div>`).join("") || `<p class="lead">All correct. Excellent revision.</p>`}${btn("Ten more", "startRevision()", "btn-launch", "data-enter")} ${btn("Close", "quiz=null;renderApp()")}` : quizHtml()}</div>`);
    return;
  }
  const allU = reviseUnits(st); if (!allU.length) { root.innerHTML = page("🔁 Term revision", "", `<div class="setup-card"><h3 style="margin-top:0">First read, then revise</h3><p class="lead">The questions come only from lessons that you have read. Read your first lesson now.</p>${btn("📘 Open my subjects", "openDoor('hub_subjects')", "btn-launch", "data-enter")}</div>`); return; }
  const subs = Array.from(new Set(allU.map(x => x.p.pack_id))); if (reviseSub !== "ALL" && !subs.includes(reviseSub)) reviseSub = "ALL";
  const us = allU.filter(x => reviseSub === "ALL" || x.p.pack_id === reviseSub);
  root.innerHTML = page("🔁 Term revision", `<span class="pill-info">${plural(us.length, "lesson")}</span>`, `
    <div class="setup-card"><p class="lead">Only lessons that you have read. The ones you saved to read again come first.</p><div class="opt-row">${btn("All subjects", "setReviseSub('ALL')", "opt-btn " + (reviseSub === "ALL" ? "active" : ""))}${subs.map(id => btn(v9Packs[id].icon + " " + esc(v9Packs[id].subject), `setReviseSub('${id}')`, "opt-btn " + (reviseSub === id ? "active" : ""))).join("")}</div>${us.length ? btn("▶ Ten mixed questions", "startRevision()", "btn-launch full-w", "data-enter") : `<div class="fb-ok" style="margin-top:12px">Everything here is finished.</div>`}</div>
    ${list(us.map(x => `<button class="hub-item ${x.flag ? "hot" : ""}" onclick="openUnit('${x.p.pack_id}','${x.u.unit_id}')"><span class="ic">${x.flag ? "🔖" : x.p.icon}</span><span style="flex:1"><b>${esc(x.u.title)}</b><small>${esc(x.p.subject)}${x.u.pages && /^[0-9]/.test(x.u.pages) ? " • p. " + esc(x.u.pages) : ""}</small></span></button>`))}`);
};
// 20 questions from the child's own units of this term, in the real exam runner
DOORS.v91_packtest = root => {
  const st = me(); if (examState && !examState.submitted) { runExam(); return; }
  const title = `📘 Term ${termNow()} textbook test`; if (!ready(root, title)) return;
  const ps = myPacks(st).filter(p => p.track !== "scholarship");
  if (!ps.length) { root.innerHTML = page(title, "", `<div class="setup-card"><p class="lead">The lessons are not on this tablet yet.</p></div>`); return; }
  const got = p => p.units.filter(u => isRead(st, u)).length, any = ps.some(got);
  root.innerHTML = page(title, "", any ? `<div class="setup-card"><p class="lead">Up to 20 questions in 25 minutes. The questions come only from the lessons that you have read.</p><p class="muted">You can jump between questions and flag them. Nothing is lost if the screen turns off.</p>${btn("▶ All subjects", "startPackTest('ALL')", "btn-launch full-w", "data-enter")}<h3>One subject (10 questions, 12 minutes)</h3><div class="opt-row">${ps.filter(got).map(p => btn(`${p.icon} ${esc(p.subject)} (${got(p)}/${p.units.length})`, `startPackTest('${p.pack_id}')`)).join("")}</div></div>`
    : `<div class="setup-card"><h3 style="margin-top:0">First read, then test</h3><p class="lead">The test takes its questions from lessons that you have read. Read your first lesson now.</p>${btn("📘 Open my subjects", "openDoor('hub_subjects')", "btn-launch", "data-enter")}</div>`);
};
window.startPackTest = function(id){
  const st = me(), us = []; myPacks(st).filter(p => p.track !== "scholarship" && (id === "ALL" || p.pack_id === id)).forEach(p => p.units.forEach(u => { if (isRead(st, u)) us.push(u); }));
  const n = Math.min(id === "ALL" ? 20 : 10, us.reduce((a, u) => a + u.questions.length, 0)), qs = []; if (!n) return;
  for (let r = 0, L = mixed(us); qs.length < n && r < 20; r++) L.forEach(u => { if (qs.length < n) { const i = nextQs(st, u, 1, (q, k) => !qs.some(x => x[0] === "pk:" + u.unit_id + ":" + k))[0]; if (i >= 0) qs.push(packTuples.get("pk:" + u.unit_id + ":" + i)); } });
  beginExam(mixed(qs).map(q => ({ q, opts: optMix(q[4].map((t, k) => ({ txt: t, isCorrect: k === 0 }))) })), Math.max(5, Math.round(n * 1.25)), id === "ALL" ? "Term " + termNow() + " test" : v9Packs[id].subject + " test", { onDone: (s, score, items) => { s.examLog = (s.examLog || []).concat([{ id: "t" + termNow() + "_" + Date.now(), k: "t" + termNow(), d: todayStr(), s: score, t: items.length }]).slice(-60); } });
};

// --- H. TODAY'S 5-CARD MISSION -----------------------------------------------------
// Ordinary days: new lesson, word, repair or trust check, thinking, character.
// Exam season: five questions from saved, open and missed units.
let mission = null; // the cards of this session
function missionToday(st){ const m = st.missionDay; return m && m.d === todayStr() ? m : { d: todayStr(), i: 0, done: false }; }
window.openMission = function(){ const st = me(), m = missionToday(st); if (m.done) { st.missionDay = { d: todayStr(), i: 0, done: false, extra: true }; mission = null; saveState(); } window.openDoor("mission"); };
function dueTrust(st){ return (st.trustQueue || []).filter(t => t.due <= Date.now() && findUnit(t.uid)); }
function missionCards(st){
  const day = dayNumber() + activeUserIdx, ps = myPacks(st), school = ps.filter(p => p.track !== "scholarship"), exam = !!state.settings.examSeason, cards = [], used = new Set();
  const addQ = (tag, it, extra) => { if (it) { const k = it.tuple ? it.tuple[0] : it.q; if (used.has(k)) return false; used.add(k); cards.push(Object.assign({ tag, it }, extra)); return true; } return false; };
  const bank = n => pickZeroRepeatQuestions(n, "ALL", st.grade, activeUserIdx).map(bankItem);
  const open = school.map(p => ({ p, u: nowUnit(st, p) })).filter(x => x.u);
  // one part of the next lesson: read it, then one question about it. It counts for the lesson.
  const lesson = off => { if (!open.length) return null; const started = open.filter(x => partsRead(st, x.u.unit_id)), L = started.length ? started : open, x = L[(day + off) % L.length], k = Math.max(0, x.u.key_points.findIndex((_, i) => !(partsRead(st, x.u.unit_id) & (1 << i)))), has = x.u.questions.some(q => q.s === k), i = nextQs(st, x.u, 1, has ? q => q.s === k : null)[0]; return { it: packItem(x.p, x.u, i), read: { p: x.p, u: x.u, k } }; };
  const repair = () => {
    const tr = dueTrust(st)[0]; if (tr) { const f = findUnit(tr.uid); return { it: packItem(f.pack, f.unit, nextQs(st, f.unit, 1)[0]), trust: tr.uid }; }
    const due = dueRev(st)[0]; if (due) return { it: packItem(due.p, due.u, nextQs(st, due.u, 1)[0]), rev: due.u.unit_id };
    const ids = new Set(st.mistakes), m = mixed(getAllQuestions().filter(q => ids.has(q[0])))[0]; return { it: m ? bankItem(m) : bank(1)[0] }; };
  if (exam) {
    const us = reviseUnits(st); mixed(us.filter(x => x.flag)).concat(mixed(us.filter(x => !x.flag))).slice(0, 3).forEach(x => addQ("Exam revision", packItem(x.p, x.u, nextQs(st, x.u, 1)[0])));
    const r = repair(); addQ("Repair", r.it, { trust: r.trust, rev: r.rev });
    if (st.grade === 5) addQ("ශිෂ්‍යත්ව", iqItem(window.AIIA_IQ.make("all")), { si: true });
  } else {
    const l = lesson(0); if (l) addQ("Lesson", l.it, { read: l.read });
    const w = missionWord(st); if (w) addQ("Word", w.it, { word: w.id });
    const r = repair(); addQ(r.trust ? "Quick question" : "Remember", r.it, { trust: r.trust, rev: r.rev });
    if (st.grade === 5) addQ("ශිෂ්‍යත්ව", iqItem(window.AIIA_IQ.make("all")), { si: true });
    else if (day % 2) { const L = V91.legends || [], x = L[day % Math.max(1, L.length)]; if (x) addQ("Legends", legendItem(x), { fact: x }); } else { const r2 = (V91.riddles || [])[day % Math.max(1, (V91.riddles || []).length)]; if (r2) cards.push({ tag: "Riddle", riddle: r2 }); }
    const G = (window.AIIA_CONTENT.goodDeedsJar || {}).prompts || []; cards.push({ tag: "Character", deed: G[day % Math.max(1, G.length)] || "Do one kind act today that nobody asks you to do." });
  }
  let guard = 0; while (cards.length < 5 && guard++ < 12) addQ("Practice", bank(1)[0]);
  return cards.slice(0, 5);
}
function missionWord(st){ if (!v9Lex) return null; const due = wordQueue(st).slice(0, 12); if (!due.length) return null; const e = due[dayNumber() % due.length]; return { id: e.id, it: clozeItem(e, st) }; }
function clozeItem(e, st){ /* a word in its sentence */ const pool = unlockedWords(st).filter(x => x.id !== e.id && x.word.includes(" ") === e.word.includes(" ")), same = pool.filter(x => x.appearances.some(a => e.appearances.some(b => b.pack === a.pack))); const w = mixed(same.length >= 3 ? same : pool).slice(0, 3); return { q: e.context_sentence, si: siOn(st) ? e.si_meaning : "", opts: optMix([{ txt: e.display, ok: true }].concat(w.map(x => ({ txt: x.display, ok: false })))), why: e.display + ": " + e.en_meaning, topic: "Words" }; }
DOORS.mission = root => {
  const st = me(); if (!ready(root, "Today’s mission", true)) return;
  const md = missionToday(st);
  if (md.done) { root.innerHTML = missionEnd(st, md); return; }
  if (!mission || mission.who !== activeUserIdx || mission.d !== todayStr()) mission = { who: activeUserIdx, d: todayStr(), cards: missionCards(st), show: false, right: 0 };
  const i = Math.min(md.i, mission.cards.length - 1), c = mission.cards[i];
  const reading = c.read && !c.readDone, left = reading ? readLeft(c.read.u, c.read.k) : 0;
  if (c.it && !reading && (!quizOn("mission") || quiz.card !== i)) quiz = { key: "mission", card: i, label: c.tag, siUi: !!c.si, items: [c.it], i: 0, picked: -1, right: 0, miss: [], done: false, t0: Date.now(), onPick: (it, ok) => missionPicked(c, ok), onDone: () => missionNext() };
  let body = "";
  if (reading) {
    const { p, u, k } = c.read, siP = siText(st, p), go = siP ? "මම කියෙව්වා. ප්‍රශ්නය අහන්න →" : "I have read it. Ask me →", wait = x => (siP ? "📖 හොඳින් කියවන්න … " : "📖 Read carefully … ") + x + " s";
    if (left > 0) activeIntervals.push(setInterval(() => { const b = document.getElementById("readBtn"), x = readLeft(u, k); if (!b) return; if (x > 0) b.textContent = wait(x); else if (b.disabled) { b.disabled = false; b.textContent = go; b.classList.add("ready"); } }, 500));
    body += `<span class="tag">📖 ${siP ? `කියවමු • කොටස ${k + 1} / ${u.key_points.length}` : `Read • part ${k + 1} of ${u.key_points.length}`}</span><h3 style="margin:10px 0 4px;color:#F8FAFC">${p.icon} ${esc(siP ? u.title_si : u.title)}: ${partTitle(st, p, u.key_points[k])}</h3><div class="kp-body">${partHtml(st, p, u, k)}</div><button class="btn-launch full-w ${left > 0 ? "" : "ready"}" id="readBtn" ${left > 0 ? "disabled" : ""} data-enter onclick="missionRead()">${left > 0 ? wait(left) : go}</button>`;
  }
  if (c.fact) body += `<div class="note"><strong>${c.fact[1]} ${esc(c.fact[2])}</strong> (${esc(c.fact[3])})<br>${c.fact[4].map(esc).join(" ")}</div>`;
  if (reading) { /* the question comes after the text */ }
  else if (c.it) body += quizHtml();
  else if (c.riddle) body += `<span class="tag">Riddle</span><h3 class="exam-stem" style="color:#F8FAFC">${esc(c.riddle[0])}</h3><details><summary style="cursor:pointer;min-height:40px">Give me a hint</summary><p>${esc(c.riddle[1])}</p></details><details><summary style="cursor:pointer;min-height:40px">I have an answer. Show me</summary><p class="fb-ok">${esc(c.riddle[2])}</p></details>${btn("Next →", "missionNext()", "btn-launch full-w", "data-next")}`;
  else body += `<span class="tag g">Character</span><h3 class="exam-stem" style="color:#F8FAFC">${esc(c.deed)}</h3><p class="lead">Do it today. You can put a star in your good deeds jar afterwards.</p>${btn("I will do this", "missionNext()", "btn-launch full-w", "data-next")}`;
  root.innerHTML = page(`Card ${i + 1} of ${mission.cards.length}`, "", `<div class="steps">${mission.cards.map((_, k) => `<i class="${k < i ? "on" : k === i ? "now" : ""}"></i>`).join("")}</div><div class="setup-card">${body}</div>`);
};
window.missionRead = function(){ const c = mission && mission.cards[Math.min(missionToday(me()).i, mission.cards.length - 1)]; if (!c || !c.read || readLeft(c.read.u, c.read.k) > 0) return; c.readDone = true; renderApp(); window.scrollTo(0, 0); };
function missionPicked(c, ok){
  const st = me(); if (ok) mission.right++;
  if (c.word) gradeWord(st, c.word, ok, true);
  if (c.trust) { if (ok) sealUnit(st, c.trust); else unGreen(st, c.trust, true); }
  if (c.rev) revDone(st, c.rev, ok ? 0 : 1, false);
  if (c.read && ok) markPart(st, c.read.u.unit_id, c.read.k);
}
window.missionNext = function(){
  const st = me(), md = missionToday(st); md.i++; quiz = null;
  if (md.i >= mission.cards.length) {
    md.done = true; md.right = mission.right; st.missionsDone = (st.missionsDone || 0) + (md.extra ? 0 : 1); st.xp += 25;
    if (!st.dailyDates.includes(todayStr())) st.dailyDates.push(todayStr());
    st.missionDay = md; touch(st); checkBadges(st); enqueueSync("mission", { d: md.d, right: md.right }); playSfx("win"); launchConfetti(false);
  } else { st.missionDay = md; touch(st); playSfx("tap"); }
  renderApp(); window.scrollTo(0, 0);
};
function missionEnd(st, md){
  const open = myPacks(st).filter(p => p.track !== "scholarship").map(p => ({ p, u: nowUnit(st, p) })).filter(x => x.u), x = open[(dayNumber() + 1) % Math.max(1, open.length)];
  return page("Mission complete", "", `<div class="setup-card" style="text-align:center"><div style="font-size:3rem">🌟</div><h2 style="margin:6px 0">Mission complete, ${esc(st.name)}!</h2><p class="lead">${plural(st.dailyDates.length, "day")} of learning so far.</p><div class="opt-row" style="justify-content:center">${x ? btn("Earn a seal: " + esc(x.u.title), `openUnit('${x.p.pack_id}','${x.u.unit_id}')`, "opt-btn active") : ""}${btn("🏺 Good deeds jar", "openDoor('deeds_jar')")}${btn("🏠 Home", "goHomeInstant()")}</div></div>`);
}

// --- I. MY WORDS: PACED BY UNITS, 60-SECOND CHECK, SPACED PRACTICE --------------------
// Box 0 new, 1 learning (meaning), 2 use it in a sentence, 3 mastered (typed, then checked again after a week)
const boxOf = (st, id) => Number((st.vocabBoxes || {})[id] || 0);
function unlockedWords(st){
  if (!v9Lex) return [];
  const all = state.settings.lexUnlockAll, open = new Set(); let green = 0;
  packsSoFar(st.grade).forEach(p => { const k = v9Packs[p.pack_id]; if (!k) return; const past = packTerm(p) < termNow(); let ahead = 2; k.units.forEach(u => { if (past) open.add(u.unit_id); else if (isGreen(st, u.unit_id)) { open.add(u.unit_id); green++; } else if (ahead > 0) { open.add(u.unit_id); ahead--; } }); });
  const school = v9Lex.entries.filter(e => e.tier !== 3 && e.appearances.some(a => Number(a.grade) === Number(st.grade) && (all ? Number(a.term || 1) <= termNow() : open.has(a.unit)))), t3 = v9Lex.entries.filter(e => (e.tier === 3 || e.everyday) && !school.includes(e));
  return school.concat(all ? t3 : t3.filter((e, i) => i < 15 + green * 3 || boxOf(st, e.id) > 0));
}
const wordDue = (st, e) => boxOf(st, e.id) > 0 && Number((st.vocabDue || {})[e.id] || 0) <= Date.now();
function wordQueue(st){ const w = unlockedWords(st), due = w.filter(e => wordDue(st, e) && boxOf(st, e.id) < 3), rev = w.filter(e => wordDue(st, e) && boxOf(st, e.id) === 3), fresh = w.filter(e => boxOf(st, e.id) === 0); return due.concat(rev, fresh); }
function gradeWord(st, id, ok, soft){ const b = boxOf(st, id) || 1, nb = ok ? (soft ? Math.max(b, 2) : Math.min(3, b + 1)) : Math.max(1, b - 1), days = ok ? [0, 1, 2, 7][nb] * (b === 3 ? 3 : 1) : 0; st.vocabBoxes[id] = nb; st.vocabDue[id] = Date.now() + (ok ? days * DAY_MS : 10 * 60000); touch(st); }
let lexView = "home", lexTriage = null, lexRun = null, lexTier = 0;
window.lexGo = function(v){ lexView = v; if (v === "triage") startTriage(); else if (v === "run") startLexRun(); else renderApp(); };
DOORS.v9_lexicon = root => {
  const st = me(); if (!ready(root, "🔤 My words", true)) return;
  loadWordAudio();
  const w = unlockedWords(st), c = [0, 0, 0, 0]; w.forEach(e => c[boxOf(st, e.id)]++); const due = w.filter(e => wordDue(st, e)).length;
  if (lexView === "triage" && lexTriage) { root.innerHTML = triageHtml(st); if (!lexTriage.end) { const tick = () => { const el = document.getElementById("triClock"), left = Math.max(0, Math.ceil((lexTriage.until - Date.now()) / 1000)); if (el) el.textContent = left + " s"; if (left <= 0 && !lexTriage.end) { lexTriage.end = true; renderApp(); } }; activeIntervals.push(setInterval(tick, 500)); } return; }
  if (lexView === "run" && lexRun) { root.innerHTML = lexRunHtml(st); const inp = document.getElementById("lexInp"); if (inp && !lexRun.fb && window.matchMedia && window.matchMedia("(pointer:fine)").matches) inp.focus(); return; }
  if (lexView === "list") { const show = w.filter(e => !lexTier || e.tier === lexTier); root.innerHTML = page("🔤 Word list", btn("Back to my words", "lexGo('home')", "btn-back"), `<div class="opt-row" style="margin-bottom:12px">${[[0, "All"], [1, "School + everyday"], [2, "Subject words"], [3, "Everyday English"]].map(t => btn(t[1], `lexTier=${t[0]};renderApp()`, "opt-btn " + (lexTier === t[0] ? "active" : ""))).join("")}</div><div class="voc">${show.map(e => `<div><div class="row"><strong>${esc(e.display)}</strong><span>${"●".repeat(boxOf(st, e.id))}${"○".repeat(3 - boxOf(st, e.id))} ${e.audio ? speakBtn(e.audio, e.display) : ""}</span></div>${siOn(st) ? `<div style="color:#FDE68A">${esc(e.si_meaning)}</div>` : ""}<div class="muted">${esc(e.en_meaning)}</div></div>`).join("")}</div>`); return; }
  lexView = "home";
  root.innerHTML = page("🔤 My words", `<span class="pill-info">🏆 ${c[3]}</span>`, `
    <div class="setup-card"><div class="row"><div><strong>${plural(w.length, "word")} open for you</strong><div class="muted" style="font-size:.84rem;margin-top:3px">New words open when you finish units. ${v9Lex.total_words} words in this term’s list.</div></div></div>
      <div class="grid-2x2" style="grid-template-columns:repeat(4,1fr);text-align:center;margin-top:12px">${[["New", c[0]], ["Learning", c[1]], ["In a sentence", c[2]], ["Mastered", c[3]]].map(x => `<div class="an-card"><div style="font-size:1.3rem;font-weight:900">${x[1]}</div><div class="muted" style="font-size:.74rem">${x[0]}</div></div>`).join("")}</div></div>
    ${list([`<button class="hub-item hot" onclick="lexGo('run')"><span class="ic">▶</span><span><b>Practise ten words</b><small>${due ? plural(due, "word") + " ready to practise" : "Start with new words"}</small></span></button>`, `<button class="hub-item" onclick="lexGo('triage')"><span class="ic">⚡</span><span><b>60-second check</b><small>Which new words do you know already?</small></span></button>`, `<button class="hub-item" onclick="lexGo('list')"><span class="ic">📋</span><span><b>Word list</b><small>Listen and read the meanings</small></span></button>`])}`);
};
function startTriage(){ const st = me(), w = mixed(unlockedWords(st).filter(e => boxOf(st, e.id) === 0)); if (!w.length) { lexView = "home"; showToast("You have checked every open word", "#059669"); renderApp(); return; } lexTriage = { w, i: 0, yes: 0, no: 0, until: Date.now() + 60000, end: false }; renderApp(); }
window.triage = function(know){ const t = lexTriage; if (!t || t.end) return; const st = me(), e = t.w[t.i]; st.vocabBoxes[e.id] = know ? 2 : 1; st.vocabDue[e.id] = Date.now() + (know ? DAY_MS : 0); if (know) t.yes++; else t.no++; playSfx("tap"); t.i++; if (t.i >= t.w.length) t.end = true; touch(st); renderApp(); };
function triageHtml(st){
  const t = lexTriage;
  if (t.end) return page("⚡ 60-second check", "", `<div class="setup-card" style="text-align:center"><h2 style="margin:4px 0">${plural(t.yes + t.no, "word")} checked</h2><p class="lead">You know ${t.yes}. We will ask them again tomorrow, inside a sentence.<br>${plural(t.no, "word")} to learn now.</p>${t.no ? btn("Learn them now", "lexGo('run')", "btn-launch", "data-enter") + " " : ""}${btn("Close", "lexGo('home')")}</div>`);
  const e = t.w[t.i];
  return page("⚡ 60-second check", `<span id="triClock" class="pill-warn">60 s</span>`, `<div class="setup-card" style="text-align:center"><div class="muted">Do you know this word?</div><div class="word-big">${esc(e.display)}</div>${e.audio ? speakBtn(e.audio, e.display) : ""}<div class="ans-grid" style="margin-top:18px">${btn("Not yet", "triage(false)", "big-ans-btn")}${btn("I know it", "triage(true)", "big-ans-btn")}</div><details style="margin-top:14px"><summary class="muted" style="cursor:pointer;min-height:40px">Show the meaning</summary><p>${esc(e.en_meaning)}${siOn(st) ? " • " + esc(e.si_meaning) : ""}</p></details></div>`);
}
function startLexRun(){ const st = me(), q = wordQueue(st).slice(0, 10); if (!q.length) { lexView = "home"; showToast("No words are waiting. Come back tomorrow.", "#059669"); renderApp(); return; } lexRun = { w: q, i: 0, ok: 0, fb: null, opts: null }; renderApp(); }
function lexRunHtml(st){
  const r = lexRun;
  if (r.i >= r.w.length) return page("🔤 My words", "", `<div class="setup-card" style="text-align:center"><h2 style="margin:4px 0">${r.ok} of ${r.w.length}</h2><p class="lead">Words you missed come back soon. Words you knew come back later.</p>${btn("Ten more", "lexGo('run')", "btn-launch", "data-enter")} ${btn("Close", "lexGo('home')")}</div>`);
  const e = r.w[r.i], b = boxOf(st, e.id), typed = b >= 2, si = siOn(st);
  if (!typed && !r.opts) { const pool = mixed(unlockedWords(st).filter(x => x.id !== e.id && x.si_meaning !== e.si_meaning)).slice(0, 3); r.opts = mixed([e].concat(pool)).map(x => ({ id: x.id, txt: si ? x.si_meaning : x.en_meaning })); }
  const head = `<div class="row"><span class="tag">${r.i + 1} / ${r.w.length}</span><span class="muted">${b <= 1 ? "What does it mean?" : "Write the missing word"}</span></div>`;
  const fb = r.fb ? `<div class="${r.fb.ok ? "fb-ok" : "fb-no"}" style="margin-top:12px">${r.fb.ok ? "✅ Correct" : "The answer is " + esc(e.display)}</div><div class="note"><strong>${esc(e.display)}</strong>: ${esc(e.en_meaning)}${si ? " • " + esc(e.si_meaning) : ""}<br>${esc(e.context_sentence.replace("____", e.answer))}</div>${btn("Next →", "lexNext()", "btn-launch full-w", "data-next data-enter")}` : "";
  return page("🔤 My words", btn("Stop", "lexGo('home')", "btn-back"), `<div class="setup-card">${head}${typed ? `<h3 class="exam-stem" style="color:#F8FAFC">${esc(e.context_sentence)}</h3><p class="muted">${si ? esc(e.si_meaning) + " • " : ""}${esc(e.en_meaning)} • ${plural(e.answer.replace(/ /g, "").length, "letter")}, starts with <strong>${esc(e.answer[0])}</strong></p>${r.fb ? "" : `<div class="an-row"><input id="lexInp" class="text-input" style="flex:1;font-size:1.05rem" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type the word">${btn("Check", "lexCheck()", "opt-btn active", "data-enter")}</div>`}` : `<div style="text-align:center"><div class="word-big">${esc(e.display)}</div>${e.audio ? speakBtn(e.audio, e.display) : ""}</div><div class="ans-grid">${r.opts.map((o, k) => `<button class="ans-btn ${r.fb ? (o.id === e.id ? "opt-ok" : r.fb.k === k ? "opt-no" : "opt-dim") : ""}" ${r.fb ? "disabled" : ""} onclick="lexPick(${k})">${esc(o.txt)}</button>`).join("")}</div>`}${fb}</div>`);
}
function lexGrade(ok, k){ const st = me(), r = lexRun, e = r.w[r.i]; r.fb = { ok, k }; if (ok) r.ok++; playSfx(ok ? "ok" : "no"); gradeWord(st, e.id, ok); recordGenerated(activeUserIdx, "Words", ok); if (e.audio) safeTimeout(() => say(e.audio, e.display, 0.88, 1), 350); renderApp(); }
window.lexPick = function(k){ if (lexRun && !lexRun.fb) lexGrade(lexRun.opts[k].id === lexRun.w[lexRun.i].id, k); };
window.lexCheck = function(){ if (!lexRun || lexRun.fb) return; const v = (document.getElementById("lexInp") || {}).value || "", n = s => s.trim().toLowerCase().replace(/[^a-z ]/g, "").replace(/\s+/g, " "); if (!n(v)) return; lexGrade(n(v) === n(lexRun.w[lexRun.i].answer)); };
window.lexNext = function(){ lexRun.i++; lexRun.fb = null; lexRun.opts = null; renderApp(); };

// --- J. LISTEN AND REPEAT, STUDY SUPERPOWERS, LEGENDS, RIDDLES, READING, WORLD NEWS -------
let shSet = 0, shLine = 0, recOn = null, recUrl = "";
DOORS.v9_shadowing = root => {
  const S = V91.shadowing || [], s = S[shSet % S.length], line = s[1][shLine % s[1].length], can = !!(navigator.mediaDevices && window.MediaRecorder);
  root.innerHTML = page("🗣️ Listen and repeat", "", `<div class="opt-row" style="margin-bottom:12px">${S.map((x, i) => btn(esc(x[0]), `shSet=${i};shLine=0;dropRecording();renderApp()`, "opt-btn " + (i === shSet ? "active" : ""))).join("")}</div>
    <div class="setup-card" style="text-align:center"><span class="tag">${shLine % s[1].length + 1} / ${s[1].length}</span><h2 style="line-height:1.45;margin:12px 0">${esc(line)}</h2>
      <div class="opt-row" style="justify-content:center">${btn("🐢 Slow", `speakText('${ejs(line)}',0.65,1)`)}${btn("🔊 Listen", `speakText('${ejs(line)}',0.92,1)`, "opt-btn active", "data-enter")}${can ? btn(recOn ? "⏹ Stop" : "🎙 Record me", "toggleRecording()", "opt-btn " + (recOn ? "active" : "")) : ""}${recUrl ? btn("▶ My voice", "playRecording()") : ""}</div>
      <p class="muted" style="margin-top:14px">Listen twice. Then say it together with the voice, with the same music. ${can ? "Your recording stays in this window and is not saved." : ""}</p>
      ${btn("Next sentence →", "shLine++;dropRecording();renderApp()", "btn-launch full-w", "data-next")}</div>`);
};
window.dropRecording = function(){ if (recUrl) URL.revokeObjectURL(recUrl); recUrl = ""; };
window.playRecording = function(){ if (recUrl) { stopClip(); new Audio(recUrl).play().catch(() => {}); } };
window.toggleRecording = function(){
  if (recOn) { try { recOn.stop(); } catch(e){} return; }
  navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
    const chunks = [], r = new MediaRecorder(stream); recOn = r; window.dropRecording();
    r.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    r.onstop = () => { stream.getTracks().forEach(t => t.stop()); recOn = null; if (chunks.length) recUrl = URL.createObjectURL(new Blob(chunks, { type: r.mimeType || "audio/webm" })); if (currentDoor === "v9_shadowing") renderApp(); };
    r.start(); setTimeout(() => { if (recOn === r) try { r.stop(); } catch(e){} }, 12000); renderApp();
  }).catch(() => showToast("The microphone is not allowed on this tablet", "#B45309"));
};
const POWERS = [
  ["📆", "Spaced practice", "Fifteen minutes on four days beats one hour on one night.", "Words come back after one day, two days and a week.", "v9_lexicon", "Open my words"],
  ["🧲", "Retrieval practice", "Close the book. Say three things you remember. Then check.", "Every “Test me” makes you pull the answer out of your memory.", "lesson_revise", "Ten mixed questions"],
  ["🎨", "Words and pictures", "Draw a small picture next to every new idea.", "Look at a lesson picture for ten seconds, close it and draw it.", "hub_subjects", "Choose a lesson"],
  ["❓", "Ask why", "Ask “Why is this true?” and answer in your own words.", "Use “Teach it back” at the end of a unit.", "hub_subjects", "Choose a lesson"],
  ["🏠", "Real examples", "Find the idea in your home or on the way to school.", "Acids: lime, tamarind and vinegar are in the kitchen.", "lesson_prep", "Prepare for tomorrow"],
  ["🔀", "Mix the topics", "Do not solve twenty equal sums. Mix three kinds.", "Term revision mixes the subjects for you.", "lesson_revise", "Start a mix"]
];
DOORS.mind_powers = root => { root.innerHTML = page("⚡ Study superpowers", "", POWERS.map((p, i) => `<details class="kp" ${i === 0 ? "open" : ""}><summary>${p[0]} ${i + 1}. ${p[1]}</summary><div style="padding:0 14px 14px"><p class="lead">${esc(p[2])}</p><div class="note">${esc(p[3])}</div>${btn(p[5], `openDoor('${p[4]}')`, "opt-btn active")}</div></details>`).join("") + `<p class="muted" style="font-size:.8rem">Based on the six strategies of The Learning Scientists.</p>`); };
const LEGEND_GROUPS = { golden: "🌙 Islamic golden age", science: "🔬 Scientists and inventors", poets: "✒️ Poets", wonders: "🏛️ World wonders" };
let legendOpen = -1;
function legendItem(x){ return { q: x[7][0], opts: mixed(x[7].slice(1).map((t, k) => ({ txt: t, ok: k === 0 }))), why: x[5], topic: "Legends" }; }
window.openLegend = function(i){ legendOpen = i; if (i >= 0) quiz = { key: "legend", label: "One question", items: [legendItem(V91.legends[i])], i: 0, picked: -1, right: 0, miss: [], done: false, t0: Date.now(), onPick: (it, ok) => { if (ok) { const st = me(); st.mindDone["lg_" + i] = Date.now(); touch(st); } }, onDone: () => { quiz = null; const L = V91.legends.length; let n = i; for (let k = 1; k <= L; k++) if (!me().mindDone["lg_" + ((i + k) % L)]) { n = (i + k) % L; break; } if (n === i) window.openLegend(-1); else window.openLegend(n); } }; else quiz = null; renderApp(); window.scrollTo(0, 0); };
DOORS.mind_legends = root => {
  const st = me(), L = V91.legends || [];
  if (legendOpen >= 0 && L[legendOpen]) { const x = L[legendOpen]; if (!quizOn("legend")) { window.openLegend(legendOpen); return; } root.innerHTML = page("🌟 Legends and wonders", btn("All stories", "openLegend(-1)", "btn-back"), `<div class="setup-card"><div style="font-size:2.6rem">${x[1]}</div><h2 style="margin:4px 0">${esc(x[2])}</h2><div class="muted">${esc(x[3])}</div><ul style="line-height:1.75;padding-left:20px">${x[4].map(f => `<li>${makeTappableText(f)}</li>`).join("")}</ul><div class="note">💡 ${esc(x[5])}</div>${siOn(st) ? `<div class="si-block">${esc(x[6])}</div>` : ""}${btn("🔊 Listen", `speakText('${ejs(x[2] + ". " + x[4].join(" "))}',0.88,1)`)}</div><div class="setup-card">${quizHtml()}</div>`); return; }
  legendOpen = -1;
  root.innerHTML = page("🌟 Legends and wonders", "", Object.keys(LEGEND_GROUPS).map(g => `<h3 class="hub-h">${LEGEND_GROUPS[g]}</h3>${list(L.map((x, i) => x[0] === g ? `<button class="hub-item" onclick="openLegend(${i})"><span class="ic">${x[1]}</span><span style="flex:1"><b>${esc(x[2])}</b><small>${esc(x[3])}</small></span>${(st.mindDone || {})["lg_" + i] ? `<span class="tag g">✓</span>` : ""}</button>` : "").filter(Boolean))}`).join(""));
};
let riddleIdx = -1;
DOORS.mind_riddles = root => {
  const st = me(), L = V91.riddles || []; if (riddleIdx < 0) { riddleIdx = L.findIndex((_, i) => !(st.mindDone || {})["rd_" + i]); if (riddleIdx < 0) riddleIdx = dayNumber() % L.length; }
  const r = L[riddleIdx % L.length];
  root.innerHTML = page("🧩 Logic riddles", `<span class="pill-info">${riddleIdx % L.length + 1} / ${L.length}</span>`, `<div class="setup-card"><span class="tag ${r[3] === 3 ? "r" : r[3] === 2 ? "a" : "g"}">${["", "Easy", "Medium", "Hard"][r[3]]}</span><h2 style="line-height:1.5;font-size:1.25rem">${esc(r[0])}</h2><p class="muted">Think for one minute. Draw it if that helps.</p><details><summary style="cursor:pointer;min-height:44px;font-weight:700">Give me a hint</summary><p>${esc(r[1])}</p></details><details ontoggle="if(this.open)riddleDone(${riddleIdx % L.length})"><summary style="cursor:pointer;min-height:44px;font-weight:700">Show the answer</summary><p class="fb-ok">${esc(r[2])}</p></details><div class="opt-row" style="margin-top:12px">${btn("⬅ Before", `riddleIdx=${(riddleIdx + L.length - 1) % L.length};renderApp()`, "opt-btn", "data-prev")}${btn("Next riddle →", `riddleIdx=${(riddleIdx + 1) % L.length};renderApp()`, "opt-btn active", "data-next")}</div></div>
    <p class="muted" style="font-size:.86rem">Want more? <a style="color:#93C5FD" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=jMA7pWIFmIg">Watch a TED-Ed riddle</a> with a grown-up (needs the internet).</p>`);
};
window.riddleDone = function(i){ const st = state.students[activeUserIdx]; if (st && !st.mindDone["rd_" + i]) { st.mindDone["rd_" + i] = Date.now(); touch(st); } };
DOORS.read_lounge = root => {
  const st = me(), week = dateStr(new Date(Date.now() - 6 * DAY_MS)), log = st.readLog || [], min = log.filter(x => x.d >= week).reduce((a, x) => a + x.min, 0);
  root.innerHTML = page("🛋️ Reading lounge", `<span class="pill-info">${min} min this week</span>`, `<div class="setup-card"><p class="lead">I read a book today for...</p><div class="opt-row">${[10, 15, 20, 30].map(m => btn(m + " minutes", `logReading(${m})`)).join("")}</div>${log.length ? `<p class="muted" style="margin-bottom:0">${plural(log.length, "reading time")} written down so far.</p>` : ""}</div>
    ${list([item("stories", "📖", "Stories in this app", "Work without internet")].concat((V91.reading || []).map(r => `<a class="hub-item" target="_blank" rel="noopener" href="${esc(r[2])}"><span class="ic">🌐</span><span><b>${esc(r[0])} ↗</b><small>${esc(r[1])} (${esc(r[3])}, needs the internet)</small></span></a>`)))}`);
};
window.logReading = function(m){ const st = me(); st.readLog = (st.readLog || []).concat([{ id: "rl_" + Date.now(), d: todayStr(), min: m }]).slice(-60); touch(st); enqueueSync("reading", { min: m }); playSfx("ok"); showToast("Well read! " + m + " minutes added.", "#059669"); renderApp(); };
DOORS.mind_pulse = root => { root.innerHTML = page("🌍 World news for children", "", weekForChild() + `<div class="setup-card"><p class="lead">Read or watch one story with a grown-up. Then talk about it.</p><ol style="line-height:1.8;padding-left:22px;margin:0"><li>What happened, and where? Find the place on a map.</li><li>Who is helped or hurt by this?</li><li>What would you do?</li></ol></div>${list((V91.pulse || []).map(p => `<a class="hub-item" target="_blank" rel="noopener" href="${esc(p[1])}"><span class="ic">📰</span><span><b>${esc(p[0])} ↗</b><small>${esc(p[2])} Needs the internet.</small></span></a>`))}`); };

// --- K. SCHOLARSHIP PRACTICE (GRADE 5 ONLY, SINHALA FIRST) --------------------------------
let iqKind = "all";
const g5Only = (root, t) => { if (Number(me().grade) === 5) return true; root.innerHTML = page(t, "", `<div class="setup-card"><p class="lead">This door is only for Grade 5.</p></div>`); return false; };
window.nextIq = function(k){ if (k) iqKind = k; quiz = { key: "iq", label: "පුහුණුව", siUi: true, items: [iqItem(window.AIIA_IQ.make(iqKind))], i: 0, picked: -1, right: 0, miss: [], done: false, t0: Date.now(), onPick: (it, ok) => { iqRun.n++; if (ok) iqRun.ok++; const st = me(); if (iqRun.ok >= 10 && !st.badges.includes("iq_master")) { st.badges.push("iq_master"); touch(st); } }, onDone: () => window.nextIq() }; renderApp(); };
let iqRun = { n: 0, ok: 0 };
DOORS.v9_spatial_iq = root => {
  if (!g5Only(root, "🧩 තර්ක සහ රූප පුහුණුව")) return;
  if (!quizOn("iq")) { window.nextIq(); return; }
  root.innerHTML = page("🧩 තර්ක සහ රූප පුහුණුව", iqRun.n ? `<span class="pill-info">${iqRun.ok} / ${iqRun.n}</span>` : "", `<div class="opt-row" style="margin-bottom:12px">${[["all", "සියල්ල"], ["fig", "රූප"], ["num", "සංඛ්‍යා"], ["log", "තර්කය"]].map(k => btn(k[1], `nextIq('${k[0]}')`, "opt-btn " + (iqKind === k[0] ? "active" : ""))).join("")}</div><div class="setup-card">${quizHtml()}</div>`);
};
DOORS.v91_paper1 = root => {
  if (examState && !examState.submitted) { runExam(); return; }
  if (!g5Only(root, "🏅 I පත්‍රය")) return;
  const st = me(), log = (st.examLog || []).filter(x => x.k === "p1").slice(-6).reverse();
  root.innerHTML = page("🏅 I පත්‍රය: පුහුණු විභාගය", "", `<div class="setup-card"><p class="lead">ප්‍රශ්න 40 කි. කාලය මිනිත්තු 60 කි. සියල්ල සිංහලෙන් ය.</p><ul style="line-height:1.75;padding-left:20px"><li>ප්‍රශ්නයක් අමාරු නම් එය ලකුණු කර ඊළඟ ප්‍රශ්නයට යන්න.</li><li>එක් ප්‍රශ්නයකට මිනිත්තු එකහමාරක් පමණ ගන්න.</li><li>කටු සටහන් සඳහා කඩදාසියක් සහ පැන්සලක් ළඟ තබා ගන්න.</li></ul>${btn("▶ විභාගය ආරම්භ කරන්න", "startPaper1()", "btn-launch full-w", "data-enter")}${log.length ? `<h3>කලින් ලකුණු</h3>${log.map(x => `<div class="row" style="padding:6px 0;border-bottom:1px solid #334155"><span>${esc(x.d)}</span><strong>${x.s} / ${x.t}</strong></div>`).join("")}` : ""}</div><p class="muted" style="font-size:.84rem">These questions are made by the app in the style of Paper I. They are not official past-paper questions.</p>`);
};
window.startPaper1 = function(){ const items = window.AIIA_IQ.paper().map((p, i) => { const it = iqItem(p); return { gen: true, svg: p.svg, q: ["iq" + i, 5, it.topic, p.q, [typeof p.opts[0] === "object" ? "" : p.opts[0]], p.tip], opts: it.opts.map(o => ({ txt: o.txt || "", svg: o.svg, isCorrect: o.ok })) }; }); beginExam(items, 60, "I පත්‍රය", { si: true, onDone: (st, score, its) => { st.examLog = (st.examLog || []).concat([{ id: "p1_" + Date.now(), k: "p1", d: todayStr(), s: score, t: its.length }]).slice(-60); } }); };

// --- L. AWARD CABINET: EVERY TROPHY IS CALCULATED FROM REAL CHECKS ---------------------------
function trophies(st){
  const T = termNow(), out = [], all = packsSoFar(st.grade).map(p => v9Packs[p.pack_id]).filter(Boolean);
  all.forEach(p => { const n = p.units.filter(u => isSeal(st, u.unit_id)).length, t = packTerm(p); if (t === T || n === p.units.length) out.push({ ic: p.icon, t: p.subject + (t === T ? " trophy" : ", Term " + t), n, of: p.units.length, big: true }); });
  if (v9Lex) { const w = v9Lex.entries.filter(e => e.appearances.some(a => Number(a.grade) === Number(st.grade) && Number(a.term || 1) === T)); if (w.length) out.push({ ic: "🔤", t: "Term " + T + " word trophy", n: w.filter(e => boxOf(st, e.id) === 3).length, of: Math.max(20, Math.round(w.length * 0.8)), big: true }); }
  for (let t = 1; t <= T; t++) { const ps = all.filter(p => packTerm(p) === t), total = ps.reduce((a, p) => a + p.units.length, 0), sealed = ps.reduce((a, p) => a + p.units.filter(u => isSeal(st, u.unit_id)).length, 0); if (total && (t === T || sealed)) out.push({ ic: "👑", t: "Full Term " + t + " trophy", n: sealed, of: total, big: true }); }
  const best = (st.examLog || []).filter(x => x.k === "p1").reduce((a, x) => Math.max(a, x.s), 0); if (st.grade === 5) out.push({ ic: "🏅", t: "I පත්‍රය: 30 of 40", n: best, of: 30 });
  out.push({ ic: "📅", t: "Seven days of learning", n: st.dailyDates.length, of: 7 }, { ic: "🗓️", t: "Thirty days of learning", n: st.dailyDates.length, of: 30 }, { ic: "🌟", t: "Ten legends", n: Object.keys(st.mindDone || {}).filter(k => k.startsWith("lg_")).length, of: 10 }, { ic: "🩺", t: "Mistake healer", n: st.badges.includes("clinic_fix") ? 1 : 0, of: 1 }, { ic: "🏺", t: "Ten good deeds", n: (st.goodDeeds || []).length, of: 10 }, { ic: "🛋️", t: "Five reading times", n: (st.readLog || []).length, of: 5 });
  const fb = (st.focus || {}).b || {}, h25 = typeof fb.t_hunt_25 === "number" ? fb.t_hunt_25 : null; out.push({ ic: "🎯", t: "1 to 25 in 45 seconds", n: h25 !== null && h25 <= 45 ? 1 : 0, of: 1 }, { ic: "🧠", t: "Six different focus games", n: new Set(Object.keys(fb).map(k => k.split("_")[1])).size, of: 6 });
  return out.map(x => Object.assign(x, { got: x.n >= x.of }));
}
DOORS.v9_award_cabinet = root => {
  const st = me(); if (!ready(root, "🏆 Award cabinet", true)) return;
  const tr = trophies(st), got = tr.filter(x => x.got), next = tr.filter(x => !x.got).sort((a, b) => b.n / b.of - a.n / a.of), seals = []; packsSoFar(st.grade).map(p => v9Packs[p.pack_id]).filter(Boolean).forEach(p => p.units.forEach(u => { if (isSeal(st, u.unit_id)) seals.push({ p, u }); }));
  const card = x => `<div class="trophy ${x.got ? "" : "off"}"><div class="ic">${x.ic}</div><b style="font-size:.9rem">${esc(x.t)}</b><div class="muted" style="font-size:.8rem;margin:4px 0">${x.got ? "Earned" : Math.min(x.n, x.of) + " / " + x.of}</div>${x.got ? "" : `<div class="bar" style="height:6px"><i style="width:${Math.min(100, Math.round((x.n / x.of) * 100))}%"></i></div>`}</div>`;
  root.innerHTML = page(`🏆 ${esc(st.name)}’s cabinet`, btn("Share", "shareTrophyCard()", "opt-btn active"), `
    <div class="setup-card"><p class="lead" style="margin:0">A seal means: you answered the questions of a unit correctly. A trophy means: a whole subject, or a big goal.</p></div>
    ${got.length ? `<h3 class="hub-h">Trophies</h3><div class="badges-grid">${got.map(card).join("")}</div>` : ""}
    <h3 class="hub-h">Seals (${seals.length})</h3>${seals.length ? `<div class="opt-row">${seals.map(s => `<button class="opt-btn" onclick="openUnit('${s.p.pack_id}','${s.u.unit_id}')">🏅 ${esc(s.u.title)}</button>`).join("")}</div>` : `<div class="setup-card"><p class="lead">Your first seal is two correct answers away.</p>${btn("Choose a lesson", "openDoor('hub_subjects')", "opt-btn active")}</div>`}
    <h3 class="hub-h">On the way</h3><div class="badges-grid">${next.map(card).join("")}</div>`);
};
window.shareTrophyCard = function(){
  const st = me(), tr = trophies(st).filter(x => x.got), W = 1080, H = 1080, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#0F172A"); g.addColorStop(1, "#1E3A8A"); x.fillStyle = g; x.fillRect(0, 0, W, H); x.strokeStyle = "#F59E0B"; x.lineWidth = 14; x.strokeRect(34, 34, W - 68, H - 68);
  x.textAlign = "center"; x.fillStyle = "#FDE68A"; x.font = "700 44px system-ui, sans-serif"; x.fillText("AIIA FORCE", W / 2, 130); x.fillStyle = "#fff"; x.font = "900 120px system-ui, sans-serif"; x.fillText(st.name, W / 2, 280); x.font = "600 46px system-ui, sans-serif"; x.fillStyle = "#93C5FD"; x.fillText("Grade " + st.grade, W / 2, 345);
  x.fillStyle = "#34D399"; x.font = "900 150px system-ui, sans-serif"; x.fillText(String(cnt(st.seals)), W / 2, 530); x.font = "700 44px system-ui, sans-serif"; x.fillStyle = "#fff"; x.fillText(cnt(st.seals) === 1 ? "unit seal earned" : "unit seals earned", W / 2, 592);
  x.font = "600 40px system-ui, sans-serif"; const show = tr.slice(0, 5); show.forEach((t, i) => x.fillText(t.ic + "  " + t.t, W / 2, 700 + i * 58)); if (tr.length > 5) x.fillText("and " + (tr.length - 5) + " more", W / 2, 700 + 5 * 58);
  x.fillStyle = "#94A3B8"; x.font = "500 32px system-ui, sans-serif"; x.fillText(todayStr(), W / 2, H - 70);
  c.toBlob(b => { const file = new File([b], "AIIA_FORCE_" + st.name + ".png", { type: "image/png" }); if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: "AIIA FORCE" }).catch(() => {}); else { const a = document.createElement("a"), u = URL.createObjectURL(b); a.href = u; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); showToast("Picture saved", "#059669"); } }, "image/png");
};

// --- M. PARENT HOST STUDIO: ONE PARENT, ONE TABLET, CHILDREN WITHOUT SCREENS -------------------
let host = { who: null, mode: "quiz", turn: 0, card: null, show: false, log: [], story: 0 };
const HOST_MODES = [["quiz", "🎤", "Quiz show"], ["table", "🍽️", "Table talk"], ["laugh", "😄", "Riddles"], ["story", "📖", "Storyteller"], ["dialog", "🌸", "Reading with Triple I"], ["week", "🗞️", "This week"]];
const hostKids = () => (host.who || [0, 1, 2, 3]).map(i => state.students[i]);
window.hostToggle = function(i){ const w = host.who || [0, 1, 2, 3]; host.who = w.includes(i) ? w.filter(x => x !== i) : w.concat([i]).sort(); if (!host.who.length) host.who = [i]; host.turn = 0; host.card = null; renderApp(); };
window.hostMode2 = function(m){ host.mode = m; host.card = null; host.show = false; renderApp(); };
// Level 1–3 per child: questions inside a unit are ordered from easy to hard
const hostLvl = st => Math.min(3, Math.max(1, Number((st.hostLevel || {}).q || 1)));
function hostCard(){
  const kids = hostKids(), st = kids[host.turn % kids.length], m = host.mode;
  if (m === "quiz") {
    const tr = dueTrust(st)[0], ps = packList(st.grade).map(p => v9Packs[p.pack_id]).filter(Boolean), us = []; ps.forEach(p => { const cur = nowUnit(st, p); p.units.forEach(u => { if (isGreen(st, u.unit_id) || (cur && cur.unit_id === u.unit_id)) us.push([p, u]); }); });
    const f = tr ? (() => { const y = findUnit(tr.uid); return [y.pack, y.unit]; })() : us[Math.floor(Math.random() * us.length)]; if (!f) return null;
    const n = f[1].questions.length, l = hostLvl(st), i = Math.min(n - 1, Math.floor(((l - 1) + Math.random()) * n / 3)), it = packItem(f[0], f[1], i), a = it.opts.find(o => o.ok).txt;
    return { st, tag: f[0].icon + " " + f[0].subject + " • level " + l, q: it.q, opts: it.opts.map(o => o.txt), a, why: it.why, en: it.en, trust: tr ? tr.uid : "", tuple: it.tuple };
  }
  if (m === "table") {
    const pool = []; packList(st.grade).forEach(p => { const k = v9Packs[p.pack_id]; if (!k) return; const u = nowUnit(st, k) || k.units[0]; if (u.host_guide) pool.push({ tag: k.icon + " " + k.subject + ": " + u.title, q: u.host_guide.warm_up, a: u.host_guide.parent_key }); });
    (V91.tabletalk || []).forEach(t => pool.push({ tag: "For everybody", q: t[0], a: t[1], all: true })); return Object.assign({ st }, pool[Math.floor(Math.random() * pool.length)]);
  }
  if (m === "week") { const L = weekHostCards(); return L.length ? Object.assign({ st }, L[(host.wk = ((host.wk === undefined ? -1 : host.wk) + 1) % L.length)]) : null; }
  if (m === "laugh") { const r = V91.riddles[Math.floor(Math.random() * V91.riddles.length)]; return { st, tag: ["", "Easy", "Medium", "Hard"][r[3]] + " riddle", q: r[0], a: r[2], hint: r[1] }; }
  if (m === "story") { const s = V91.stories[host.story++ % V91.stories.length]; return { st, tag: "Story", q: s[0], a: s[1], all: true }; }
  const ids = Object.keys(V91.dialogic || {}), b = ids[Math.floor(Math.random() * ids.length)], d = V91.dialogic[b][Math.floor(Math.random() * V91.dialogic[b].length)], bk = (window.AIIA_CONTENT.booklets || []).find(x => x.id === b) || { title: "" };
  return { st: { name: "Triple I" }, tag: "Booklet: " + bk.title + " • " + d[0], q: d[1], a: d[2], tri: true, all: true };
}
window.hostNext = function(res){
  const c = host.card, st = c && c.st;
  if (c && res && !c.tri) {
    if (c.tuple && st.id) {
      const idx = state.students.findIndex(s => s.id === st.id); recordStudentAnswer(idx, c.tuple, res === "yes", 8000);
      st.hostLevel = st.hostLevel || {}; const run = (st.hostLevel.run || 0) + (res === "yes" ? 1 : res === "no" ? -1 : 0); if (run >= 2) { st.hostLevel.q = Math.min(3, hostLvl(st) + 1); st.hostLevel.run = 0; } else if (run <= -2) { st.hostLevel.q = Math.max(1, hostLvl(st) - 1); st.hostLevel.run = 0; } else st.hostLevel.run = run;
      if (c.trust) { if (res === "yes") sealUnit(st, c.trust); else if (res === "no") unGreen(st, c.trust, true); }
      touch(st);
    }
    host.log.push({ n: st.name, r: res });
  } else if (c && res) host.log.push({ n: c.st.name, r: res });
  if (!c || !c.tri) host.turn++; host.card = hostCard(); host.show = false; playSfx("tap"); renderApp(); window.scrollTo(0, 0);
};
window.hostFinish = function(){
  if (!host.log.length) { showToast("No turns yet", "#334155"); return; }
  const by = {}; host.log.forEach(l => { const o = by[l.n] = by[l.n] || { yes: 0, help: 0, no: 0 }; if (o[l.r] !== undefined) o[l.r]++; else o.help++; });
  const rec = { id: "hs_" + Date.now(), date: todayStr(), mode: host.mode, turns: host.log.length, by }; state.hostSessions = (state.hostSessions || []).concat([rec]).slice(-100); saveState(); enqueueSync("host_session", rec);
  host.log = []; host.card = null; playSfx("win"); showToast("Session saved: " + plural(rec.turns, "turn"), "#059669"); renderApp();
};
let hostTried = false;
DOORS.v9_host_studio = root => {
  if (!hostTried) { hostTried = true; ensureCatalog().then(() => Promise.all((v9Catalog.packs || []).map(ensurePack))).then(() => { host.card = null; if (currentDoor === "v9_host_studio") renderApp(); }).catch(() => { hostTried = false; }); }
  const who = host.who || [0, 1, 2, 3]; if (!host.card) host.card = hostCard(); const c = host.card, last = (state.hostSessions || []).slice(-3).reverse();
  root.innerHTML = page("🎙️ Parent host studio", btn("⚙️ Admin", "openDoor('admin')", "btn-back"), `
    <div class="setup-card"><p class="muted" style="margin-top:0">You hold the tablet. The children answer aloud, without a screen.</p><div class="opt-row">${state.students.map((s, i) => btn((who.includes(i) ? "✓ " : "") + esc(s.name), `hostToggle(${i})`, "opt-btn " + (who.includes(i) ? "active" : ""))).join("")}</div><div class="opt-row" style="margin-top:10px">${HOST_MODES.filter(m => m[0] !== "week" || weekNow()).map(m => btn(m[1] + " " + m[2], `hostMode2('${m[0]}')`, "opt-btn " + (host.mode === m[0] ? "active" : ""))).join("")}</div></div>
    ${c ? `<div class="setup-card" style="border-left:5px solid #F59E0B"><div class="row"><span class="tag a">${c.all ? "Everybody" : "Turn: " + esc(c.st.name)}</span><span class="muted" style="font-size:.84rem">${esc(c.tag || "")}</span></div>
      <h2 class="pre-line" style="line-height:1.5;font-size:1.3rem;margin:12px 0">${esc(c.q)}</h2>${c.opts ? `<ol type="A" style="line-height:1.8;margin:0 0 10px;padding-left:26px">${c.opts.map(o => `<li>${esc(o)}</li>`).join("")}</ol>` : ""}${c.hint ? `<p class="muted">Hint: ${esc(c.hint)}</p>` : ""}
      ${host.show ? `<div class="fb-ok">${c.opts ? "Answer: " : c.week ? "💬 " : ""}${esc(c.a)}</div>${c.why ? `<div class="note">💡 ${esc(c.why)}${c.en ? "<br><span class='muted'>" + esc(c.en) + "</span>" : ""}</div>` : ""}` : btn(c.week && !c.opts ? "💬 What to talk about" : "👁️ Show me the answer", "host.show=true;renderApp()")}
      <div class="opt-row" style="margin-top:14px">${c.opts || host.mode === "laugh" ? btn("✅ Knew it", "hostNext('yes')", "opt-btn active") + btn("🤝 With help", "hostNext('help')") + btn("🔁 Not yet", "hostNext('no')") : btn("✅ We talked about it", "hostNext('yes')", "opt-btn active")}${btn("Skip", "hostNext()")}</div></div>` : `<div class="setup-card"><p class="lead">Connect to Wi-Fi once to load the question cards.</p></div>`}
    <div class="setup-card"><div class="row"><strong>${plural(host.log.length, "turn")} in this session</strong>${btn("Finish and save", "hostFinish()", "opt-btn active")}</div>${last.length ? `<div class="muted" style="font-size:.84rem;margin-top:8px">${last.map(r => esc(r.date) + ": " + (r.turns ? plural(r.turns, "turn") + (r.by ? " (" + Object.keys(r.by).map(n => esc(n) + " " + r.by[n].yes + "✓").join(", ") + ")" : "") : "session")).join("<br>")}</div>` : ""}</div>`);
};

// --- N. TRIPLE I: PHONICS, FIRST LITTLE BOOKS, SLEEPY WORLD (ENGLISH ONLY) ----------------------
let phSet = 0, phIdx = 0, rdBook = -1, rdPage = 0;
DOORS.t_phonics = root => {
  loadAudioPack("triple_i");
  const P = V91.phonics || [], R = V91.early_readers || [], chips = P.map((s, i) => `<button class="kids-chip ${rdBook < 0 && phSet === i ? "active" : ""}" onclick="rdBook=-1;phSet=${i};phIdx=0;renderApp()">${i + 1}</button>`).join("") + `<button class="kids-chip ${rdBook >= 0 ? "active" : ""}" onclick="rdBook=0;rdPage=0;renderApp()">📖 Books</button>`;
  let body;
  if (rdBook >= 0) {
    const b = R[rdBook % R.length], pg = b[1][rdPage % b[1].length], pi = rdPage % b[1].length;
    body = `<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:10px">${R.map((x, i) => `<button class="kids-chip ${i === rdBook ? "active" : ""}" onclick="rdBook=${i};rdPage=0;renderApp()">${esc(x[0])}</button>`).join("")}</div>
      <div class="kids-card-stage" style="padding:0"><button class="kids-big-btn" aria-label="Page back" onclick="rdPage=${(pi + b[1].length - 1) % b[1].length};renderApp()">⬅</button><div class="real-photo-card" onclick="sayReader()"><img src="${getPhotoSrc(pg[0])}" alt=""><p class="booklet-sent" style="font-size:1.6rem">${esc(pg[1])}</p><div class="tap-hint">👆 Read it first. Then tap to listen. ${pi + 1}/${b[1].length}</div></div><button class="kids-big-btn" aria-label="Next page" onclick="rdPage=${(pi + 1) % b[1].length};renderApp()">➡</button></div>`;
  } else {
    const s = P[phSet % P.length], w = s.words[phIdx % s.words.length];
    body = `<p style="text-align:center;font-weight:800;color:#9D174D;margin:0 0 8px">${esc(s.set)}</p><div class="real-photo-card" style="margin:0 auto">${w[2][0] === "@" ? `<div class="ph-emoji" role="img" aria-label="${esc(w[0])}">${esc(w[2].slice(1))}</div>` : `<img src="${getPhotoSrc(w[2])}" alt="${esc(w[0])}">`}
      <div style="display:flex;justify-content:center;gap:8px;margin:14px 0">${w[1].map((g, i) => `<button id="ph_${i}" onclick="saySound('${g}',${i})" style="min-width:64px;min-height:64px;font-size:2rem;font-weight:900;border-radius:16px;background:#FDE68A;color:#78350F;border:3px solid #F59E0B;padding:4px 14px">${esc(phTxt(g))}</button>`).join("")}</div>
      <button class="btn-listen-big" style="margin:0" onclick="blendWord()">🔊 Put the sounds together</button></div>
      <div style="text-align:center;margin-top:14px"><button class="kids-chip active" style="font-size:1rem;padding:10px 22px" onclick="phIdx++;renderApp()">Next word ➡</button></div>
      <div style="text-align:center;margin-top:14px"><button class="kids-chip" onclick="const e=document.getElementById('phTip');e.style.display=e.style.display==='none'?'block':'none'">👩 For the grown-up</button><div id="phTip" style="display:none;max-width:560px;margin:8px auto 0;background:#fff;color:#334155;border-radius:14px;padding:10px 14px;text-align:left;font-size:.92rem;line-height:1.5">${esc(s.note)} Say the sound, not the letter name: “mmm”, not “em”. Keep k, t and p short, without “uh”.</div></div>`;
  }
  root.innerHTML = `<div class="fs-stage triple-home">${tripleBar("🔤 Phonics", chips)}<div class="setup-body">${body}</div></div>`;
};
window.sayReader = function(){ const b = V91.early_readers[rdBook], i = rdPage % b[1].length; say("pr_" + rdBook + "_" + i, b[1][i][1], 0.8, 1.1); };
const phWord = () => { const s = V91.phonics[phSet % V91.phonics.length]; return s.words[phIdx % s.words.length]; };
function flashSound(i){ const el = document.getElementById("ph_" + i); if (!el) return; el.style.background = "#F59E0B"; el.style.transform = "scale(1.12)"; setTimeout(() => { el.style.background = "#FDE68A"; el.style.transform = ""; }, 420); }
// "oo:2" is the second sound of the letters oo (moon); the first one is in book
function phTxt(g){ return g.split(":")[0]; }
function phId(g){ return "ph_" + g.replace(":", ""); }
// A sound that was not recorded falls back to the whole word, never to the letter name
window.saySound = function(g, i){ flashSound(i); const w = phWord()[0]; if (!playClip(phId(g))) say("pw_" + w, w, 0.7, 1.1); };
window.blendWord = function(){ const w = phWord(); let t = 0; w[1].forEach((g, i) => { if (findClip(phId(g))) { safeTimeout(() => { flashSound(i); playClip(phId(g)); }, t); t += 620; } else { safeTimeout(() => flashSound(i), t); t += 320; } }); safeTimeout(() => { w[1].forEach((_, i) => flashSound(i)); say("pw_" + w[0], w[0], 0.8, 1.1); }, t + 150); };
let sleepyLeft = 0, sleepyDay = "";
DOORS.t_sleepy = root => {
  const forced = !!window.sleepyForced; loadAudioPack("triple_i"); if (sleepyDay !== todayStr() + forced || sleepyLeft <= 0) { sleepyLeft = 120; sleepyDay = todayStr() + forced; }
  const line = l => l > 90 ? "The sun is going to sleep." : l > 60 ? "Breathe in slowly... and breathe out slowly." : l > 30 ? "Think of one happy thing from today." : l > 0 ? "Close your eyes for a little moment." : "Good night, little stars.";
  const sky = l => { const p = 1 - l / 120; return `linear-gradient(180deg, rgb(${Math.round(120 - 95 * p)},${Math.round(80 - 55 * p)},${Math.round(150 - 75 * p)}), rgb(${Math.round(251 - 195 * p)},${Math.round(146 - 100 * p)},${Math.round(120 - 10 * p)}))`; };
  root.innerHTML = `<div class="fs-stage" id="sleepy" style="background:${sky(sleepyLeft)};color:#F8FAFC;transition:background 1s linear"><div class="setup-body" style="text-align:center;display:flex;flex-direction:column;justify-content:center;align-items:center">
    <div id="slMoon" style="font-size:4.6rem">🌙</div><div id="slStars" style="font-size:1.6rem;min-height:2.4rem;letter-spacing:.35em"></div><h1 id="slLine" style="margin:14px 0;font-size:1.7rem;line-height:1.35">${line(sleepyLeft)}</h1><div id="sleepyTimer" style="font-size:1.6rem;font-weight:800;color:#FDE68A">${formatMMSS(sleepyLeft)}</div>
    <div id="slEnd" style="margin-top:26px">${forced ? `<button class="opt-btn" onclick="parentOverrideTime('add15')">🔒 Grown-up: 15 more minutes</button> <button class="opt-btn" onclick="parentOverrideTime('exit')">🔒 Grown-up: close</button>` : `<button class="kids-chip" onclick="handleTripleBack()">⬅ Back (tap 3 times)</button>`}</div></div></div>`;
  const speakAt = { 120: ["sy_night1", "Good night, little stars. The sun has gone to sleep."], 88: ["sy_night2", "Breathe in slowly, and breathe out slowly."], 40: ["sy_night3", "Thank you for playing today. Give someone you love a hug."], 1: ["sy_night4", "Time to put the tablet away. Sweet dreams."] };
  const tell = () => { const s = speakAt[sleepyLeft]; if (s) say(s[0], s[1], 0.75, 0.95); }; safeTimeout(tell, 600);
  activeIntervals.push(setInterval(() => { if (sleepyLeft <= 0) return; sleepyLeft--; const q = i => document.getElementById(i); if (!q("sleepyTimer")) return; q("sleepyTimer").textContent = sleepyLeft > 0 ? formatMMSS(sleepyLeft) : ""; q("slLine").textContent = line(sleepyLeft); q("sleepy").style.background = sky(sleepyLeft); q("slStars").textContent = "✨".repeat(Math.min(7, Math.floor((120 - sleepyLeft) / 16))); if (sleepyLeft === 0) q("slMoon").textContent = "😴"; else tell(); }, 1000));
};

// --- O. OFFLINE PACKS: ONLY WHAT THIS TABLET NEEDS, CHECKED BY SHA-256 --------------------------
const PACK_INDEX = "aiia_pack_index"; // file -> sha256 of the copy that was checked on this tablet
const readIndex = () => { try { return JSON.parse(localStorage.getItem(PACK_INDEX) || "{}") || {}; } catch(e){ return {}; } };
const writeIndex = o => { try { localStorage.setItem(PACK_INDEX, JSON.stringify(o)); } catch(e){} };
const cacheFor = f => f.indexOf("/audio/") >= 0 ? window.AIIA_CONFIG.audioCache : window.AIIA_CONFIG.packsCache;
function packFiles(cat){
  const role = state.settings.deviceRole, grades = role === "triple" ? [] : role === "g5" ? state.students.filter(s => s.door === 5).map(s => s.grade) : role === "g7" ? state.students.filter(s => s.door === 7).map(s => s.grade) : state.students.map(s => s.grade), out = [];
  const add = (group, file, size, sha) => { if (!out.some(x => x.file === file)) out.push({ group, file, size, sha }); };
  (cat.packs || []).filter(p => grades.includes(Number(p.grade)) && !(state.settings.packsOff || {})[p.pack_id]).forEach(p => { const g = "Grade " + p.grade + ": " + p.subject; add(g, p.file, p.size_bytes, p.sha256); (p.diagram_files || []).forEach(d => add(g, d.file, d.size_bytes, d.sha256)); });
  if (grades.length) add("Words", cat.lexicon.file, cat.lexicon.size_bytes, cat.lexicon.sha256);
  (cat.audio || []).forEach(a => { if (a.for === "triple" ? role === "triple" || role === "shared" : grades.length) add("Sound: " + a.title, a.file, a.size_bytes, a.sha256); });
  return out;
}
async function sha256Of(buf){ if (!(window.crypto && crypto.subtle)) return ""; const d = await crypto.subtle.digest("SHA-256", buf); return Array.from(new Uint8Array(d)).map(b => b.toString(16).padStart(2, "0")).join(""); }
async function checkFile(f){ // ok | missing | damaged | old
  const c = await caches.open(cacheFor(f.file)), r = await c.match(f.file); if (!r) return "missing";
  const b = await r.arrayBuffer(), s = await sha256Of(b); if (s ? s === f.sha : b.byteLength === f.size) return "ok"; return readIndex()[f.file] === s && s ? "old" : "damaged";
}
async function fetchFile(f){
  const r = await fetch(f.file, { cache: "reload" }); if (!r.ok) throw new Error("HTTP " + r.status);
  const b = await r.arrayBuffer(), s = await sha256Of(b); if (s ? s !== f.sha : b.byteLength !== f.size) throw new Error("wrong file");
  const c = await caches.open(cacheFor(f.file)); await c.put(f.file, new Response(b, { headers: { "Content-Type": /\.json$/.test(f.file) ? "application/json" : /\.webp$/.test(f.file) ? "image/webp" : "application/octet-stream", "Content-Length": String(b.byteLength) } }));
  const i = readIndex(); i[f.file] = f.sha; writeIndex(i);
}
let packBusy = false, packView = null; // packView: file -> state, for the manager screen
async function syncPacks(o){ // o: { deep: check every byte, onStep }
  if (packBusy || !("caches" in window)) return null; packBusy = true;
  const res = { total: 0, ok: 0, got: 0, bad: [], full: false };
  try {
    const cat = await ensureCatalog(true).catch(() => ensureCatalog()), files = packFiles(cat), idx = readIndex(); res.total = files.length;
    for (const f of files) {
      let s = "ok";
      if (o.deep) s = await checkFile(f); else if (idx[f.file] !== f.sha) s = "missing"; else if (!(await (await caches.open(cacheFor(f.file))).match(f.file))) s = "missing";
      if (s === "ok") res.ok++; else { try { await fetchFile(f); res.got++; } catch(e){ if (e && e.name === "QuotaExceededError") { res.full = true; res.bad.push(f); break; } res.bad.push(f); } }
      if (o.onStep) o.onStep(res, f);
    }
    if (!res.bad.length) { state.packsReadyAt = todayStr(); saveState(); }
  } catch(e){ res.error = true; } finally { packBusy = false; }
  return res;
}
// Runs by itself on Wi-Fi a few seconds after the start. It downloads only what is missing or new.
window.autoCachePacks = function(){
  const c = navigator.connection || {}; if (!navigator.onLine || state.settings.autoPacks === false || c.saveData || c.type === "cellular") return;
  syncPacks({}).then(r => { if (r && r.got && !r.bad.length && curScreen() !== "door_stage") showToast("Lessons and sounds are ready for offline use", "#059669"); if (r && r.full) showToast("This tablet is full. Free some space, then open Offline packs.", "#DC2626"); });
};
const mb = n => n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";
DOORS.v9_pack_manager = root => {
  const iosTab = IS_IOS && !window.navigator.standalone, seq = ++v9RenderSeq;
  const draw = cat => {
    const files = packFiles(cat), groups = {}; files.forEach(f => { (groups[f.group] = groups[f.group] || []).push(f); }); const idx = readIndex(), have = f => packView ? packView[f.file] : idx[f.file] === f.sha ? "ok" : "missing", ok = files.filter(f => have(f) === "ok").length;
    root.innerHTML = page("📦 Offline packs", btn("⚙️ Admin", "openDoor('admin')", "btn-back"), `
      ${iosTab ? `<div class="note warn"><strong>iPhone or iPad:</strong> first tap Share, then “Add to Home Screen”, and open AIIA FORCE from there. Otherwise Safari may delete the files after seven days without use.</div>` : ""}
      <div class="setup-card"><div class="row"><div><strong>${ok} of ${files.length} files are on this tablet</strong><div class="muted" style="font-size:.84rem">${mb(files.reduce((a, f) => a + f.size, 0))} for this tablet. Last complete check: ${esc(state.packsReadyAt || "not yet")}</div></div></div><div class="bar" style="margin:12px 0"><i id="pkBar" style="width:${Math.round((ok / Math.max(1, files.length)) * 100)}%"></i></div>
        <div class="opt-row">${btn("⬇️ Download what is missing", "runPacks(false)", "opt-btn active")}${btn("🔍 Check every file and repair", "runPacks(true)")}</div><div id="pkMsg" class="muted" style="margin-top:10px;font-size:.88rem">${"caches" in window ? "On Wi-Fi this happens by itself." : "Offline storage works on the https address of the app."}</div>
        <label class="toggle-row" style="margin-top:10px"><span>Download by itself on Wi-Fi</span><input type="checkbox" ${state.settings.autoPacks !== false ? "checked" : ""} onchange="state.settings.autoPacks=this.checked;saveState()"></label></div>
      <div class="setup-card">${Object.keys(groups).map(g => { const n = groups[g].filter(f => have(f) === "ok").length, bad = groups[g].some(f => have(f) === "damaged"); return `<div class="row" style="padding:8px 0;border-bottom:1px solid #1E293B"><span>${esc(g)}<br><small class="muted">${mb(groups[g].reduce((a, f) => a + f.size, 0))}</small></span><span class="tag ${bad ? "r" : n === groups[g].length ? "g" : "a"}">${bad ? "damaged" : n === groups[g].length ? "ready" : n + " of " + groups[g].length}</span></div>`; }).join("")}</div>`);
  };
  root.innerHTML = page("📦 Offline packs", "", `<div class="setup-card"><p class="lead">Reading the list...</p></div>`);
  ensureCatalog().then(c => { if (seq === v9RenderSeq && currentDoor === "v9_pack_manager" && curScreen() === "door_stage") draw(c); }).catch(() => { if (seq === v9RenderSeq && currentDoor === "v9_pack_manager") root.innerHTML = page("📦 Offline packs", "", `<div class="setup-card"><p class="lead">Connect to Wi-Fi once to read the list.</p>${btn("Try again", "renderApp()", "opt-btn active")}</div>`); });
};
window.runPacks = async function(deep){
  if (packBusy) { showToast("Already working"); return; }
  const set = (id, fn) => { const e = document.getElementById(id); if (e) fn(e); };
  if (deep && "caches" in window) { const cat = await ensureCatalog(true).catch(() => ensureCatalog().catch(() => null)); if (cat) { packView = {}; for (const f of packFiles(cat)) packView[f.file] = await checkFile(f); } }
  const before = packView ? Object.values(packView).filter(x => x === "damaged").length : 0;
  const r = await syncPacks({ deep, onStep: (x, f) => { set("pkBar", e => { e.style.width = Math.round(((x.ok + x.got) / x.total) * 100) + "%"; }); set("pkMsg", e => { e.textContent = (x.ok + x.got) + " of " + x.total + "..."; }); } });
  packView = null; if (currentDoor === "v9_pack_manager" && curScreen() === "door_stage") renderApp();
  setTimeout(() => set("pkMsg", e => { e.textContent = !r ? "Offline storage is not available here." : r.error ? "No connection. Try again on Wi-Fi." : r.full ? "This tablet is full. Free some space and try again." : r.bad.length ? r.bad.length + " files could not be loaded. Try again on Wi-Fi." : "All " + r.total + " files are ready." + (r.got ? " Loaded now: " + r.got + "." : "") + (before ? " Repaired: " + before + "." : ""); }), 120);
};

// --- P. MASTER ADMIN ------------------------------------------------------------------------------
const DEFAULT_HASHES = DEFAULT_STUDENTS.map(s => s.pinHash).concat([makeDefaultState().adminPinHash]);
const defaultPins = () => state.students.filter(s => DEFAULT_HASHES.includes(s.pinHash)).map(s => s.name).concat(DEFAULT_HASHES.includes(state.adminPinHash) ? ["Admin"] : []);
let admOpen = "";
const adm = (id, title, body) => `<details class="adm" ${admOpen === id ? "open" : ""} ontoggle="if(this.open)admOpen='${id}'"><summary>${title}</summary><div>${body}</div></details>`;
const toggle = (k, label, note) => `<label class="toggle-row"><span>${label}${note ? `<br><small class="muted">${note}</small>` : ""}</span><input type="checkbox" ${state.settings[k] ? "checked" : ""} onchange="setFamily('${k}',this.checked)"></label>`;
window.setFamily = function(k, v){ state.settings[k] = v; touchFamily(); saveState(); enqueueSync("setting", { k }); showToast("Saved", "#059669"); };
// What is left before the children start. The tablet looks for itself, a parent reads only the open lines.
window.openAdm = function(id){ admOpen = id; renderApp(); setTimeout(() => { const d = document.querySelector("details.adm[open]"); if (d) d.scrollIntoView({ block: "start" }); }, 60); };
function readyCard(dp, linked){
  const s = state.settings, idx = readIndex(), files = v9Catalog ? packFiles(v9Catalog) : [], have = files.filter(f => idx[f.file] === f.sha).length, snd = phonicsSounds(), rec = snd.filter(x => ownSounds[phId(x[0])]).length;
  const must = [[files.length > 0 && have === files.length, "Lessons and sounds are on this tablet", files.length ? have + " of " + files.length + " files" : "Connect to Wi-Fi once.", btn("📦 Offline packs", "openDoor('v9_pack_manager')")]]
    .concat(IS_IOS ? [[!!window.navigator.standalone, "The app is on the Home Screen", "In Safari tap Share, then “Add to Home Screen”, and open it from there.", ""]] : [])
    .concat([[!dp.length, "Every first PIN is changed", dp.length ? "Still the first PIN: " + dp.map(esc).join(", ") + ". The app’s code is public." : "", btn("Change the PINs", "openAdm(defaultPins().join()==='Admin'?'device':'kids')")],
      [!!s.calOk, "The term dates are right", (s.calendar === "muslim" ? "Muslim schools" : "Government schools") + ": Term 1 ends on " + termEnd(1).slice(8).replace(/^0/, "") + " April", btn("Yes, right", "state.settings.calOk=true;saveState();renderApp()") + btn("Change", "openAdm('family')")]]);
  const may = [[!backupDue(), "A backup file of this week", "Last one: " + (backupAge() === null ? "never" : plural(backupAge(), "day") + " ago") + ". Keep it in your Google Drive.", btn("💾 Save", "exportBackupJson();renderApp()")], [linked, "The tablets share their progress", "Without it a lost tablet loses its progress.", btn("Set up", "openAdm('cloud')")], [rec === snd.length, "Phonics sounds in a voice of the family", rec + " of " + snd.length + " recorded", btn("🎙 Record", "openDoor('own_sounds')")], [!!weekNow(), "News cards for the weekend", "The first ones are written. Read and save them.", btn("Read", "firstWeek()")]];
  const line = (x, opt) => `<div class="row" style="padding:9px 0;border-bottom:1px solid #1E293B"><span style="flex:1">${x[0] ? "✅" : opt ? "▫️" : "⬜"} <strong>${x[1]}</strong>${opt ? ` <small class="muted">(if you like)</small>` : ""}${x[0] || !x[2] ? "" : `<br><small class="muted">${x[2]}</small>`}</span>${x[0] ? "" : `<span class="opt-row">${x[3]}</span>`}</div>`;
  const n = must.filter(x => x[0]).length, all = n === must.length, body = must.map(x => line(x)).join("") + may.map(x => line(x, true)).join("");
  return all ? adm("ready", "✅ Ready for school", body) : `<div class="setup-card" style="margin-bottom:14px"><h3 style="margin:0 0 4px">Ready for school: ${n} of ${must.length}</h3>${body}</div>`;
}
DOORS.admin = root => {
  const s = state.settings, dp = defaultPins(), linked = !!(s.sheetsUrl || "").trim();
  if (!v9Catalog) ensureCatalog().then(() => { if (currentDoor === "admin") renderApp(); }).catch(() => {});
  const kids = state.students.map((st, i) => { const acc = st.total ? Math.round((st.correct / st.total) * 100) : 0; return `<div class="an-card" style="border-left:5px solid ${esc(st.color)}">
      <div class="an-head"><strong style="font-size:1rem">${esc(st.name)} (Grade ${st.grade})</strong><span>${acc}% correct • ${st.usedDate === todayStr() ? st.usedMinToday : 0} min today</span></div>
      <div class="muted" style="font-size:.82rem;margin:4px 0 8px">🏅 ${plural(cnt(st.seals), "seal")} • ✓ ${plural(cnt(st.completedUnits), "unit")} • 🔤 ${Object.values(st.vocabBoxes || {}).filter(b => b === 3).length} words • 🌟 ${plural(st.missionsDone || 0, "mission")} • 🩺 ${st.mistakes.length} open mistakes • ⭐ ${st.xp} XP<br>Needs help with: ${esc(getWeakestTopic(st))}</div>
      <label class="lbl">Note for today’s mission<input class="text-input" id="mis_${i}" value="${esc(OLD_MISSIONS.includes(st.mission) ? "" : st.mission || "")}" placeholder="Example: Read two pages of history"></label>
      <div class="an-row"><label class="lbl">Own reward<input class="text-input" id="rw_${i}" value="${esc(st.reward)}" placeholder="Example: choose Friday dinner"></label><label class="lbl" style="flex:0 0 92px">at seals<input class="text-input" id="rg_${i}" type="number" min="1" value="${st.rewardGoal}"></label></div>
      <div class="an-row"><label class="lbl">Language<select class="sel-input" id="lm_${i}">${[["both", "English and Sinhala"], ["si", "Sinhala first"], ["en", "English only"]].map(o => `<option value="${o[0]}" ${st.langMode === o[0] ? "selected" : ""}>${o[1]}</option>`).join("")}</select></label><label class="lbl" style="flex:0 0 110px">Minutes a day<input class="text-input" id="lim_${i}" type="number" min="0" value="${st.timeLimitMin || 0}"></label><label class="lbl" style="flex:0 0 110px">New PIN<input class="text-input" id="pin_${i}" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="4 digits"></label></div>
      <label class="toggle-row" style="margin-top:8px"><span>“I know this” needs two correct answers</span><input type="checkbox" id="gt_${i}" ${st.gate ? "checked" : ""}></label>
      <div class="opt-row" style="margin-top:10px">${btn("Save " + esc(st.name), `saveKid(${i})`, "opt-btn active")}${btn("🎓 Move to Grade " + (st.grade + 1), `promoteKid(${i})`)}${st.gradeHistory.length ? btn("↩ Undo the move", `unpromoteKid(${i})`) : ""}</div></div>`; }).join("");
  const packs = (v9Catalog || { packs: [] }).packs;
  root.innerHTML = `<div class="fs-stage">${studentBar("⚙️ Master admin", btn("📋 Weekly summary", "copyWeeklySummary()", "opt-btn active"))}<div class="setup-body">
    ${readyCard(dp, linked)}
    ${state.syncError ? `<div class="note warn"><strong>Cloud sync:</strong> ${esc(state.syncError)}</div>` : ""}
    <div class="opt-row" style="margin-bottom:12px">${btn("📈 Progress and what to do this week", "openDoor('trends')", "opt-btn active")}${btn("📚 The school books", "openDoor('library')")}${btn("🎙️ Host studio", "openDoor('v9_host_studio')")}${btn("📦 Offline packs", "openDoor('v9_pack_manager')")}${btn("👂 Listen to the sounds", "openDoor('audio_check')")}${btn("🎙 Record the phonics sounds", "openDoor('own_sounds')")}</div>
    ${adm("kids", "👧👦 The four children", kids)}
    ${adm("family", "🤝 Family quest and rules", `<div class="an-row"><label class="lbl" style="flex:0 0 110px">Seals to reach<input class="text-input" id="qg" type="number" min="1" value="${s.questGoal}"></label><label class="lbl">Family reward<input class="text-input" id="qr" value="${esc(s.questReward)}" placeholder="Example: a day at the beach"></label></div>${btn("Save the quest", "saveQuest()", "opt-btn active", 'style="margin:10px 0"')}
      <div class="toggle-list"><label class="toggle-row"><span>Read first, then answer<br><small class="muted">The questions of a lesson open part by part, after the child has read</small></span><input type="checkbox" ${readFirst() ? "checked" : ""} onchange="setFamily('readFirst',this.checked)"></label>${toggle("examSeason", "Exam season", "The daily mission becomes revision")}${toggle("bilingualSinhala", "Sinhala help for Grade 5 and Grade 7")}${toggle("readAloud", "Read aloud")}${toggle("hideXpForKids", "Hide points from the children", "You still see them here")}${toggle("g5Handicap", "Fair start for Grade 5 in four-player battles")}${toggle("lexUnlockAll", "Open all words of the term now", "Normally new words open unit by unit")}${toggle("gateGames", "Family games on the front page", "Games for one to eight players, without a child’s PIN")}</div>
      <label class="lbl" style="margin-top:10px">Minutes of games a day on one tablet (0 = no limit)<input class="text-input" type="number" min="0" max="240" value="${s.gameMin === undefined ? 30 : s.gameMin}" onchange="setFamily('gameMin',Math.max(0,Math.min(240,Number(this.value)||0)))"></label>
      <label class="lbl" style="margin-top:10px">Term dates<select class="sel-input" onchange="state.settings.calOk=true;setFamily('calendar',this.value)"><option value="national" ${s.calendar !== "muslim" ? "selected" : ""}>Government schools (Term 1 ends 9 April 2027)</option><option value="muslim" ${s.calendar === "muslim" ? "selected" : ""}>Muslim schools (Ramadan break, Term 1 ends 30 April 2027)</option></select></label>`)}
    ${adm("packs", "📚 Lesson packs", `<label class="lbl">Lessons of which term?<select class="sel-input" onchange="setFamily('termMode',Number(this.value));Object.keys(v9Fail).forEach(k=>delete v9Fail[k]);renderApp()">${[[0, "By date (now: Term " + termByDate() + ")"], [1, "Term 1"], [2, "Term 2"], [3, "Term 3"]].map(o => `<option value="${o[0]}" ${Number(s.termMode || 0) === o[0] ? "selected" : ""}>${o[1]}</option>`).join("")}</select></label><p class="muted">Children see only the terms that have begun. Switch a subject off to hide it.</p><div class="toggle-list" style="margin-bottom:10px">${toggle("showLater", "Show the later terms to the children too")}</div><div class="toggle-list">${packs.slice().sort((a, b) => packTerm(a) - packTerm(b) || b.grade - a.grade).map(p => `<label class="toggle-row"><span>${p.icon} Term ${packTerm(p)} • Grade ${p.grade}: ${esc(p.subject)}<br><small class="muted">${plural(p.units, "unit")}, ${plural(p.questions, "question")}, version ${esc(p.version)}</small></span><input type="checkbox" ${!(s.packsOff || {})[p.pack_id] ? "checked" : ""} onchange="togglePack('${p.pack_id}',this.checked)"></label>`).join("") || "Connect to Wi-Fi once to see the list."}</div>`)}
    ${adm("device", "📱 This tablet", `<label class="lbl">Who uses this tablet?<select class="sel-input" onchange="state.settings.deviceRole=this.value;saveState();showToast('Saved. It starts there next time.','#059669')">${[["shared", "The whole family"], ["triple", "Triple I only"], ["g5", doorInfo(5).names + " only"], ["g7", doorInfo(7).names + " only"], ["games", "Games only (a parent PIN closes them)"]].map(o => `<option value="${o[0]}" ${s.deviceRole === o[0] ? "selected" : ""}>${esc(o[1])}</option>`).join("")}</select></label>
      <div class="an-row"><label class="lbl">Triple I minutes a day (0 = no limit)<input class="text-input" id="tLim" type="number" min="0" value="${s.tripleTimeLimitMin || 0}"></label><label class="lbl">New admin PIN<input class="text-input" id="admPin" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="4 digits"></label></div>${btn("Save this tablet", "saveDevice()", "opt-btn active", 'style="margin-top:10px"')}`)}
    ${adm("cloud", "☁️ Cloud sync " + (linked ? (state.syncError ? "(needs a look)" : "(connected)") : "(not set up)"), linked ? `<p>Last sync: <strong>${esc(state.lastSync || "not yet")}</strong>. Waiting: ${state.syncQueue.length}.</p><div class="opt-row">${btn("🔄 Sync now", "syncNow()", "opt-btn active")}${btn("🔗 Copy the link for another tablet", "copySetupLink()")}${btn("Disconnect this tablet", "disconnectSync()")}</div>` : `<ol style="line-height:1.7;padding-left:20px;margin-top:0"><li>Open your Google Sheet, then Extensions, then Apps Script.</li><li>Paste the file <strong>Code.gs</strong> and save.</li><li>Choose <strong>Deploy</strong>, then New deployment, Web app. Run as: me. Access: anyone.</li><li>Choose the function <strong>setupAiia</strong> and press <strong>Run</strong>. The log shows one setup link.</li><li>Open that link on each tablet, or paste it here.</li></ol><div class="an-row"><input class="text-input" id="setupCode" style="flex:1" placeholder="Paste the setup link">${btn("Connect", "useSetupCode(document.getElementById('setupCode').value)", "opt-btn active", "data-enter")}</div>`)}
    ${safetyAdmin()}
    ${adm("backup", "💾 Load a backup", `<div class="opt-row">${btn("Load a backup file", "document.getElementById('importFile').click()")}${localStorage.getItem("aiia_force_before_import") ? btn("↩ Undo backup", "undoImport()") : ""}<input type="file" id="importFile" accept=".json" style="display:none" onchange="importBackupJson(event)"></div>`)}
    ${weekAdmin()}
    ${adm("cq", "📝 Your own questions (" + (state.customQs || []).filter(q => !q.deleted).length + ")", `<div class="an-row"><label class="lbl" style="flex:0 0 110px">Grade<select class="sel-input" id="cqGrade">${Array.from(new Set(state.students.map(x => x.grade))).sort().reverse().map(g => `<option value="${g}">Grade ${g}</option>`).join("")}</select></label><label class="lbl">Topic<input class="text-input" id="cqTopic" placeholder="Science"></label></div><label class="lbl" style="margin-top:6px">Question<input class="text-input" id="cqPrompt"></label><div class="an-row">${["Correct answer", "Wrong answer 1", "Wrong answer 2", "Wrong answer 3"].map((t, i) => `<label class="lbl">${t}<input class="text-input" id="cqOpt${i}"></label>`).join("")}</div><label class="lbl" style="margin-top:6px">Explanation (optional)<input class="text-input" id="cqSi"></label>${btn("Add the question", "addCustomQ()", "opt-btn active", 'style="margin:10px 0"')}<div class="analytics-list">${(state.customQs || []).filter(q => !q.deleted).map(q => `<div class="an-card row"><span style="font-size:.88rem"><strong>Grade ${q.grade} • ${esc(q.topic || "")}</strong><br>${esc(q.q)}</span>${btn("Delete", `delCustomQ('${ejs(q.id)}')`)}</div>`).join("")}</div>`)}
    <p class="muted" style="font-size:.8rem;text-align:center">AIIA FORCE ${window.AIIA_CONFIG.version} • lessons ${esc((v9Catalog || {}).catalog_version || "-")}</p></div></div>`;
};
const val = id => (document.getElementById(id) || {}).value || "";
const pinOk = p => { const d = p.replace(/\D/g, ""); return d.length === 4 ? d : ""; };
window.saveKid = function(i){
  const st = state.students[i], p = val("pin_" + i); if (p && !pinOk(p)) { showToast("A PIN has four digits", "#B45309"); return; }
  st.mission = val("mis_" + i).trim(); st.reward = val("rw_" + i).trim(); st.rewardGoal = Math.max(1, Number(val("rg_" + i)) || 5); st.langMode = val("lm_" + i) || "both"; st.timeLimitMin = Math.max(0, Number(val("lim_" + i)) || 0); st.gate = !!(document.getElementById("gt_" + i) || {}).checked; if (p) st.pinHash = hashPin(pinOk(p));
  touchParent(st); enqueueSync("admin_student", { id: st.id }); showToast(st.name + " saved", "#059669"); renderApp();
};
window.saveQuest = function(){ state.settings.questGoal = Math.max(1, Number(val("qg")) || 20); state.settings.questReward = val("qr").trim(); touchFamily(); saveState(); enqueueSync("setting", { k: "quest" }); showToast("Family quest saved", "#059669"); };
window.saveDevice = function(){ const p = val("admPin"); if (p && !pinOk(p)) { showToast("A PIN has four digits", "#B45309"); return; } state.settings.tripleTimeLimitMin = Math.max(0, Number(val("tLim")) || 0); if (p) { state.adminPinHash = hashPin(pinOk(p)); state.adminPinAt = Date.now(); } saveState(); if (p) enqueueSync("setting", { k: "adminPin" }); showToast("Saved", "#059669"); renderApp(); };
window.togglePack = function(id, on){ const o = Object.assign({}, state.settings.packsOff); if (on) delete o[id]; else o[id] = true; state.settings.packsOff = o; touchFamily(); saveState(); enqueueSync("setting", { k: "packs" }); };
window.promoteKid = function(i){
  const st = state.students[i], g = st.grade;
  askConfirm("Move " + st.name + " to Grade " + (g + 1) + "?", "The lessons change to Grade " + (g + 1) + ". Words, awards, good deeds, duas and seals stay. You can undo this.", "Yes, move", () => {
    st.gradeHistory = (st.gradeHistory || []).concat([{ g, at: todayStr(), done: st.completedUnits, flag: st.flaggedUnits, mistakes: st.mistakes }]); st.grade = g + 1; st.completedUnits = {}; st.flaggedUnits = {}; st.unitClock = {}; st.mistakes = []; st.mistakeClock = {}; st.trustQueue = []; st.missionDay = null; st.currentTerm = 1;
    touchParent(st); enqueueSync("promote", { id: st.id, to: st.grade }); showToast(st.name + " is now in Grade " + st.grade, "#059669"); renderApp();
  }, "Cancel");
};
window.unpromoteKid = function(i){ const st = state.students[i], hst = (st.gradeHistory || []).slice(), b = hst.pop(); if (!b) return; askConfirm("Go back to Grade " + b.g + "?", st.name + " gets the earlier lessons and marks back.", "Yes, go back", () => { st.grade = b.g; st.completedUnits = b.done || {}; st.flaggedUnits = b.flag || {}; st.unitClock = {}; Object.keys(st.completedUnits).concat(Object.keys(st.flaggedUnits)).forEach(u => { st.unitClock[u] = Date.now(); }); st.mistakes = b.mistakes || []; st.gradeHistory = hst; st.missionDay = null; touchParent(st); enqueueSync("promote", { id: st.id, to: st.grade }); renderApp(); }, "Cancel"); };
window.promoteStudentGrade = window.promoteKid;
window.syncNow = function(){ pullCloudSync(false).then(() => pushCloudSync(true)).then(() => renderApp()); };
window.setupLink = function(){ const s = state.settings, code = btoa(unescape(encodeURIComponent(JSON.stringify({ u: s.sheetsUrl, t: s.syncToken })))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); return window.location.href.split(/[?#]/)[0] + "#sync=" + code; };
window.copySetupLink = function(){ const t = window.setupLink(); (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => showToast("Copied. Open it on the other tablet and enter the parent PIN.", "#059669")).catch(() => fallbackCopy(t)); };
window.disconnectSync = function(){ askConfirm("Disconnect this tablet?", "The progress stays here and in your Google Sheet. Only the link is removed.", "Disconnect", () => { state.settings.sheetsUrl = ""; state.settings.syncToken = ""; state.syncError = ""; saveState(); renderApp(); }, "Cancel"); };
window.addCustomQ = function(){ const q = val("cqPrompt").trim(), o = [0, 1, 2, 3].map(i => val("cqOpt" + i).trim()); if (!q || o.some(x => !x)) { showToast("Write the question and all four answers", "#B45309"); return; } if (new Set(o.map(x => x.toLowerCase())).size < 4) { showToast("The four answers must be different", "#B45309"); return; } state.customQs = (state.customQs || []).concat([{ id: "cq_" + Date.now(), grade: Number(val("cqGrade")), topic: val("cqTopic").trim() || "Custom", q, o, a: 0, si: val("cqSi").trim() }]); saveState(); enqueueSync("custom_q_add", {}); showToast("Question added", "#059669"); renderApp(); };
window.delCustomQ = function(id){ const q = (state.customQs || []).find(x => x.id === id); if (q) { q.deleted = true; saveState(); enqueueSync("custom_q_del", {}); renderApp(); } };
// A parent listens once to the recorded sounds. "Wrong" switches a clip off and the device voice takes over.
let acPack = "triple_i", acPage = 0;
const clipText = id => { const w = v9Lex && v9Lex.entries.find(e => e.audio === id); if (w) return w.display; if (id.startsWith("ph_")) return "Sound: " + id.slice(3); const m = { tb: 1, tv: 1 }; const p = id.split("_"); if (m[p[0]]) { const b = (window.AIIA_CONTENT.booklets || []).find(x => id.indexOf("_" + x.id + "_") > 0), pg = b && b.pages[Number(p[p.length - 1])]; return pg ? (p[0] === "tb" ? pg.sentence : pg.verb) : id; } const it = getAllTripleItems().find(x => x.id === id.slice(3)); if (it) return p[0] === "tn" ? it.name : p[0] === "ts" ? it.sentence : p[0] === "tf" ? "Can you find the " + it.name + "?" : it.name + " (sound)"; if (p[0] === "pr") return V91.early_readers[Number(p[1])][1][Number(p[2])][1]; return id.slice(3).replace(/_/g, " "); };
DOORS.audio_check = root => {
  const need = ["triple_i", "real_sounds"].concat(((v9Catalog || {}).audio || []).map(a => a.id).filter(id => id.startsWith("lexicon_"))); if (!need.every(x => audioPacks[x]) && !DOORS.audio_check.tried) { DOORS.audio_check.tried = true; Promise.all(need.map(loadAudioPack).concat([ensureLexicon().catch(() => null)])).then(() => { if (currentDoor === "audio_check") renderApp(); }); }
  const pk = audioPacks[acPack], ids = pk ? Object.keys(pk.clips).sort((a, b) => (b.startsWith("ph_") ? 1 : 0) - (a.startsWith("ph_") ? 1 : 0)) : [], per = 30, pages = Math.max(1, Math.ceil(ids.length / per)), mut = state.settings.mutedClips || {}; acPage = Math.min(acPage, pages - 1);
  root.innerHTML = page("👂 Listen to the sounds", btn("⚙️ Admin", "openDoor('admin')", "btn-back"), `<div class="setup-card"><p class="lead">These voices were made by a computer and checked by a listening program. Please listen once yourself. Mark a wrong one and the app will not use it.</p><div class="opt-row">${[["triple_i", "Triple I"], ["real_sounds", "Real sounds"], ["lexicon_t1", "Words"]].map(x => btn(x[1], `acPack='${x[0]}';acPage=0;renderApp()`, "opt-btn " + (acPack === x[0] ? "active" : ""))).join("")}</div></div>
    ${pk ? `<div class="setup-card">${ids.slice(acPage * per, acPage * per + per).map(id => `<div class="row" style="padding:5px 0;border-bottom:1px solid #1E293B"><span style="flex:1;font-size:.9rem;${mut[id] ? "opacity:.5;text-decoration:line-through" : ""}">${esc(clipText(id))}</span><button class="btn-mini-spk" aria-label="Listen" onclick="playClip('${id}',true)">🔊</button><button class="opt-btn" onclick="muteClip('${id}')">${mut[id] ? "Use again" : "Wrong"}</button></div>`).join("")}<div class="row" style="margin-top:10px">${btn("⬅", `acPage=${Math.max(0, acPage - 1)};renderApp()`, "opt-btn", "data-prev")}<span>${acPage + 1} / ${pages}</span>${btn("➡", `acPage=${Math.min(pages - 1, acPage + 1)};renderApp()`, "opt-btn", "data-next")}</div></div>` : `<div class="setup-card"><p class="lead">The sounds are not on this tablet yet. Connect to Wi-Fi.</p></div>`}`);
};
window.muteClip = function(id){ const m = Object.assign({}, state.settings.mutedClips); if (m[id]) delete m[id]; else m[id] = 1; state.settings.mutedClips = m; touchFamily(); saveState(); renderApp(); };

// The single phonics sounds need a real voice: a computer voice says them wrongly. They are in triple_i.bin; a parent can record them again in the voice of the family.
let soundRec = null;
const phonicsSounds = () => { const m = new Map(); (V91.phonics || []).forEach(p => p.words.forEach(w => w[1].forEach(g => { if (!m.has(g)) m.set(g, w[0]); }))); return Array.from(m); };
DOORS.own_sounds = root => {
  loadAudioPack("triple_i"); const L = phonicsSounds(), n = L.filter(x => ownSounds[phId(x[0])]).length, can = !!(navigator.mediaDevices && window.MediaRecorder);
  root.innerHTML = page("🎙 Our own phonics sounds", btn("⚙️ Admin", "openDoor('admin')", "btn-back"), `<div class="setup-card"><p class="lead">The app already says every sound in a real British voice. If you like, record them in your own voice: small children listen best to a voice that they know.</p><p class="muted" style="margin:0">Short and clear, in a quiet room. Say the sound and not the letter name: “mmm”, not “em”. Keep c, k, t and p short, without “uh”. ${n} of ${L.length} are in your own voice. The recordings stay on this tablet. To use them on another tablet, save them as a file here and open that file there.</p><div class="opt-row" style="margin-top:10px">${n ? btn("⬇️ Save the recordings as a file", "saveSoundsFile()") : ""}<label class="opt-btn" style="display:inline-flex;align-items:center;cursor:pointer">⬆️ Open a recordings file<input type="file" accept=".json,application/json" style="display:none" onchange="openSoundsFile(this.files[0])"></label></div>${can ? "" : `<div class="note warn">This browser cannot record sound.</div>`}</div>
    <div class="setup-card">${L.map(x => { const id = phId(x[0]), on = soundRec && soundRec.id === id; return `<div class="row" style="padding:6px 0;border-bottom:1px solid #1E293B"><span style="flex:1"><strong style="font-size:1.4rem">${esc(phTxt(x[0]))}</strong> <span class="muted">as in ${esc(x[1])}</span></span><button class="btn-mini-spk" aria-label="Listen" onclick="playClip('${id}',true)">🔊</button>${ownSounds[id] ? btn("🗑", `dropSound('${id}')`) : ""}${can ? btn(on ? "⏹ Stop" : ownSounds[id] ? "Again" : "🎙 Record", `recordSound('${id}')`, "opt-btn " + (on ? "active" : "")) : ""}</div>`; }).join("")}</div>`);
};
window.saveSoundsFile = function(){
  const kept = [], read = x => new Promise(done => { const f = new FileReader(); f.onload = () => done([x[0], f.result]); f.readAsDataURL(x[1]); });
  soundsDb("readonly", st => { const c = st.openCursor(); c.onsuccess = () => { const k = c.result; if (k) { kept.push([k.key, k.value]); k.continue(); } }; }).then(() => Promise.all(kept.map(read))).then(list => {
    const a = document.createElement("a"), url = URL.createObjectURL(new Blob([JSON.stringify({ kind: "aiia-sounds", clips: Object.fromEntries(list) })], { type: "application/json" }));
    a.href = url; a.download = "aiia-phonics-sounds.json"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  }).catch(() => showToast("The recordings could not be saved", "#DC2626"));
};
window.openSoundsFile = function(file){
  if (!file) return;
  file.text().then(t => { const d = JSON.parse(t), ids = d.kind === "aiia-sounds" ? Object.keys(d.clips).filter(id => /^ph_[a-z0-9]{1,5}$/.test(id) && /^data:(audio|video)\/[^,]*;base64,/.test(d.clips[id])) : []; if (!ids.length) throw new Error("wrong file");
    const blobOf = u => { const at = u.indexOf(","); return new Blob([Uint8Array.from(atob(u.slice(at + 1)), ch => ch.charCodeAt(0))], { type: u.slice(5, u.indexOf(";")) }); };
    return Promise.all(ids.map(id => { const b = blobOf(d.clips[id]); if (ownSounds[id]) URL.revokeObjectURL(ownSounds[id]); ownSounds[id] = URL.createObjectURL(b); return soundsDb("readwrite", s => s.put(b, id)); })).then(() => { showToast(ids.length + " recordings are on this tablet now", "#059669"); renderApp(); });
  }).catch(() => showToast("This file has no phonics recordings", "#B45309"));
};
window.dropSound = function(id){ if (ownSounds[id]) URL.revokeObjectURL(ownSounds[id]); delete ownSounds[id]; soundsDb("readwrite", s => s.delete(id)).catch(() => {}); renderApp(); };
window.recordSound = function(id){
  if (soundRec) { const same = soundRec.id === id; try { soundRec.r.stop(); } catch(e){} if (same) return; }
  navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
    const parts = [], r = new MediaRecorder(stream); soundRec = { id, r };
    r.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
    r.onstop = () => { stream.getTracks().forEach(t => t.stop()); if (soundRec && soundRec.r === r) soundRec = null; if (parts.length) { const b = new Blob(parts, { type: r.mimeType || "audio/webm" }); if (ownSounds[id]) URL.revokeObjectURL(ownSounds[id]); ownSounds[id] = URL.createObjectURL(b); soundsDb("readwrite", s => s.put(b, id)).catch(() => showToast("The recording could not be saved", "#DC2626")); } if (currentDoor === "own_sounds") renderApp(); };
    r.start(); setTimeout(() => { if (r.state === "recording") r.stop(); }, 2500); renderApp();
  }).catch(() => showToast("The microphone is not allowed on this tablet", "#B45309"));
};

// --- Q. A NEW PERSON IS SIGNING IN: FORGET WHAT THE LAST ONE HAD OPEN ------------------------------
window.resetV9SessionState = function(){
  v9RenderSeq++; quiz = null; mission = null; fx = null; workshopEnd = null; lessonPack = ""; lessonUnit = ""; lessonNb = false; prepSubs = null; reviseSub = "ALL"; lexView = "home"; lexRun = null; lexTriage = null; legendOpen = -1; riddleIdx = -1; iqRun = { n: 0, ok: 0 }; iqKind = "all"; shLine = 0; rdBook = -1; if (window.dropRecording) window.dropRecording();
};
window.openParentHostStudio = function(){ openPinModal("Parent PIN: host studio", state.adminPinHash, () => { activeUserIdx = -1; window.openDoor("v9_host_studio"); }); };

// --- R. MORE QUESTION TYPES: TYPE A NUMBER, MATCH, PUT IN ORDER, READ A TABLE, LETTERS IN A DRAWING ---------
// They use the same small quiz engine as the lessons. An item with "kind" is drawn here, everything else by quizHtml().
let fx = null; // the open item: { it, L, R, sel, done, miss, pool, seq }
const FX = si => si ? { check: "පරීක්ෂා කරන්න", hint: "ඉඟියක්", type: "පිළිතුර", pair: "වම් පැත්තෙන් එකක් සහ දකුණු පැත්තෙන් එකක් තට්ටු කරන්න.", order: "නිවැරදි පිළිවෙළට තට්ටු කරන්න.", right: "නිවැරදි පිළිතුර", again: "නැවත අරඹන්න", empty: "පිළිතුරක් ලියන්න" }
  : { check: "Check", hint: "Give me a hint", type: "Your answer", pair: "Tap one on the left and one on the right.", order: "Tap them in the right order.", right: "The right answer", again: "Start again", empty: "Write an answer first" };
function fxOf(it){
  if (fx && fx.it === it) return fx;
  const idx = n => Array.from({ length: n }, (_, i) => i); let pool = [];
  if (it.steps) do pool = mixed(idx(it.steps.length)); while (pool.every((v, i) => v === i));
  return (fx = { it, L: it.pairs ? mixed(idx(it.pairs.length)) : [], R: it.pairs ? mixed(idx(it.pairs.length)) : [], sel: -1, done: [], miss: 0, bad: -1, pool, seq: [], val: "" });
}
function fxHtml(it, done){
  const f = fxOf(it), t = FX(quiz.siUi), cell = (js, txt, cls, off) => `<button class="ans-btn ${cls || ""}" ${off ? "disabled" : ""} onclick="${js}">${esc(txt)}</button>`;
  if (it.kind === "num" || it.kind === "txt") return done ? `<div class="note">${t.type}: <strong>${esc(f.val)}</strong></div>` : `
    <div class="fx-in">${it.kind === "num" ? `<button class="opt-btn" aria-label="Minus sign" onclick="fxSign()">±</button>` : ""}<input class="text-input" id="fxIn" ${it.kind === "num" ? 'inputmode="decimal"' : 'autocapitalize="off" spellcheck="false"'} autocomplete="off" aria-label="${t.type}" placeholder="${t.type}" value="${esc(f.val)}" onkeydown="if(event.key==='Enter'){event.preventDefault();fxCheck()}">${it.measure ? `<strong>${esc(it.measure)}</strong>` : ""}</div>
    ${btn(t.check, "fxCheck()", "btn-launch full-w")}`;
  if (it.kind === "pair") return `<p class="muted" style="margin:0">${t.pair}</p><div class="fx-pairs"><div>${f.L.map(i => cell(`fxLeft(${i})`, it.pairs[i][0], f.done.includes(i) ? "opt-ok" : f.sel === i ? "fx-sel" : "", done || f.done.includes(i))).join("")}</div><div>${f.R.map(i => cell(`fxRight(${i})`, it.pairs[i][1], f.done.includes(i) ? "opt-ok" : f.bad === i ? "opt-no" : "", done || f.done.includes(i))).join("")}</div></div>`;
  if (it.kind === "ord") return `<p class="muted" style="margin:0">${t.order}</p><div class="fx-order">${it.steps.map((_, k) => k < f.seq.length ? `<button class="ans-btn ${done ? (f.seq[k] === k ? "opt-ok" : "opt-no") : "fx-sel"}" ${done ? "disabled" : ""} onclick="fxBack(${k})"><b>${k + 1}.</b> ${esc(it.steps[f.seq[k]])}</button>` : `<div class="fx-slot">${k + 1}.</div>`).join("")}</div>
    ${done ? "" : f.seq.length < it.steps.length ? `<div class="fx-order">${f.pool.filter(i => !f.seq.includes(i)).map(i => cell(`fxPut(${i})`, it.steps[i])).join("")}</div>` : `<div class="opt-row" style="margin-top:10px">${btn(t.check, "fxOrder()", "btn-launch")}${btn(t.again, "fx.seq=[];renderApp()")}</div>`}`;
  return "";
}
// what the child sees above the question: a short text or a table
// a listening task hides the text until the question is answered
window.playCtx = function(slow){ const it = quiz && quiz.items[quiz.i]; if (it && it.ctx) speakText(it.ctx.text, slow ? 0.7 : 0.9, 1); };
function fxContext(it){
  if (it.ctx && it.ctx.listen) return `<div class="fx-ctx"><strong>🎧 ${esc(it.ctx.title)}</strong><p class="muted" style="margin:6px 0">Listen twice. The text is hidden.</p><div class="opt-row">${btn("🔊 Listen", "playCtx()", "opt-btn active")}${btn("🐢 Slow", "playCtx(true)")}</div>${quiz && quiz.picked >= 0 ? `<details style="margin-top:8px"><summary style="cursor:pointer;min-height:40px">Show the text</summary><p class="pre-line">${esc(it.ctx.text)}</p></details>` : ""}</div>`;
  return it.ctx ? `<div class="fx-ctx"><strong>${esc(it.ctx.title)}</strong>${it.ctx.rows ? `<table>${it.ctx.rows.map((r, i) => `<tr>${r.map(c => i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`).join("")}</tr>`).join("")}</table>` : `<p class="pre-line">${esc(it.ctx.text)}</p>`}</div>` : "";
}
function fxAnswer(it){ return it.kind === "num" ? String(it.a).replace("-", "−") + (it.measure ? " " + it.measure : "") : it.kind === "txt" ? it.show || it.a[0] : it.kind === "ord" ? it.steps.map((x, i) => (i + 1) + ". " + x).join("\n") : ""; }
const fxNorm = s => String(s).trim().toLowerCase().replace(/[\u2212\u2013]/g, "-").replace(/[\u2018\u2019\u02BC`\u00B4]/g, "'").replace(/[\s\u00A0]+/g, " ");
function fxRightAnswer(it, val){
  const v = fxNorm(val);
  if (it.kind === "txt") return it.a.some(a => fxNorm(a) === v.replace(/[.!]$/, ""));
  const n = v.replace(/[ ,]/g, "").replace(/^(-?\d+(?:\.\d+)?)(?:°|%|[a-z]+)$/, "$1"); return /^-?\d+(\.\d+)?$/.test(n) && Math.abs(Number(n) - it.a) < 1e-9;
}
window.fxSign = function(){ const e = document.getElementById("fxIn"); if (!e) return; const v = e.value.trim(); e.value = /^[-\u2212]/.test(v) ? v.slice(1) : "−" + v; e.focus(); };
window.fxCheck = function(){ const e = document.getElementById("fxIn"), it = quiz && quiz.items[quiz.i]; if (!it || quiz.picked >= 0) return; const v = e ? e.value : ""; if (!v.trim() || v.trim() === "−") { showToast(FX(quiz.siUi).empty, "#B45309"); return; } fxOf(it).val = v.trim(); quizDone(fxRightAnswer(it, v)); };
window.fxLeft = function(i){ fxOf(quiz.items[quiz.i]).sel = i; fx.bad = -1; playSfx("tap"); renderApp(); };
window.fxRight = function(i){
  const it = quiz.items[quiz.i], f = fxOf(it); if (f.sel < 0) { showToast(FX(quiz.siUi).pair, "#B45309"); return; }
  if (it.pairs[f.sel][1] === it.pairs[i][1]) { f.done.push(f.sel); f.sel = -1; f.bad = -1; if (f.done.length === it.pairs.length) { quizDone(f.miss < 2); return; } playSfx("ok"); }
  else { f.miss++; f.bad = i; playSfx("no"); }
  renderApp();
};
window.fxPut = function(i){ fxOf(quiz.items[quiz.i]).seq.push(i); playSfx("tap"); renderApp(); };
window.fxBack = function(k){ fxOf(quiz.items[quiz.i]).seq.splice(k, 1); playSfx("tap"); renderApp(); };
window.fxOrder = function(){ quizDone(fxOf(quiz.items[quiz.i]).seq.every((v, i) => v === i)); };

// All extra questions of one unit as quiz items. A text with questions stays together as one group.
function formatGroups(pack, u){
  const si = pack.exam_medium === "si", topic = pack.track === "scholarship" ? "G5 Scholarship " + (pack.pack_id.includes("p2") ? "Paper II" : "Paper I") : "G" + pack.grade + " Term " + packTerm(pack) + " " + pack.subject;
  const base = { unit: u.unit_id, subject: pack.subject, icon: pack.icon, topic }, more = x => Object.assign({ hint: x.hint, why: x.why || "", si: !si && x.q_si && siOn() ? x.q_si : "" }, base);
  const out = (u.formats || []).map(x => {
    if (x.t === "ctx") return x.qs.map(k => Object.assign({ q: k.q, why: k.why, ctx: { title: x.title, text: x.text, rows: x.rows, listen: x.listen }, opts: optMix(k.o.map((t, i) => ({ txt: t, ok: i === 0 }))) }, base));
    if (x.t === "lab") { const all = Object.keys(x.labels), L = all[Math.floor(Math.random() * all.length)], fill = s => String(s || "").replace("{X}", L); return [Object.assign(more(x), { q: fill(x.q), si: !si && x.q_si && siOn() ? fill(x.q_si) : "", svg: x.svg, opts: optMix([{ txt: x.labels[L], ok: true }].concat(mixed(all.filter(a => a !== L).map(a => x.labels[a]).concat(x.more || [])).slice(0, 3).map(t => ({ txt: t, ok: false })))), why: L + ": " + x.labels[L] })]; }
    return [Object.assign(more(x), { kind: x.t, q: x.q, a: x.a, measure: x.unit, steps: x.steps, pairs: x.pairs })];
  });
  const words = u.vocab.filter((v, i, a) => a.findIndex(w => w.word === v.word || w.si === v.si || w.en === v.en) === i), use = mixed(words).slice(0, 4), sinhala = si || (pack.grade === 5 && siOn());
  if (use.length === 4) out.push([Object.assign({ kind: "pair", q: si ? "ඉංග්‍රීසි වචනය සහ සිංහල තේරුම ගළපන්න." : sinhala ? "Match the English word with the Sinhala word." : "Match each word with its meaning.", pairs: use.map(v => [v.word, sinhala ? v.si : v.en]), why: "" }, base)]);
  return out;
}
window.startFormats = function(uid){
  const f = findUnit(uid); if (!f || !isRead(me(), f.unit)) return;
  quiz = { key: "unit", unit: uid, all: true, formats: true, label: f.pack.exam_medium === "si" ? "ප්‍රශ්නය" : "Question", siUi: f.pack.exam_medium === "si", items: [].concat(...formatGroups(f.pack, f.unit)), i: 0, picked: -1, right: 0, miss: [], done: false, t0: Date.now(), onDone: () => renderApp() };
  renderApp(); const el = document.getElementById("unitQuiz"); if (el && el.scrollIntoView) el.scrollIntoView({ block: "start" });
};
// Arena: eight mixed questions from lessons that the child has read
function workshopItems(st){
  const units = []; myPacks(st).forEach(p => p.units.forEach(u => { if (isRead(st, u)) units.push({ p, u, w: isFlagged(st, u.unit_id) ? 0 : 1 }); }));
  const items = []; mixed(units).sort((a, b) => a.w - b.w).slice(0, 12).sort(() => Math.random() - 0.5).forEach(x => { if (items.length < 8) { const g = mixed(formatGroups(x.p, x.u))[0]; if (g) items.push(...g); } });
  return items.slice(0, 9);
}
let workshopEnd = null;
DOORS.v91_workshop = root => {
  if (!ready(root, "🧩 Question workshop")) return; const st = me();
  if (workshopEnd) { const q = workshopEnd; root.innerHTML = page("🧩 Question workshop", "", `<div class="setup-card"><h2 style="margin:0">${q.right} of ${q.items.length}</h2>${q.miss.length ? `<p class="lead" style="margin-top:8px">Look at these again:</p>${q.miss.map(m => `<div class="note">${esc(m.q)}${fxAnswer(m) ? `<br><strong class="pre-line">${esc(fxAnswer(m))}</strong>` : ""}${m.why ? `<br>💡 ${esc(m.why)}` : ""}</div>`).join("")}` : `<p class="lead" style="margin-top:8px">All correct.</p>`}<div class="opt-row" style="margin-top:12px">${btn("Eight more", "workshopEnd=null;renderApp()", "btn-launch", "data-next")}</div></div>`); return; }
  if (!quizOn("workshop")) { const items = workshopItems(st); quiz = { key: "workshop", label: "Question", siUi: false, items, i: 0, picked: -1, right: 0, miss: [], done: false, t0: Date.now(), onDone: q => { workshopEnd = q; quiz = null; if (q.miss.length === 0) launchConfetti(false); renderApp(); } }; if (!items.length) { root.innerHTML = page("🧩 Question workshop", "", `<div class="setup-card"><h3 style="margin-top:0">First read, then practise</h3><p class="lead">The questions come only from lessons that you have read.</p>${btn("📘 Open my subjects", "openDoor('hub_subjects')", "btn-launch", "data-enter")}</div>`); quiz = null; return; } }
  root.innerHTML = page("🧩 Question workshop", `<span class="pill-info">${quiz.right} right</span>`, `<div class="setup-card">${quizHtml()}</div>`);
};

// --- Q. WEEKLY CARDS: AN ASSISTANT WRITES THEM, A PARENT READS AND SAVES THEM, THE FAMILY USES THEM ---
// Stored in state.settings.week, so they reach the other tablets with the family settings.
const WEEK_MAX = { news: 3, talk: 4, quiz: 6 };
const WEEK_ASK = day => `Write the weekly cards for our family app AIIA FORCE. The children are 10 to 13 years old and live in Sri Lanka.
Look up the news of the last seven days on sites for children. Choose three hopeful or useful stories: science, nature, space, sport, people who help. No war, crime, party politics or frightening pictures. Check every fact on the page you link to.
Answer only with these lines. Do not use the sign | inside a text.

AIIA WEEK ${day}
NEWS | headline in English | headline in Sinhala | place | two or three short English sentences | one question to talk about | https link to the page you checked
NEWS | ...
NEWS | ...
TALK | a question for the family table | what a parent can listen for
TALK | ...
QUIZ | a question about one of the stories | right answer | wrong answer | wrong answer | wrong answer
QUIZ | ...
QUIZ | ...`;
const httpsOnly = u => { const m = String(u || "").match(/https:\/\/[^\s"'<>()\[\]\\]+/); return m ? m[0] : ""; };
function parseWeek(text){
  const w = { date: "", news: [], talk: [], quiz: [] }, bad = [];
  String(text || "").slice(0, 20000).split(/\r?\n/).forEach((raw, i) => {
    const line = raw.replace(/^[\s>|*•\-–\d.)]+(?=(?:AIIA|NEWS|TALK|QUIZ)\b)/i, "").replace(/^(NEWS|TALK|QUIZ)\*+/i, "$1").replace(/[\s|*]+$/, ""), head = line.match(/^AIIA WEEK\D{0,4}(\d{4}-\d\d-\d\d)/i);
    if (head) { w.date = head[1]; return; }
    const m = line.match(/^(NEWS|TALK|QUIZ)\s*\|(.*)$/i); if (!m) { if (/\|/.test(line) && !/^[|\s:\-]+$/.test(line)) bad.push(i + 1); return; }
    const k = m[1].toLowerCase(), p = m[2].split("|").map(x => x.replace(/\*\*|__/g, "").trim().slice(0, 500));
    const right = k === "news" ? p.length >= 5 && p[0] && p[3] && p[4] : k === "talk" ? p[0] && p[1] : p.length >= 5 && p.slice(0, 5).every(Boolean) && new Set(p.slice(1, 5).map(x => x.toLowerCase())).size === 4;
    if (!right || p[0] === "..." || w[k].length >= WEEK_MAX[k]) { bad.push(i + 1); return; }
    w[k].push(k === "news" ? [p[0], p[1], p[2], p[3], p[4], httpsOnly(p[5])] : p.slice(0, k === "talk" ? 2 : 5));
  });
  if (!w.date) w.date = todayStr();
  return { w, bad, n: w.news.length + w.talk.length + w.quiz.length };
}
// What is stored can come from a backup or another tablet: use only what has the right shape
function weekNow(){
  const w = state.settings.week; if (!w || typeof w !== "object") return null;
  const rows = (k, n) => (Array.isArray(w[k]) ? w[k] : []).filter(r => Array.isArray(r) && r.length >= n && r.slice(0, n).every(x => typeof x === "string")).slice(0, WEEK_MAX[k]);
  const o = { date: /^\d{4}-\d\d-\d\d$/.test(w.date) ? w.date : "", news: rows("news", 6), talk: rows("talk", 2), quiz: rows("quiz", 5) };
  return o.news.length + o.talk.length + o.quiz.length ? o : null;
}
const weekSource = u => httpsOnly(u) ? `<a class="opt-btn" style="text-decoration:none;display:inline-flex;align-items:center" target="_blank" rel="noopener noreferrer" href="${esc(httpsOnly(u))}">Read more with a grown-up ↗</a>` : "";
const newsCard = (n, tap, si) => `<div class="setup-card" style="border-left:5px solid #38BDF8">${n[2] ? `<span class="muted" style="font-size:.86rem">📍 ${esc(n[2])}</span>` : ""}<h2 style="margin:4px 0;font-size:1.25rem;line-height:1.4">${esc(n[0])}</h2>${si && n[1] ? `<div style="color:#FDE68A">${esc(n[1])}</div>` : ""}<p class="lead">${tap ? makeTappableText(n[3]) : esc(n[3])}</p><div class="note">💬 ${esc(n[4])}</div><div class="opt-row" style="margin-top:10px">${tap ? btn("🔊 Listen", `speakText('${ejs(n[0] + ". " + n[3])}',0.88,1)`) : ""}${weekSource(n[5])}</div></div>`;
// children: Smart Mind -> World news
function weekForChild(){
  const w = weekNow(); if (!w) return "";
  return `<h3 class="hub-h">This week${w.date ? " (" + esc(w.date) + ")" : ""}</h3>${w.news.map(n => newsCard(n, true, siOn())).join("")}${w.quiz.length ? `<div class="setup-card">${quizOn("week") ? quizHtml() : `<div class="row"><strong>${plural(w.quiz.length, "quiz question")} about this week</strong>${btn("Start", "startWeekQuiz()", "opt-btn active")}</div>`}</div>` : ""}<h3 class="hub-h">More news</h3>`;
}
window.startWeekQuiz = function(){
  const w = weekNow(); if (!w || !w.quiz.length) return;
  startQuiz("week", w.quiz.map(q => ({ q: q[0], opts: mixed(q.slice(1).map((t, k) => ({ txt: t, ok: k === 0 }))), why: "", topic: "World news" })), { label: "Question", onDone: q => { const st = me(); st.mindDone["wk_" + (w.date || "x")] = Date.now(); touch(st); quiz = null; showToast(q.right + " of " + q.items.length + " correct", "#059669"); renderApp(); } });
};
// parent: Host Studio mode "This week"
function weekHostCards(){
  const w = weekNow(); if (!w) return [];
  return w.news.map(n => ({ tag: "World news" + (n[2] ? " • " + n[2] : ""), q: n[0] + "\n" + n[3], a: n[4], all: true, week: true }))
    .concat(w.talk.map(t => ({ tag: "Table talk", q: t[0], a: t[1], all: true, week: true })), w.quiz.map(q => ({ tag: "Weekly quiz", q: q[0], opts: mixed(q.slice(1)), a: q[1], all: true, week: true })));
}
// parent: Admin -> Weekly cards
let weekDraft = null;
function weekAdmin(){
  const w = weekNow(), d = weekDraft;
  return adm("week", "🗞️ Weekly cards" + (w ? " (" + esc(w.date) + ")" : ""), `<p style="margin-top:0">Three short news stories, table talk and a small quiz for the weekend. Gemini or Claude writes them. The children see them only after you have read and saved them.</p>
    <ol style="line-height:1.7;padding-left:20px"><li>Copy the request and send it to Gemini or Claude.</li><li>Paste the answer here and check it.</li><li>Read every story. Save it if it is right for your children.</li></ol>
    ${!w && !d && V91.first_week ? `<div class="note" style="margin-bottom:10px">The first cards are already written. ${btn("Read the first cards", "firstWeek()", "opt-btn active")}</div>` : ""}${btn("📋 Copy the request", "copyWeekAsk()")}<label class="lbl" style="margin-top:10px">Answer from Gemini or Claude<textarea class="text-input" id="wkText" rows="5" style="width:100%;box-sizing:border-box;font:inherit;font-weight:400;line-height:1.5">${d ? esc(d.text) : ""}</textarea></label>
    <div class="opt-row" style="margin-top:8px">${btn("Check it", "checkWeek()", "opt-btn active")}${w ? btn("Remove the cards of " + esc(w.date), "dropWeek()") : ""}</div>
    ${d ? `<div style="margin-top:12px">${d.bad.length ? `<div class="note warn">These lines could not be read: ${d.bad.join(", ")}.</div>` : ""}${d.n ? `<p><strong>${esc(d.w.date)}:</strong> ${plural(d.w.news.length, "news story", "news stories")}, ${plural(d.w.talk.length, "table question")}, ${plural(d.w.quiz.length, "quiz question")}.</p>${d.w.news.map(n => newsCard(n, false, true)).join("")}${d.w.talk.map(t => `<div class="note">🍽️ ${esc(t[0])}<br><span class="muted">${esc(t[1])}</span></div>`).join("")}${d.w.quiz.map(q => `<div class="note">❓ ${esc(q[0])}<br>✅ ${esc(q[1])} <span class="muted">• ${q.slice(2).map(esc).join(" • ")}</span></div>`).join("")}${btn("I have read it. Save for the family", "saveWeek()", "btn-launch full-w")}` : `<div class="note warn">No card was found. The answer must have lines that start with NEWS, TALK or QUIZ.</div>`}</div>` : ""}`);
}
window.firstWeek = function(){ weekDraft = Object.assign({ text: V91.first_week }, parseWeek(V91.first_week)); openAdm("week"); };
window.copyWeekAsk = function(){ const t = WEEK_ASK(todayStr()); (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => showToast("Copied. Send it to Gemini or Claude.", "#059669")).catch(() => fallbackCopy(t)); };
window.checkWeek = function(){ const text = val("wkText"); if (!text.trim()) { showToast("Paste the answer first", "#B45309"); return; } weekDraft = Object.assign({ text }, parseWeek(text)); admOpen = "week"; renderApp(); };
window.saveWeek = function(){ if (!weekDraft || !weekDraft.n) return; state.settings.week = weekDraft.w; weekDraft = null; host.card = null; touchFamily(); saveState(); enqueueSync("setting", { k: "week" }); showToast("Saved for the family", "#059669"); renderApp(); };
window.dropWeek = function(){ state.settings.week = null; weekDraft = null; host.card = null; if (host.mode === "week") host.mode = "quiz"; touchFamily(); saveState(); enqueueSync("setting", { k: "week" }); showToast("Removed", "#334155"); renderApp(); };

// --- R. FOCUS GAMES: games.js is loaded when somebody opens the door for the first time ---
let gamesLoading = null;
function loadGames(){
  if (window.FG) return Promise.resolve();
  if (!gamesLoading) gamesLoading = new Promise((ok, no) => { const s = document.createElement("script"); s.src = "./games.js"; s.onload = () => ok(); s.onerror = () => { gamesLoading = null; s.remove(); no(new Error("games.js")); }; document.head.appendChild(s); });
  return gamesLoading;
}
DOORS.focus_games = root => {
  if (window.FG) { window.FG.render(root); return; }
  root.innerHTML = page("🎯 Focus games", "", `<div class="setup-card"><p class="lead">Opening...</p></div>`);
  loadGames().then(() => { if (currentDoor === "focus_games" && curScreen() === "door_stage") renderApp(); }).catch(() => { if (currentDoor === "focus_games" && curScreen() === "door_stage") root.innerHTML = page("🎯 Focus games", "", `<div class="setup-card"><h3>The games are not on this tablet yet</h3><p class="lead">Connect to Wi-Fi once. The app then keeps them for offline use.</p>${btn("Try again", "renderApp()", "btn-launch")}</div>`); });
};
window.openFamilyGames = function(){ activeUserIdx = -1; doorHistory = []; window.openDoor("focus_games"); };

// --- R2. TRIPLE I: OWN PLACES, WRITING, SMALL LETTERS (triple.js, loaded with the first visit) ---
const lateTriple = () => lateFile("triple.js", () => !!window.AIIA_TRIPLE);
window.tripleStrip = function(){ if (window.AIIA_TRIPLE) return window.AIIA_TRIPLE.strip(); lateTriple().then(() => { if (curScreen() === "triple_doors") renderApp(); }).catch(() => {}); return ""; };
["t_trace", "t_small"].forEach(d => { DOORS[d] = root => { if (window.AIIA_TRIPLE) { window.AIIA_TRIPLE[d](root); return; } root.innerHTML = `<div class="fs-stage triple-home">${tripleBar("One moment ...", "")}</div>`; lateTriple().then(() => { if (currentDoor === d && curScreen() === "door_stage") renderApp(); }).catch(() => {}); }; });

// --- S. TRIPLE I: FIND THE NUMBERS (the same idea for the little ones, English only) ---
let nmMax = 5, nmNext = 1, nmPos = [], nmSize = 0;
const NUM_WORD = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"], NUM_COL = ["#FB7185", "#F59E0B", "#34D399", "#60A5FA", "#A78BFA", "#F472B6", "#2DD4BF", "#FBBF24", "#818CF8"];
window.sayNum = function(){ say("nf_" + nmNext, "Find number " + NUM_WORD[nmNext] + "!", 0.88, 1.12); };
function newNumbers(max){ nmMax = max; nmSize = max; nmNext = 1; nmPos = mixed(Array.from({ length: max }, (_, i) => i + 1)); }
window.numLevel = function(m){ newNumbers(m); renderApp(); };
DOORS.t_numbers = root => {
  loadAudioPack("triple_i"); if (nmSize !== nmMax || nmNext > nmMax) newNumbers(nmMax);
  const dots = n => `<span class="nm-dots">${"●".repeat(n)}</span>`;
  root.innerHTML = `<div class="fs-stage triple-home">${tripleBar("🔢 Find the numbers", [3, 5, 9].map(m => `<button class="kids-chip ${nmMax === m ? "active" : ""}" onclick="numLevel(${m})">1 to ${m}</button>`).join(""))}
    <div class="setup-body" style="text-align:center"><button class="quest-pill" id="nmAsk" onclick="sayNum()">🔊 Find <strong style="font-size:1.6rem">${nmNext}</strong></button>
      <div class="nm-grid n${nmMax}">${nmPos.map((n, i) => `<button class="nm-btn ${n < nmNext ? "done" : ""}" style="background:${NUM_COL[(n - 1) % 9]}" onclick="tapNum(${n},this)" aria-label="${NUM_WORD[n]}">${n < nmNext ? "⭐" : n}${nmMax <= 5 && n >= nmNext ? dots(n) : ""}</button>`).join("")}</div></div></div>`;
  safeTimeout(window.sayNum, 450);
};
window.tapNum = function(n, el){
  if (n < nmNext) return;
  if (n !== nmNext) { playSfx("tap"); if (el) { el.classList.add("no"); safeTimeout(() => el.classList.remove("no"), 400); } window.sayNum(); return; }
  playTone(440 + n * 45, 0.16, "triangle", 0.16); nmNext++;
  if (nmNext <= nmMax) { renderApp(); return; }
  if (el) { el.classList.add("done"); el.innerHTML = "⭐"; } state.tripleStars++; saveState(); playSfx("win"); launchConfetti(true); safeTimeout(() => say("sy_well_done", "Well done!", 0.92, 1.18), 500); safeTimeout(() => { newNumbers(nmMax); renderApp(); }, 2900);
};
// --- T. READ FIRST, NO REPEATS, PLANNED REVISION, TERM PLAN, SAFETY NET ----------------------------
const noWait = () => !!window.AIIA_NO_WAIT; // only the automatic tests set this
const readFirst = () => state.settings.readFirst !== false;
const partsRead = (st, uid) => Number((st.read || {})[uid] || 0);
const bitCount = n => { let c = 0; while (n) { c += n & 1; n >>= 1; } return c; };
// A lesson is read when every part was read and its question answered. A seal from an earlier version counts too.
const isRead = (st, u) => { const all = (1 << u.key_points.length) - 1; return !readFirst() || isSeal(st, u.unit_id) || (partsRead(st, u.unit_id) & all) === all; };
// for the question pool in app.js: lesson questions only from lessons that this child (or every child of the grade) has read
function lessonOpen(id, st){ const m = /^pk:(.+):\d+$/.exec(id); if (!m || !readFirst()) return true; const f = findUnit(m[1]); if (!f) return false; const kids = st ? [st] : state.students.filter(s => Number(s.grade) === Number(f.pack.grade)); return kids.length > 0 && kids.every(s => isRead(s, f.unit)); }
window.lessonRead = uid => { const f = findUnit(uid), st = me(); return !f || isRead(st, f.unit); };
// n questions of a lesson: the ones that were not asked for the longest time, and from different parts.
// st.asked keeps for every lesson the order in which its questions were asked, the latest one at the end.
function noteAsked(st, uid, i){ st.asked = st.asked || {}; st.asked[uid] = (Array.isArray(st.asked[uid]) ? st.asked[uid] : []).filter(x => x !== i).concat(i); st.seenIds["pk:" + uid + ":" + i] = 1; }
window.noteAskedId = function(st, id){ const m = /^pk:(.+):(\d+)$/.exec(id); if (m && st) noteAsked(st, m[1], Number(m[2])); };
function nextQs(st, u, n, test){
  const past = (st.asked || {})[u.unit_id] || [], at = i => past.indexOf(i), all = mixed(u.questions.map((_, i) => i).filter(i => !test || test(u.questions[i], i))).sort((a, b) => at(a) - at(b)), out = [], parts = new Set();
  all.forEach(i => { const s = u.questions[i].s; if (out.length < n && s !== undefined && !parts.has(s) && (at(i) < 0 || !out.length)) { parts.add(s); out.push(i); } });
  all.forEach(i => { if (out.length < n && !out.includes(i)) out.push(i); });
  out.forEach(i => noteAsked(st, u.unit_id, i)); saveState(); return out;
}

// what a child did on one day, counted apart for every tablet: [questions, right, parts read, lessons finished, minutes, { subject: [questions, right] }]
function logDay(st, o){
  if (!st) return; if (!state.devId) state.devId = Math.random().toString(36).slice(2, 6);
  const day = todayStr(), days = st.days = st.days || {}, D = days[day] = days[day] || {}, a = D[state.devId] = Array.isArray(D[state.devId]) ? D[state.devId] : [0, 0, 0, 0, 0, {}];
  if (o.q) { a[0]++; if (o.r) a[1]++; const m = /^pk:(g\d[a-z]+\d?)_/.exec(o.id || ""), k = m ? m[1] : /^gym:/.test(o.id || "") ? "gym" : "other", s = a[5][k] = a[5][k] || [0, 0]; s[0]++; if (o.r) s[1]++; }
  a[2] += o.p || 0; a[3] += o.u || 0; a[4] += o.m || 0;
  const keys = Object.keys(days).sort(); keys.slice(0, Math.max(0, keys.length - 100)).forEach(k => delete days[k]);
  keys.slice(0, Math.max(0, keys.length - 60)).forEach(k => Object.values(days[k] || {}).forEach(x => { if (Array.isArray(x) && x[5] && Object.keys(x[5]).length) x[5] = {}; })); // older days keep only the sums
}
function dayTotal(st, day){ const t = [0, 0, 0, 0, 0, {}]; Object.values((st.days || {})[day] || {}).forEach(a => { if (!Array.isArray(a)) return; for (let i = 0; i < 5; i++) t[i] += Number(a[i] || 0); Object.entries(a[5] || {}).forEach(([k, v]) => { const s = t[5][k] = t[5][k] || [0, 0]; s[0] += Number(v[0] || 0); s[1] += Number(v[1] || 0); }); }); return t; }

// --- planned revision: a finished lesson comes back after 3, 7, 21 and 60 days
const REV_DAYS = [3, 7, 21, 60];
function planRev(st, uid){ st.rev = st.rev || {}; if (!Array.isArray(st.rev[uid])) st.rev[uid] = [0, Date.now() + REV_DAYS[0] * DAY_MS, Date.now()]; }
function dueRev(st){
  const now = Date.now(); return Object.keys(Object.assign({}, st.completedUnits, st.seals)).map(uid => {
    const f = findUnit(uid); if (!f || Number(f.pack.grade) !== Number(st.grade) || packTerm(f.pack) > termNow() || !isRead(st, f.unit)) return null;
    const r = (st.rev || {})[uid], due = Array.isArray(r) ? r[1] : Number(st.completedUnits[uid] || (st.seals || {})[uid] || 0) + REV_DAYS[0] * DAY_MS;
    return due <= now ? { p: f.pack, u: f.unit, due } : null; }).filter(Boolean).sort((a, b) => a.due - b.due);
}
function revDone(st, uid, wrong, guessed){
  planRev(st, uid); const old = st.rev[uid][0], s = wrong ? 0 : guessed ? old : Math.min(REV_DAYS.length - 1, old + 1), days = wrong ? 1 : guessed ? 3 : REV_DAYS[s];
  st.rev[uid] = [s, Date.now() + days * DAY_MS, Date.now()];
  if (wrong && !isFlagged(st, uid)) { st.flaggedUnits[uid] = true; st.unitClock[uid] = Date.now(); }
  touch(st); return days;
}
let remember = null; // { res: { unit: { n, wrong, guess, part } }, end }
window.startRemember = function(){
  const st = me(), us = dueRev(st).slice(0, 5), items = []; if (!us.length) return; remember = { res: {}, end: null };
  us.forEach(x => { remember.res[x.u.unit_id] = { p: x.p, u: x.u, n: 0, wrong: 0, guess: false, part: -1 }; nextQs(st, x.u, 2).forEach(i => items.push(packItem(x.p, x.u, i))); });
  startQuiz("remember", mixed(items), { label: "Do you still know it?", askSure: true, onPick: (it, ok) => { const r = remember.res[it.unit]; r.n++; if (!ok) { r.wrong++; r.part = it.part; } }, onGuess: it => { remember.res[it.unit].guess = true; },
    onDone: q => { const s = me(); Object.keys(remember.res).forEach(uid => { const r = remember.res[uid]; r.days = revDone(s, uid, r.wrong, r.guess); }); remember.end = q; if (!q.miss.length) launchConfetti(false); quiz = null; renderApp(); } });
};
DOORS.remember = root => {
  const st = me(), title = "🔔 Do you still know it?"; if (!ready(root, title)) return;
  if (quizOn("remember")) { root.innerHTML = page(title, "", `<div class="setup-card">${quizHtml()}</div>`); return; }
  if (remember && remember.end) {
    const e = remember.end, rows = Object.values(remember.res);
    root.innerHTML = page(title, "", `<div class="setup-card"><h2 style="margin:0 0 10px">${e.right} of ${e.items.length}</h2>${rows.map(r => `<div class="note"><div class="row"><strong>${r.p.icon} ${esc(r.u.title)}</strong><span>${r.wrong ? "🔖 read again" : r.guess ? "🤷 guessed" : "✅ still there"}</span></div><span class="muted">${r.wrong ? "We ask again tomorrow." : "We ask again in " + plural(r.days, "day") + "."}</span>${r.wrong ? `<div class="opt-row" style="margin-top:8px">${btn("📖 Read it again", `openUnit('${r.p.pack_id}','${r.u.unit_id}')`)}</div>` : ""}</div>`).join("")}
      <div class="opt-row" style="margin-top:12px">${dueRev(st).length ? btn("More lessons", "startRemember()", "btn-launch", "data-enter") : btn("🏠 Home", "goHomeInstant()", "btn-launch", "data-enter")}</div></div>`); return;
  }
  const due = dueRev(st), later = Object.entries(st.rev || {}).filter(x => x[1][1] > Date.now()).sort((a, b) => a[1][1] - b[1][1])[0];
  root.innerHTML = page(title, "", `<div class="setup-card">${due.length ? `<p class="lead">Two questions for each lesson. What you still know comes back later, what you forgot comes back tomorrow.</p><p class="muted">Tap “I only guessed” when it was luck. Then we ask again soon.</p>${btn("▶ Start", "startRemember()", "btn-launch full-w", "data-enter")}`
    : `<h3 style="margin-top:0">Nothing is due today</h3><p class="lead">${later ? "The next lesson comes back in " + plural(Math.max(1, Math.ceil((later[1][1] - Date.now()) / DAY_MS)), "day") + "." : "Finish a lesson. It comes back after three days."}</p>`}</div>${due.length ? list(due.slice(0, 12).map(x => `<div class="hub-item"><span class="ic">${x.p.icon}</span><span><b>${esc(x.p.exam_medium === "si" ? x.u.title_si : x.u.title)}</b><small>${esc(x.p.subject)}</small></span></div>`)) : ""}`);
};

// --- plan of the term: how many lessons this week, and which one next
let planLoading = false;
const mondayOf = d => { const x = new Date(d || Date.now()); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x.getTime(); };
function termPlan(st, quiet){
  const T = termNow(), metas = packList(st.grade); if (!v9Catalog || metas.some(p => !v9Packs[p.pack_id] && !v9Fail[p.pack_id])) { if (!planLoading && !quiet) { planLoading = true; const back = () => { planLoading = false; if (curScreen() === "student_modes") renderApp(); }; ensureGrade(st.grade).then(back).catch(() => { planLoading = false; }); } return null; }
  const ps = myPacks(st); if (!ps.length || !termEnd(T)) return null;
  const at = s => new Date(s + "T00:00:00").getTime(), from = at(termStart(T)), end = at(termEnd(T)) - 7 * DAY_MS, now = Date.now(), mon = mondayOf(); // the last week is for revision
  const total = ps.reduce((a, p) => a + p.units.length, 0), done = ps.reduce((a, p) => a + p.units.filter(u => isGreen(st, u.unit_id)).length, 0), week = ps.reduce((a, p) => a + p.units.filter(u => Number((st.completedUnits || {})[u.unit_id] || 0) >= mon).length, 0);
  const weeks = Math.max(1, Math.ceil((end - Math.max(now, from)) / (7 * DAY_MS))), goal = Math.max(week, Math.ceil((total - done + week) / weeks)), want = Math.round(total * Math.max(0, Math.min(1, (now - from) / Math.max(1, end - from))));
  const share = p => p.units.filter(u => isGreen(st, u.unit_id)).length / p.units.length, open = ps.map(p => ({ p, u: p.units.find(u => partsRead(st, u.unit_id) && !isGreen(st, u.unit_id)) || nowUnit(st, p) })).filter(x => x.u).sort((a, b) => Number(!partsRead(st, a.u.unit_id)) - Number(!partsRead(st, b.u.unit_id)) || share(a.p) - share(b.p));
  return { T, total, done, week, goal, want, late: Math.max(0, want - done), weeks, started: now >= from, next: open[0] || null, packs: ps.map(p => ({ p, d: p.units.filter(u => isGreen(st, u.unit_id)).length })) };
}
function planCard(st, x){
  const pct = x.goal ? Math.min(100, Math.round(100 * x.week / x.goal)) : 100, n = x.next, si = n && n.p.exam_medium === "si";
  return `<div class="setup-card" style="padding:12px 16px"><div class="row" style="font-size:.9rem;margin-bottom:6px"><strong>📅 This week: ${x.week} of ${plural(x.goal, "lesson")}</strong><span class="muted">Term ${x.T}: ${x.done} / ${x.total}</span></div><div class="bar"><i style="width:${pct}%"></i></div>
    ${n ? `<div class="row" style="margin-top:10px"><span style="flex:1;min-width:0;font-size:.92rem">${n.p.icon} <strong>${esc(si ? n.u.title_si : n.u.title)}</strong><br><small class="muted">${esc(n.p.subject)}${partsRead(st, n.u.unit_id) ? " • started" : ""}</small></span>${btn("📖 Read", `openUnit('${n.p.pack_id}','${n.u.unit_id}')`, "opt-btn active")}</div>` : `<div class="fb-ok" style="margin-top:10px">Every lesson of this term is finished.</div>`}</div>`;
}

// --- files that are loaded when somebody opens the door for the first time
const lateFiles = {};
function lateFile(file, has){
  if (has()) return Promise.resolve();
  if (!lateFiles[file]) lateFiles[file] = new Promise((ok, no) => { const s = document.createElement("script"); s.src = "./" + file; s.onload = () => ok(); s.onerror = () => { delete lateFiles[file]; s.remove(); no(new Error(file)); }; document.head.appendChild(s); });
  return lateFiles[file];
}
function lateDoor(door, title, file, has, draw){
  DOORS[door] = root => {
    if (has()) { draw(root); return; }
    const here = () => currentDoor === door && curScreen() === "door_stage"; root.innerHTML = page(title, "", `<div class="setup-card"><p class="lead">Opening...</p></div>`);
    lateFile(file, has).then(() => { if (here()) renderApp(); }).catch(() => { if (here()) root.innerHTML = page(title, "", `<div class="setup-card"><h3>This page is not on this tablet yet</h3><p class="lead">Connect to Wi-Fi once. The app then keeps it for offline use.</p>${btn("Try again", "renderApp()", "btn-launch")}</div>`); });
  };
}
let gymFrom = "";
window.openGym = function(uid){ gymFrom = uid || ""; quiz = null; if (window.AIIA_GYM) window.AIIA_GYM.reset(); window.openDoor("maths_gym"); };
lateDoor("maths_gym", "♾️ Endless maths", "maths-gen.js", () => !!window.AIIA_GYM, root => window.AIIA_GYM.render(root, gymFrom));
lateDoor("library", "📚 My school books", "pages.js", () => !!window.AIIA_PAGES, root => window.AIIA_PAGES.library(root));
lateDoor("stories", "📖 Stories", "pages.js", () => !!window.AIIA_PAGES, root => window.AIIA_PAGES.stories(root));
lateDoor("trends", "📈 Progress over time", "pages.js", () => !!window.AIIA_PAGES, root => window.AIIA_PAGES.trends(root));

// --- family challenge of the day: everybody does one small task, then the day counts for the family
const famHas = (s, d) => (s.famDays || []).includes(d), famStars = () => (state.students[0].famDays || []).filter(d => state.students.every(s => famHas(s, d))).length;
lateDoor("family_day", "🤝 Family challenge", "pages.js", () => !!window.AIIA_PAGES, root => window.AIIA_PAGES.family(root));

// --- safety net: a reminder for the backup, a list of errors, a text for a report
const backupAge = () => state.lastBackupAt ? Math.floor((Date.now() - state.lastBackupAt) / DAY_MS) : null;
function backupDue(){ const linked = !!(state.settings.sheetsUrl || "").trim(), used = state.students.some(s => Number(s.total || 0) >= 20), a = backupAge(); return used && (a === null || a >= (linked ? 30 : 7)); }
function reportText(note){
  const e = (state.errs || []).slice(-6), idx = readIndex(), files = v9Catalog ? packFiles(v9Catalog) : [];
  return ["AIIA FORCE problem report", "Version: " + window.AIIA_CONFIG.version + ", lessons " + ((v9Catalog || {}).catalog_version || "-"), "Date: " + todayStr(), "Tablet: " + navigator.userAgent, "Screen: " + window.innerWidth + " x " + window.innerHeight + ", " + (window.navigator.standalone || (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ? "app" : "browser") + ", " + (navigator.onLine ? "online" : "offline"),
    "Files on the tablet: " + files.filter(f => idx[f.file] === f.sha).length + " of " + files.length, "Cloud: " + ((state.settings.sheetsUrl || "").trim() ? (state.syncError ? "error: " + state.syncError : "connected") : "not used"), "What happened: " + (note || "(please describe)")].concat(e.length ? ["Errors:"].concat(e.map(x => "- " + new Date(x.t).toISOString().slice(0, 16).replace("T", " ") + " " + x.m + " (" + x.s + ")")) : ["Errors: none noticed"]).join("\n");
}
window.copyReport = function(){ const t = reportText(val("repNote").trim()), done = () => showToast("Copied. Paste it to Claude or Gemini.", "#059669"); (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t) : Promise.reject()).then(done).catch(() => fallbackCopy(t)); };
function safetyAdmin(){
  const a = backupAge(), n = (state.errs || []).length;
  return adm("safety", "🛟 Safety net" + (backupDue() ? " (a backup is due)" : ""), `<p style="margin-top:0">Last backup file: <strong>${a === null ? "never" : a === 0 ? "today" : plural(a, "day") + " ago"}</strong>. A tablet can break or get lost. Save a file once a week and keep it in your Google Drive.</p>${btn("💾 Save a backup file now", "exportBackupJson();renderApp()", "opt-btn active")}
    <h4 style="margin:16px 0 6px">Something does not work?</h4><p class="muted" style="margin-top:0">Write what happened. The text contains no names, no PINs and no answers of the children. ${n ? plural(n, "error") + " noticed on this tablet." : "No errors were noticed on this tablet."}</p><textarea class="text-input" id="repNote" rows="2" style="width:100%;box-sizing:border-box;font:inherit" placeholder="Example: The picture in the leaf lesson is missing"></textarea><div class="opt-row" style="margin-top:8px">${btn("📋 Copy the report", "copyReport()", "opt-btn active")}${n ? btn("Clear the errors", "state.errs=[];saveState();renderApp()") : ""}</div>`);
}
// --- N. TERM PAPERS --------------------------------------------------------
// A paper to print or to read, made from the lessons of one subject and one term. Every time with other questions, and always with the answers.
// question: [text, model answer, number of writing lines, answer options, the same question in Sinhala, picture or table]
let paperTerm = 0;
window.setPaperTerm = function(t){ paperTerm = t; renderApp(); };
const onPapers = () => curScreen() === "door_stage" && currentDoor === "written_papers";
function termPaperCard(st){
  if (!v9Catalog) { ensureCatalog().then(() => { if (onPapers() && !activePaperObj) renderApp(); }).catch(() => {}); return `<div class="setup-card"><p class="muted" style="margin:0">The list of lessons is loading.</p></div>`; }
  const terms = [1, 2, 3].filter(t => (t <= termNow() || state.settings.showLater) && packList(st.grade, t).length); if (!terms.length) return ""; const got = p => { const k = v9Packs[p.pack_id]; return k ? k.units.filter(u => isRead(st, u)).length : 0; };
  if (packList(st.grade).some(p => !v9Packs[p.pack_id] && !v9Fail[p.pack_id])) ensureGrade(st.grade).then(() => { if (onPapers() && !activePaperObj) renderApp(); }).catch(() => {});
  const T = terms.includes(paperTerm) ? paperTerm : terms.includes(termNow()) ? termNow() : terms[0];
  return `<div class="setup-card"><h3 style="margin-top:0">🖨️ Term papers from your lessons</h3><p class="lead">Choose a subject. You get a new paper every time, with all answers.${readFirst() ? " The questions come from the lessons that you have read (at least three)." : ""}</p>
    <div class="opt-row" style="margin-bottom:12px">${terms.map(t => btn("Term " + t + (t === termNow() ? " • now" : ""), `setPaperTerm(${t})`, "opt-btn " + (t === T ? "active" : ""))).join("")}</div>
    <div class="compact-stack">${packList(st.grade, T).map(p => `<button class="compact-exam-card" ${readFirst() && got(p) < Math.min(3, p.units) ? "disabled" : ""} onclick="openTermPaper('${p.pack_id}')"><strong>${p.icon} ${esc(p.exam_medium === "si" ? p.subject_si : p.subject)}</strong><span>${readFirst() ? `${got(p)} of ${plural(p.units, "lesson")} read` : plural(p.units, "lesson")} • about 45 minutes</span></button>`).join("")}</div></div>`;
}
// the paper itself is made in pages.js, which is loaded with the first paper
window.openTermPaper = function(id){
  const p = ((v9Catalog || {}).packs || []).find(x => x.pack_id === id); if (!p) return;
  playSfx("pop"); Promise.all([ensurePack(p), ensureLexicon().catch(() => null), lateFile("pages.js", () => !!window.AIIA_PAGES)]).then(([pack]) => { if (!onPapers()) return; if (!pack) { showToast("This lesson package is not on the tablet yet. Connect to the internet once.", "#B45309"); return; } activePaperObj = window.AIIA_PAGES.makeTermPaper(pack, me()); paperAnswers = false; renderApp(); window.scrollTo(0, 0); }).catch(() => showToast("Connect to Wi-Fi once. Then the papers also work offline.", "#B45309"));
};
