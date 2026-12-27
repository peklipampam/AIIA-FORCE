'use strict';
// =========================================================================
// AIIA FORCE v9.3.0 — FOCUS GAMES
// Sixteen short attention games for one to eight players on one tablet: the four children and guests.
// Guests exist only here. They have no lessons and no PIN, and their results stay on this tablet.
// This file is loaded when somebody opens the door for the first time. It works without internet.
// How it is built: S holds the session, GAMES holds the games. While a game is live, only this file draws.
// =========================================================================
(() => {
const MAX_PLAYERS = 8, GUEST_COLORS = ["#EC4899", "#14B8A6", "#F97316", "#84CC16", "#06B6D4", "#A855F7", "#EAB308", "#EF4444"];
const now = () => Date.now(), rnd = n => Math.floor(Math.random() * n), range = n => Array.from({ length: n }, (_, i) => i), pick = a => a[rnd(a.length)], sample = (a, n) => mixed(a).slice(0, n);
const showSi = () => state.settings.bilingualSinhala !== false && !(activeUserIdx >= 0 && activeUserIdx < 4 && !siOn(state.students[activeUserIdx]));
const si = t => showSi() && t ? `<div class="fg-si">${esc(t)}</div>` : "";
const one = v => Math.round(v * 10) / 10;

// ---------- who plays ----------
const guestList = () => (Array.isArray(state.guests) ? state.guests : []).filter(g => g && typeof g.id === "string" && typeof g.name === "string").slice(0, 12);
const people = () => state.students.map((s, i) => ({ id: s.id, name: s.name, color: s.color, grade: s.grade, idx: i })).concat(guestList().map(g => ({ id: g.id, name: g.name, color: g.color || GUEST_COLORS[0], guest: true })));
const person = id => people().find(p => p.id === id);
const S = { view: "list", who: null, g: null, lvl: "", kind: "", mode: "turn", runs: [], res: {}, turn: 0, live: false, count: 0, cup: null, add: false, edit: false, fresh: {}, timers: [], owner: null };
function team(){
  const owner = activeUserIdx >= 0 && activeUserIdx < 4 ? activeUserIdx : -1;
  if (S.owner !== owner || !S.who) { S.owner = owner; S.view = "list"; S.cup = null; S.who = owner >= 0 ? [state.students[owner].id] : Array.isArray(state.gameWho) && state.gameWho.length ? state.gameWho.slice() : state.students.map(s => s.id); }
  S.who = S.who.filter(person).slice(0, MAX_PLAYERS); if (!S.who.length) S.who = [state.students[Math.max(0, owner)].id];
  return S.who.map(person);
}

// ---------- results ----------
const recKey = (g, lvl, kind) => (g.low ? "t_" : "s_") + g.id + "_" + lvl + (kind && g.kinds && kind !== g.kinds[0].id ? "_" + kind : "");
const store = p => p.guest ? (state.guests || []).find(g => g.id === p.id) : state.students[p.idx];
const focusOf = p => { const o = store(p); return o && o.focus && typeof o.focus === "object" ? o.focus : {}; };
const bestOf = (p, key) => { const v = (focusOf(p).b || {})[key]; return typeof v === "number" ? v : null; };
const lastOf = (p, key) => ((focusOf(p).h || {})[key] || []).filter(x => Array.isArray(x)).map(x => Number(x[1]));
function record(p, key, val){
  const o = store(p); if (!o) return {};
  const f = o.focus = Object.assign({ b: {}, h: {}, n: 0 }, o.focus), low = key.startsWith("t_"), old = typeof f.b[key] === "number" ? f.b[key] : null, better = old === null || (low ? val < old : val > old);
  if (better) f.b[key] = val;
  f.h[key] = (f.h[key] || []).concat([[now(), val]]).slice(-8); f.n = Number(f.n || 0) + 1;
  const keys = Object.keys(f.h); if (keys.length > 40) { keys.sort((a, b) => f.h[a].slice(-1)[0][0] - f.h[b].slice(-1)[0][0]); delete f.h[keys[0]]; }
  if (!p.guest) o.updatedAt = now();
  return { old, better: better && old !== null, first: old === null };
}
const say1 = (n, word) => n + " " + (n === 1 ? word : word + "s");
function show(g, v, shared){ if (v === null || v === undefined) return "not finished"; if (shared && g.sharedUnit) return say1(v, g.sharedUnit); return g.unit === "s" ? v.toFixed(1) + " s" : g.unit === "ms" ? v + " ms" : g.unit === "try" ? v + (v === 1 ? " try" : " tries") : say1(v, g.unit); }
function goalsOf(g, lvl, kind){ const L = g.levels.find(l => l.id === lvl), K = (g.kinds || []).find(k => k.id === kind), f = K && K.f ? K.f : 1; return L.m.map(m => g.unit === "s" || g.unit === "ms" ? Math.round(m * f) : g.low ? Math.ceil(m * f) : Math.max(1, Math.floor(m * f))); }
function medal(g, lvl, kind, v){ if (v === null) return ""; const i = goalsOf(g, lvl, kind).findIndex(m => g.low ? v <= m : v >= m); return ["🥇", "🥈", "🥉"][i] || ""; }

// ---------- minutes of games a day (set in Admin) ----------
const perDay = () => { const m = Number(state.settings.gameMin); return Number.isFinite(m) && m >= 0 ? m : 30; };
const use = () => state.gameUse && state.gameUse.d === todayStr() ? state.gameUse : { d: todayStr(), s: 0, x: 0 };
const minutesLeft = () => perDay() ? Math.max(0, Math.ceil(perDay() + Number(use().x || 0) - Number(use().s || 0) / 60)) : Infinity;
function addUse(sec){ const u = use(); state.gameUse = { d: u.d, s: Math.round(Number(u.s || 0) + Math.min(900, Math.max(0, sec))), x: Number(u.x || 0) }; }

// ---------- timers that always stop with the game ----------
const later = (fn, ms) => { const t = setTimeout(fn, ms); S.timers.push(() => clearTimeout(t)); return t; };
const every = (fn, ms) => { const t = setInterval(fn, ms); S.timers.push(() => clearInterval(t)); return t; };
const stopTimers = () => { S.timers.forEach(f => f()); S.timers = []; };

// ---------- small drawing helpers ----------
const $ = id => document.getElementById(id);
const area = r => $("fgA" + r.b);
const info = (r, html) => { const e = $("fgI" + r.b); if (e) e.innerHTML = html; };
const cell = (i, txt, cls, style, label) => `<button type="button" class="fg-cell ${cls || ""}" data-i="${i}"${style ? ` style="${style}"` : ""}${label ? ` aria-label="${esc(label)}"` : ""}>${txt}</button>`;
const grid = (n, m, cells, cls) => `<div class="fg-grid ${cls || ""}" data-n="${n}" data-m="${m}" style="grid-template-columns:repeat(${n},minmax(0,1fr));grid-template-rows:repeat(${m},minmax(0,1fr))">${cells.join("")}</div>`;
// The board is as large as the free space allows, on a phone as well as in a quarter of a tablet
function fit(r){
  const a = area(r); if (!a) return; const g = a.querySelector(".fg-grid"); const W = a.clientWidth - 8, H = a.clientHeight - 8; a.style.setProperty("--w", W + "px"); a.style.setProperty("--h", H + "px"); a.style.setProperty("--q", Math.min(W, H) + "px");
  if (!g) return; const n = Number(g.dataset.n), m = Number(g.dataset.m), top = a.querySelector(".fg-top"), h = H - (top ? top.offsetHeight + 8 : 0), w = Math.max(120, Math.min(W, h * n / m, 760)); g.style.width = w + "px"; g.style.height = w * m / n + "px"; g.style.setProperty("--c1", w / n + "px"); g.style.gap = Math.max(3, Math.round(w / n * 0.06)) + "px";
}
const put = (r, html) => { const a = area(r); if (a) { a.innerHTML = html; fit(r); } };
const cellEl = (r, i) => { const a = area(r); return a && a.querySelector ? a.querySelector(`[data-i="${i}"]`) : null; };
const blink = (el, cls, ms) => { if (!el || !el.classList) return; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms || 260); };
const good = k => playTone(520 + Math.min(18, k || 0) * 26, 0.07, "sine", 0.12);
const bad = el => { playSfx("no"); haptic(35); blink(el, "bad", 320); };
const spent = r => (now() - r.t0) / 1000;

// ---------- the games ----------
const INKS = [["Red", "රතු", "#F87171"], ["Blue", "නිල්", "#60A5FA"], ["Green", "කොළ", "#4ADE80"], ["Yellow", "කහ", "#FACC15"], ["Purple", "දම්", "#C084FC"], ["Orange", "තැඹිලි", "#FB923C"]];
const PADS = [["#EF4444", "▲"], ["#3B82F6", "●"], ["#22C55E", "■"], ["#EAB308", "★"], ["#A855F7", "◆"], ["#F97316", "♥"], ["#06B6D4", "✚"], ["#EC4899", "☾"], ["#64748B", "♪"]], TONES = [262, 330, 392, 523, 294, 349, 440, 494, 587];
const TWINS = [["6", "9"], ["b", "d"], ["p", "q"], ["O", "Q"], ["M", "N"], ["E", "F"], ["C", "G"], ["8", "3"], ["5", "S"], ["2", "Z"], ["7", "1"], ["V", "Y"], ["ව", "ච"], ["එ", "ඵ"], ["බ", "ඛ"], ["හ", "භ"], ["🙂", "🙃"], ["🕐", "🕑"], ["⬅️", "➡️"], ["🌕", "🌖"], ["🐶", "🐺"], ["🍏", "🍎"], ["😀", "😃"], ["☂️", "☔"]];
const ANIMALS = "lion tiger elephant monkey parrot cow goat horse dog cat rabbit deer crocodile turtle snake frog whale dolphin shark bee ant butterfly peacock owl duck".split(" "), THINGS = "table pencil school river mountain bicycle umbrella window mango rice kettle ladder lorry temple pillow bridge candle button carpet garden rocket basket mirror hammer spoon".split(" ");
const PICS = "🐘 🦁 🐬 🦋 🌻 🍍 🚲 ✈️ ⛵ 🏏 🎈 🌙 🐢 🦜 🍌 🥥 🚌 ⏰ 🌈 🔭 🎁 🐝 🍉 🚀 🎻 🧩 🦉 🐙".split(" ");
const WORDS = "sun=හිරු|moon=සඳ|star=තරුව|tree=ගස|flower=මල|river=ගඟ|sea=මුහුද|rain=වැස්ස|bird=කුරුල්ලා|fish=මාළුවා|cow=එළදෙන|dog=බල්ලා|book=පොත|school=පාසල|teacher=ගුරුවරයා|friend=මිතුරා|house=ගෙය|door=දොර|water=වතුර|rice=බත්|milk=කිරි|hand=අත|eye=ඇස|head=හිස|road=පාර|night=රාත්‍රිය|day=දවස|mother=අම්මා|father=තාත්තා|brother=සහෝදරයා|sister=සහෝදරියා|leaf=කොළය|stone=ගල|sky=අහස|fire=ගින්දර|clock=ඔරලෝසුව".split("|").map(x => x.split("="));
const SPELL = WORDS.concat("garden=වත්ත|window=ජනේලය|monkey=වඳුරා|animal=සත්ත්වයා|orange=දොඩම්|planet=ග්‍රහලෝකය|doctor=වෛද්‍යවරයා|market=වෙළඳපොළ|bridge=පාලම|rabbit=හාවා|pencil=පැන්සල|island=දිවයින|forest=කැලය|silver=රිදී|letter=ලිපිය|bottle=බෝතලය|basket=කූඩය|camera=කැමරාව|farmer=ගොවියා|spider=මකුළුවා|turtle=කැස්බෑවා|parrot=ගිරවා|family=පවුල|number=අංකය|yellow=කහ|purple=දම්|village=ගම|kitchen=කුස්සිය|weather=කාලගුණය|picture=පින්තූරය|science=විද්‍යාව|history=ඉතිහාසය|morning=උදේ|evening=සවස|holiday=නිවාඩුව|country=රට|student=ශිෂ්‍යයා|journey=ගමන|library=පුස්තකාලය|hundred=සියය|coconut=පොල් ගෙඩිය|elephant=අලියා|mountain=කන්ද|hospital=රෝහල|computer=පරිගණකය|umbrella=කුඩය|children=ළමයි|football=පාපන්දු|question=ප්‍රශ්නය|language=භාෂාව|medicine=බෙහෙත|festival=උත්සවය|champion=ශූරයා|treasure=නිධානය|crocodile=කිඹුලා|butterfly=සමනලයා|telephone=දුරකථනය|knowledge=දැනුම|beautiful=ලස්සන|chocolate=චොකලට්|astronaut=ගගනගාමියා|vegetable=එළවළු|pineapple=අන්නාසි|sunflower=සූරියකාන්ත මල|newspaper=පුවත්පත|lightning=අකුණ|breakfast=උදේ ආහාරය|dictionary=ශබ්දකෝෂය|basketball=පැසිපන්දු".split("|").map(x => x.split("=")));
const LIVING = ANIMALS.concat("child teacher farmer flower tree grass mushroom coral".split(" ")), LIFELESS = THINGS.filter(x => !["mango", "rice", "garden", "river"].includes(x));
const OPPOSITES = "hot=cold|big=small|day=night|up=down|open=close|fast=slow|wet=dry|full=empty|happy=sad|early=late|light=dark|strong=weak|high=low|long=short|clean=dirty|brave=afraid|near=far|rich=poor|true=false|always=never|begin=end|buy=sell|give=take|hard=soft".split("|").map(x => x.split("="));

// tap in order: numbers, letters, tables, two colours, or numbers and letters in turn
function chain(kind, n, table){
  const N = n * n, L = i => String.fromCharCode(65 + i);
  if (kind === "trail") return range(Math.floor(N / 2)).flatMap(i => [{ t: String(i + 1) }, { t: L(i) }]);
  if (kind === "down") return range(N).map(i => ({ t: String(N - i) }));
  if (kind === "abc") return range(N).map(i => ({ t: i < 26 ? L(i) : String(i - 25) }));
  if (kind === "tab") return range(N).map(i => ({ t: String((i + 1) * table) }));
  if (kind === "two") { const red = Math.ceil(N / 2), blue = N - red; return range(red).flatMap(i => i < blue ? [{ t: String(i + 1), c: "red" }, { t: String(blue - i), c: "blue" }] : [{ t: String(i + 1), c: "red" }]); }
  return range(N).map(i => ({ t: String(i + 1) }));
}
const inOrder = {
  low: true, unit: "s", same: true,
  make(r){ r.n = r.L.n; r.items = chain(S.g.id === "trail" ? "trail" : S.kind, r.n, S.table); r.pos = mixed(range(r.n * r.n)); r.next = 0; r.err = 0; },
  start(r){ this.draw(r); },
  head(r){ const t = r.items[r.next]; info(r, t ? `Find <b class="fg-next ${t.c || ""}">${t.t}</b>${r.err ? ` <small>+${r.err} s</small>` : ""}` : ""); },
  draw(r){ put(r, grid(r.n, r.n, r.pos.map((k, i) => k < r.items.length ? cell(i, r.items[k].t, (r.items[k].c || "") + (k < r.next ? " off" : "") + (r.items[k].t.length > 3 ? " long vlong" : r.items[k].t.length > 2 ? " long" : ""), "", (r.items[k].c || "") + " " + r.items[k].t) : `<span class="fg-cell star">★</span>`))); this.head(r); },
  tap(r, i, el){
    const k = r.pos[i]; if (k < r.next || k >= r.items.length) return;
    if (k !== r.next) { r.err++; bad(el); this.head(r); return; }
    r.next++; good(r.next); if (el && el.classList) el.classList.add("off");
    if (r.next === r.items.length) { finish(r, one(spent(r) + r.err)); return; }
    if (S.kind === "move" && S.g.id === "hunt") { const free = r.pos.map((x, j) => x >= r.next ? j : -1).filter(j => j >= 0), vals = mixed(free.map(j => r.pos[j])); free.forEach((j, q) => { r.pos[j] = vals[q]; }); this.draw(r); } else this.head(r);
  },
  left(r){ return r.next + " of " + r.items.length; }
};
// numbers for "Small to large": all different, sorted by size
function sorted(kind, k){
  const seen = new Set(), base = 100 * (10 + rnd(80)); let guard = 0;
  while (seen.size < k && guard++ < 4000) seen.add(kind === "neg" ? rnd(41) - 20 : kind === "dec" ? (rnd(2) ? 10 * (1 + rnd(49)) : 1 + rnd(499)) : kind === "big" ? (rnd(2) ? base + rnd(1000) : 100 + rnd(9899)) : 1 + rnd(99));
  return Array.from(seen).sort((a, b) => a - b).map(v => ({ v, t: kind === "dec" ? (v % 10 ? (v / 100).toFixed(2) : (v / 100).toFixed(1)) : String(v).replace("-", "−") }));
}
// one task of "Left or right": what is shown, the two buttons and the right side (0 left, 1 right)
function sideTask(kind){
  const w = rnd(2);
  if (kind === "even") { const n = 2 * (1 + rnd(49)) - w; return { rule: "Even or odd?", show: String(n), keys: ["Even", "Odd"], w: n % 2 }; }
  if (kind === "half") { const n = w ? 51 + rnd(49) : 1 + rnd(49); return { rule: "Below or above 50?", show: String(n), keys: ["Below", "Above"], w }; }
  if (kind === "live") return { rule: "Living or not?", show: pick(w ? LIFELESS : LIVING), keys: ["Living", "Not living"], w };
  if (kind === "vowel") return { rule: "Vowel or consonant?", show: pick((w ? "BCDFGHJKLMNPQRSTVWXYZ" : "AEIOU").split("")), keys: ["Vowel", "Consonant"], w };
  const out = Math.random() < 0.6 ? 1 - w : w, a = x => x ? "&gt;" : "&lt;"; return { rule: "Look at the middle arrow", show: a(out) + a(out) + `<b>${a(w)}</b>` + a(out) + a(out), keys: ["⬅", "➡"], w, arrow: true };
}
// games against the clock
const clockGame = o => Object.assign({ low: false, unit: "point", same: true, timed: true, left(r){ return say1(r.score, "point"); }, add(r, n){ r.score = Math.max(0, r.score + n); info(r, `<b>${r.score}</b>`); } }, o);

const GAMES = [
  Object.assign({ id: "hunt", ic: "🔢", c: "#2563EB", name: "Number hunt", sub: "Tap 1 to 25 in order", siName: "අංක සොයමු",
    how: "Tap the numbers in order: 1, 2, 3 and so on. How many seconds do you need? A wrong tap costs one second.", siHow: "1, 2, 3 ... පිළිවෙළට ඉක්මනින් ඔබන්න. වැරදුණොත් තත්පරයක් එකතු වේ.", tip: "Keep your eyes on the middle square. Find the numbers with the corner of your eye.",
    levels: [{ id: "9", t: "1 to 9", n: 3, m: [6, 9, 14] }, { id: "16", t: "1 to 16", n: 4, m: [15, 22, 32] }, { id: "25", t: "1 to 25", n: 5, m: [30, 45, 60], std: true }, { id: "36", t: "1 to 36", n: 6, m: [55, 75, 100] }],
    kinds: [{ id: "up", t: "Count up" }, { id: "down", t: "Count down", f: 1.15 }, { id: "abc", t: "A, B, C", f: 1.25 }, { id: "tab", t: "Times table", f: 1.6 }, { id: "two", t: "Two colours", f: 2.2 }, { id: "move", t: "Moving numbers", f: 2 }],
    kindNote: { abc: "A to Z in order. On the largest board 1 to 10 follow after Z.", tab: "Count in steps, for example 7, 14, 21. The app chooses the table.", two: "Red goes up, blue goes down, in turn: red 1, highest blue, red 2, next blue ...", move: "The numbers change their places after every right tap." } }, inOrder),
  Object.assign({ id: "trail", ic: "🔀", c: "#7C3AED", name: "Switch trail", sub: "1, A, 2, B, 3, C ...", siName: "අංක සහ අකුරු මාරුව",
    how: "Tap a number, then a letter, then the next number: 1, A, 2, B, 3, C. A wrong tap costs one second.", siHow: "අංකයක්, ඊළඟට අකුරක්: 1, A, 2, B, 3, C ... පිළිවෙළට ඔබන්න.", tip: "Say it quietly: one, A, two, B.",
    levels: [{ id: "8", t: "Up to 4 D", n: 3, m: [8, 12, 18] }, { id: "16", t: "Up to 8 H", n: 4, m: [22, 32, 46], std: true }, { id: "24", t: "Up to 12 L", n: 5, m: [40, 56, 78] }, { id: "36", t: "Up to 18 R", n: 6, m: [75, 100, 135] }] }, inOrder),
  { id: "lights", ic: "🚦", c: "#DC2626", name: "Copy the lights", sub: "Watch, remember, repeat", siName: "එළි අනුකරණය", unit: "light", low: false,
    how: "Watch the lights and tap them in the same order. One more light is added every time. You have two lives.", siHow: "දැල්වෙන එළි බලා, එම පිළිවෙළට ම ඔබන්න. සෑම වරක ම එක එළියක් වැඩි වේ.", tip: "Give the lights names, such as red, blue, blue, green.",
    levels: [{ id: "4", t: "4 lights", n: 2, p: 4, m: [9, 7, 5], std: true }, { id: "6", t: "6 lights", n: 3, p: 6, m: [8, 6, 4] }, { id: "9", t: "9 lights", n: 3, p: 9, m: [8, 6, 4] }],
    make(r){ r.seq = []; r.at = 0; r.lives = 2; r.best = 0; r.wait = true; },
    start(r){ put(r, grid(r.L.n, r.L.p / r.L.n, range(r.L.p).map(i => cell(i, PADS[i][1], "pad", `--p:${PADS[i][0]}`, "light " + (i + 1))))); this.more(r); this.more(r); this.play(r); },
    more(r){ let k = rnd(r.L.p); if (r.seq.length > 1 && r.seq.slice(-2).every(x => x === k)) k = (k + 1) % r.L.p; r.seq.push(k); },
    lamp(r, k, ms){ blink(cellEl(r, k), "lit", ms); playTone(TONES[k], ms / 1000, "triangle", 0.16); },
    play(r){ r.wait = true; r.at = 0; info(r, `👀 Watch <small>${"❤️".repeat(r.lives)}</small>`); const on = Math.max(240, 600 - r.seq.length * 24), step = on + 170; r.seq.forEach((k, j) => later(() => this.lamp(r, k, on), 500 + j * step)); later(() => { r.wait = false; info(r, `👆 Your turn <small>${"❤️".repeat(r.lives)}</small>`); }, 480 + r.seq.length * step); },
    tap(r, i, el){
      if (r.wait) return; this.lamp(r, i, 170);
      if (i === r.seq[r.at]) { if (++r.at < r.seq.length) return; r.best = r.seq.length; r.wait = true; info(r, `✅ <b>${r.best}</b>`); this.more(r); later(() => this.play(r), 750); return; }
      r.lives--; r.wait = true; bad(el); if (!r.lives) { info(r, "Game over"); later(() => finish(r, r.best), 800); } else { info(r, "Watch again"); later(() => this.play(r), 900); }
    }, left(r){ return say1(r.best, "light"); } },
  { id: "squares", ic: "🟦", c: "#0891B2", name: "Remember the squares", sub: "Look, then tap the same ones", siName: "කොටු මතක තබමු", unit: "square", low: false,
    how: "Some squares light up for a moment. Then tap the same squares. You have three lives.", siHow: "මොහොතකට දැල්වෙන කොටු මතක තබාගෙන, ඒවා ම ඔබන්න.", tip: "Look for a shape, such as an L or a cross.",
    levels: [{ id: "norm", t: "Normal", ms: 900, per: 230, m: [9, 7, 5], std: true }, { id: "quick", t: "Quick look", ms: 450, per: 130, m: [8, 6, 4] }],
    make(r){ r.k = 3; r.best = 0; r.lives = 3; r.set = new Set(); r.got = new Set(); r.wait = true; },
    start(r){ this.deal(r); },
    deal(r){ r.n = r.k <= 4 ? 3 : r.k <= 7 ? 4 : r.k <= 11 ? 5 : 6; r.set = new Set(sample(range(r.n * r.n), Math.min(r.k, 20))); r.got = new Set(); r.wait = true; this.draw(r, true); info(r, `👀 <b>${r.set.size}</b> squares <small>${"❤️".repeat(r.lives)}</small>`); later(() => { r.wait = false; this.draw(r, false); info(r, `👆 Tap ${r.set.size} <small>${"❤️".repeat(r.lives)}</small>`); }, r.L.ms + r.k * r.L.per); },
    draw(r, open){ put(r, grid(r.n, r.n, range(r.n * r.n).map(i => cell(i, "", (open && r.set.has(i)) || r.got.has(i) ? "lit sq" : "sq", "", "square " + (i + 1))))); },
    tap(r, i, el){
      if (r.wait || r.got.has(i)) return;
      if (r.set.has(i)) { r.got.add(i); good(r.got.size * 2); if (el) el.classList.add("lit"); if (r.got.size < r.set.size) return; r.best = Math.max(r.best, r.set.size); r.k++; r.wait = true; info(r, `✅ <b>${r.best}</b>`); later(() => this.deal(r), 700); return; }
      r.lives--; r.wait = true; this.draw(r, true); bad(cellEl(r, i)); info(r, r.lives ? "Look: these were right" : "Game over"); later(() => r.lives ? this.deal(r) : finish(r, r.best), 1200);
    }, left(r){ return say1(r.best, "square"); } },
  { id: "pairs", ic: "🃏", c: "#D97706", name: "Pairs", sub: "Find two cards that belong together", siName: "ජෝඩු සොයමු", unit: "try", low: true, table: true, sharedUnit: "pair",
    how: "Turn over two cards. If they belong together, you keep them. With more players you take turns on one board, and a pair gives you another turn.", siHow: "කාඩ්පත් දෙකක් හරවන්න. ජෝඩුවක් නම් එය ඔබට. ක්‍රීඩකයෝ වාරයෙන් වාරය හරවති.", tip: "Turn over the card you do not know first.",
    levels: [{ id: "6", t: "6 pairs", n: 3, k: 4, m: [8, 10, 13] }, { id: "8", t: "8 pairs", n: 4, k: 4, m: [11, 14, 18], std: true }, { id: "10", t: "10 pairs", n: 4, k: 5, m: [14, 18, 23] }, { id: "12", t: "12 pairs", n: 4, k: 6, m: [17, 22, 28] }, { id: "15", t: "15 pairs", n: 5, k: 6, m: [22, 28, 36] }],
    kinds: [{ id: "pic", t: "Pictures" }, { id: "word", t: "English and Sinhala", f: 1.15 }, { id: "opp", t: "Opposites", f: 1.15 }, { id: "sum", t: "Sums", f: 1.2 }],
    cards(kind, n){
      if (kind === "word") return sample(WORDS, n); if (kind === "opp") return sample(OPPOSITES, n);
      if (kind === "sum") { const used = new Set(), out = []; while (out.length < n) { const a = 2 + rnd(8), b = 3 + rnd(7), v = a * b; if (!used.has(v)) { used.add(v); out.push([a + " × " + b, String(v)]); } } return out; }
      return sample(PICS, n).map(x => [x, x]);
    },
    make(r){ const n = Number(r.L.id); r.cards = mixed(this.cards(S.kind, n).flatMap((c, k) => [{ k, t: c[0] }, { k, t: c[1] }])); r.open = []; r.found = {}; r.tries = 0; r.at = 0; r.pts = {}; S.who.forEach(id => { r.pts[id] = 0; }); r.wait = false; },
    start(r){ this.draw(r); },
    // a tall phone gets more rows, a wide tablet more columns
    draw(r){ const N = r.cards.length, a = area(r), wide = a && a.clientWidth > a.clientHeight, n = wide ? r.L.k : r.L.n, up = i => r.open.includes(i) || r.found[r.cards[i].k] !== undefined;
      put(r, grid(n, N / n, r.cards.map((c, i) => cell(i, up(i) ? `<span>${esc(c.t)}</span>` : "", "card " + (S.kind === "pic" ? "pic " : "") + (up(i) ? "up" : "") + (r.found[c.k] !== undefined ? " got" : ""), r.found[c.k] ? `--p:${person(r.found[c.k]).color}` : "", up(i) ? c.t : "closed card")))); this.head(r); },
    head(r){ const ps = S.who.map(person); if (ps.length === 1) { info(r, `<b>${r.tries}</b> ${r.tries === 1 ? "try" : "tries"}`); return; } info(r, ps.map((p, i) => `<span class="fg-chip ${i === r.at % ps.length ? "on" : ""}" style="--p:${p.color}">${esc(p.name)} ${r.pts[p.id]}</span>`).join("")); },
    tap(r, i){
      if (r.wait || r.open.includes(i) || r.found[r.cards[i].k] !== undefined) return; r.open.push(i); playSfx("tap");
      if (r.open.length < 2) { this.draw(r); return; }
      r.tries++; const [a, b] = r.open, id = S.who[r.at % S.who.length];
      if (r.cards[a].k === r.cards[b].k) { r.found[r.cards[a].k] = id; r.pts[id]++; r.open = []; playSfx("ok"); this.draw(r); if (Object.keys(r.found).length * 2 === r.cards.length) finish(r, S.who.length === 1 ? r.tries : r.pts); return; }
      r.wait = true; this.draw(r); r.open.forEach(x => blink(cellEl(r, x), "bad", 500)); later(() => { r.open = []; r.wait = false; if (S.who.length > 1) r.at++; this.draw(r); }, 1100);
    }, left(r){ return say1(Object.keys(r.found).length, "pair"); } },
  clockGame({ id: "stroop", ic: "🎨", c: "#DB2777", name: "Colour trap", sub: "Tap the ink, not the word", siName: "වර්ණ උගුල", sec: 30,
    how: "A colour word is written in a different colour. Tap the colour of the ink. A wrong tap costs one point.", siHow: "වචනය නොව, එය ලියා ඇති පාට තෝරන්න.", tip: "Do not read the word. Look at one letter only.",
    levels: [{ id: "four", t: "4 colours", k: 4, m: [28, 21, 14], std: true }, { id: "six", t: "6 colours", k: 6, m: [22, 17, 11] }, { id: "turn", t: "Changing rule", k: 4, sw: true, m: [22, 16, 10] }], kinds: [{ id: "en", t: "English words" }, { id: "si", t: "සිංහල වචන" }],
    kindNote: {}, make(r){ r.score = 0; }, start(r){ this.next(r); },
    next(r){ const k = r.L.k, old = r.ink; do r.ink = rnd(k); while (r.ink === old); r.word = Math.random() < 0.15 ? r.ink : (r.ink + 1 + rnd(k - 1)) % k; r.rule = r.L.sw && Math.random() < 0.45 ? "word" : "ink"; this.draw(r); },
    draw(r){ const L = S.kind === "si" ? 1 : 0; put(r, `<div class="fg-stroop"><div class="fg-rule ${r.rule}">${r.rule === "ink" ? (L ? "🎨 පාට" : "🎨 The INK") : (L ? "📖 වචනය" : "📖 The WORD")}</div><div class="fg-word" style="color:${INKS[r.ink][2]}">${INKS[r.word][L]}</div><div class="fg-keys" style="grid-template-columns:repeat(${r.L.k === 6 ? 3 : 2},minmax(0,1fr))">${range(r.L.k).map(i => cell(i, INKS[i][L], "key")).join("")}</div></div>`); },
    tap(r, i, el){ if (i === (r.rule === "ink" ? r.ink : r.word)) { good(r.score); this.add(r, 1); } else { bad(el); this.add(r, -1); } this.next(r); } }),
  clockGame({ id: "odd", ic: "🔎", c: "#059669", name: "Find the odd one", sub: "One of them is different", siName: "වෙනස් එක සොයමු", sec: 45,
    how: "One sign is different. Tap it. The board grows. A wrong tap costs two seconds.", siHow: "අනෙක් ඒවාට වඩා වෙනස් එක ඔබන්න.", tip: "Look at the whole board first, then row by row.",
    levels: [{ id: "norm", t: "45 seconds", m: [20, 15, 10], std: true }], kinds: [{ id: "sign", t: "Signs" }, { id: "shade", t: "Shades of colour" }],
    make(r){ r.score = 0; r.stage = 0; }, start(r){ this.next(r); },
    next(r){ r.n = Math.min(7, 2 + Math.floor((r.stage + 1) / 2)); r.odd = rnd(r.n * r.n); r.tw = pick(TWINS); r.flip = rnd(2); r.hue = rnd(360); r.diff = Math.max(5, 20 - r.stage); this.draw(r); },
    draw(r){ const shade = S.kind === "shade"; put(r, grid(r.n, r.n, range(r.n * r.n).map(i => shade ? cell(i, "", "sq", `background:hsl(${r.hue} 65% ${i === r.odd ? 45 + r.diff : 45}%);border-color:transparent`, "field " + (i + 1)) : cell(i, r.tw[i === r.odd ? 1 - r.flip : r.flip])))); },
    tap(r, i, el){ if (i === r.odd) { good(r.score); r.stage++; this.add(r, 1); this.next(r); } else { bad(el); r.end -= 2000; } } }),
  { id: "fast", ic: "⚡", c: "#CA8A04", name: "Fast finger", sub: "Tap when the light is green", siName: "වේගවත් ඇඟිල්ල", unit: "ms", low: true, same: true, sharedUnit: "point", many: true, live: true,
    how: "Wait for the signal, then tap your field. Alone: your average time in thousandths of a second. Together: the first one gets the point, and five points win.", siHow: "සංඥාව ලැබුණු විගස ඔබේ කොටුව ඔබන්න. කලින් ඔබන්න එපා.", tip: "Rest your finger just above the glass.",
    levels: [{ id: "light", t: "Green light", m: [330, 420, 550], std: true }, { id: "true", t: "Only true sums", m: [1100, 1500, 2100] }, { id: "animal", t: "Only animals", m: [800, 1050, 1500] }],
    make(r){ r.pts = 0; r.ms = []; r.fault = 0; r.out = false; },
    startAll(){ S.f = { round: 0, st: "gap", id: 0 }; this.next(); },
    pads(txt, cls, small){ S.runs.forEach(r => { if (!r.out) this.pad(r, txt, cls, small); }); },
    pad(r, txt, cls, small){ const a = area(r); if (a) a.innerHTML = `<button type="button" class="fg-pad ${cls}" data-i="0"><span>${txt}</span>${small ? `<small>${small}</small>` : ""}</button>`; },
    next(){
      const f = S.f, solo = S.runs.length === 1, L = S.runs[0].L.id, rounds = L === "light" ? 5 : 12;
      if (solo ? (L === "light" ? S.runs[0].ms.length >= rounds : f.round >= rounds) : S.runs.some(r => r.pts >= 5) || f.round >= 30) { this.end(); return; }
      f.round++; const id = ++f.id; S.runs.forEach(r => { r.out = false; info(r, solo ? `${L === "light" ? r.ms.length + 1 : f.round} of ${rounds}` : `<b>${r.pts}</b> ${r.pts === 1 ? "point" : "points"}`); });
      if (L === "light") { f.st = "wait"; this.pads("Wait ...", "red"); later(() => { if (f.id !== id || f.st !== "wait") return; f.st = "go"; f.t = now(); this.pads("TAP!", "green"); playTone(880, 0.12, "square", 0.08); later(() => { if (f.id === id && f.st === "go") this.gap(300); }, 3000); }, 1200 + rnd(2600)); return; }
      const yes = Math.random() < 0.55; let q, why;
      if (L === "true") { const mul = Math.random() < 0.6, a = 2 + rnd(8), b = 3 + rnd(7), v = mul ? a * b : a * 5 + b, off = pick([-2, -1, 1, 2]), x = mul ? a + " × " + b : a * 5 + " + " + b; q = x + " = " + (yes ? v : v + off); why = x + " = " + v; } else { q = pick(yes ? ANIMALS : THINGS); why = yes ? "an animal" : "not an animal"; }
      f.st = "go"; f.yes = yes; f.why = why; f.t = now(); this.pads(q, "blue"); later(() => { if (f.id !== id || f.st !== "go") return; if (yes && solo) S.runs[0].fault++; f.st = "gap"; this.pads(q, yes ? "green" : "grey", yes ? "It was right" : "Well waited"); later(() => this.next(), 700); }, 2600);
    },
    gap(ms){ S.f.st = "gap"; later(() => this.next(), ms); },
    tap(r){
      const f = S.f, L = r.L.id; if (f.st === "gap" || r.out) return;
      if (f.st === "wait") { r.out = true; r.fault++; this.pad(r, "Too early", "grey", "Wait for green"); playSfx("no"); if (S.runs.every(x => x.out)) { f.id++; this.gap(900); } return; }
      const ms = now() - f.t;
      if (L === "light" || f.yes) { r.ms.push(ms); r.pts++; f.st = "gap"; S.runs.forEach(x => { if (x !== r && !x.out) this.pad(x, "...", "grey"); }); this.pad(r, S.runs.length > 1 ? "+1" : ms + " ms", "green", S.runs.length > 1 ? ms + " ms" : ""); playSfx("ok"); later(() => this.next(), 950); return; }
      r.fault++; r.out = true; r.pts = Math.max(0, r.pts - 1); this.pad(r, "No!", "grey", f.why); playSfx("no"); if (S.runs.every(x => x.out)) { f.st = "gap"; later(() => this.next(), 1200); }
    },
    end(){ if (S.runs.length === 1) { const r = S.runs[0]; finish(r, r.ms.length ? Math.round((r.ms.reduce((a, b) => a + b, 0) + r.fault * 1000) / r.ms.length) : 5000); } else S.runs.forEach(r => finish(r, r.pts)); },
    left(r){ return say1(r.pts, "point"); } },
  clockGame({ id: "stars", ic: "⭐", c: "#4F46E5", name: "Star catch", sub: "Tap stars, leave the moons", siName: "තරු අල්ලමු", sec: 30,
    how: "Stars and moons appear for a moment. Tap every star. Do not touch a moon: it costs two points.", siHow: "තරු පමණක් ඔබන්න. සඳ ඇල්ලුවොත් ලකුණු දෙකක් අඩු වේ.", tip: "Stop your finger is the real task here.",
    levels: [{ id: "easy", t: "Easy", n: 3, tick: 900, life: 1350, m: [18, 14, 9] }, { id: "norm", t: "Normal", n: 4, tick: 700, life: 1100, m: [24, 18, 12], std: true }, { id: "fast", t: "Fast", n: 4, tick: 520, life: 850, m: [30, 22, 14] }],
    make(r){ r.score = 0; r.on = {}; r.id = 0; }, start(r){ put(r, grid(r.L.n, r.L.n, range(r.L.n * r.L.n).map(i => cell(i, "", "sky", "", "field " + (i + 1))))); info(r, "<b>0</b>"); this.pop(r); every(() => this.pop(r), r.L.tick); },
    set(r, i){ const e = cellEl(r, i), x = r.on[i]; if (e) { e.innerHTML = x ? (x.star ? "⭐" : "🌙") : ""; if (e.classList) e.classList.toggle("full", !!x); } },
    pop(r){ if (r.done) return; const free = range(r.L.n * r.L.n).filter(i => !r.on[i]); if (!free.length) return; const i = pick(free), id = ++r.id; r.on[i] = { star: Math.random() < 0.65, id }; this.set(r, i); later(() => { if (r.on[i] && r.on[i].id === id) { delete r.on[i]; this.set(r, i); } }, r.L.life); },
    tap(r, i, el){ const x = r.on[i]; if (!x) return; delete r.on[i]; this.set(r, i); if (x.star) { good(r.score); blink(el, "lit", 160); this.add(r, 1); } else { bad(el); this.add(r, -2); } } }),
  { id: "digits", ic: "🔐", c: "#475569", name: "Number memory", sub: "Look, close your eyes, type it", siName: "අංක මතකය", unit: "digit", low: false,
    how: "Remember the number and type it. It grows by one digit. You have two lives.", siHow: "අංකය මතක තබාගෙන ටයිප් කරන්න. එය එක ඉලක්කමකින් දිගු වේ.", tip: "Make small groups: 472 915.",
    levels: [{ id: "slow", t: "Normal", ms: 700, per: 420, m: [8, 7, 5], std: true }, { id: "quick", t: "Quick look", ms: 400, per: 200, m: [7, 6, 4] }], kinds: [{ id: "fwd", t: "Forwards" }, { id: "back", t: "Backwards", f: 0.85 }],
    kindNote: { back: "Type the last digit first: 4 7 2 becomes 2 7 4." },
    make(r){ r.k = 3; r.best = 0; r.lives = 2; r.inp = ""; r.wait = true; }, start(r){ this.deal(r); },
    deal(r){ r.num = range(r.k).map(i => i ? rnd(10) : 1 + rnd(9)).join(""); r.inp = ""; r.wait = true; put(r, `<div class="fg-big">${r.num}</div>`); info(r, `👀 <b>${r.k}</b> digits <small>${"❤️".repeat(r.lives)}</small>`); later(() => { r.wait = false; this.keys(r); }, r.L.ms + r.k * r.L.per); },
    keys(r){ info(r, `${S.kind === "back" ? "⏪ Backwards" : "👆 Type it"} <small>${"❤️".repeat(r.lives)}</small>`); put(r, `<div class="fg-type"><div class="fg-top fg-slots">${range(r.k).map(i => `<i>${r.inp[i] || ""}</i>`).join("")}</div>${grid(3, 4, [1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => cell(d, d, "key")).concat([`<span></span>`, cell(0, 0, "key"), cell(10, "⌫", "key", "", "delete")]))}</div>`); },
    tap(r, i){
      if (r.wait) return; if (i === 10) { r.inp = r.inp.slice(0, -1); playSfx("tap"); this.keys(r); return; }
      r.inp += String(i); playTone(420 + i * 30, 0.05, "sine", 0.1); this.keys(r); if (r.inp.length < r.k) return;
      const want = S.kind === "back" ? r.num.split("").reverse().join("") : r.num; r.wait = true;
      if (r.inp === want) { r.best = r.k; r.k++; playSfx("ok"); info(r, `✅ <b>${r.best}</b>`); later(() => this.deal(r), 700); return; }
      r.lives--; playSfx("no"); haptic(35); put(r, `<div class="fg-big">${want}<small>You typed ${r.inp}</small></div>`); info(r, r.lives ? "Almost" : "Game over"); later(() => r.lives ? this.deal(r) : finish(r, r.best), 1500);
    }, left(r){ return say1(r.best, "digit"); } },
  clockGame({ id: "target", ic: "➕", c: "#0D9488", name: "Make the number", sub: "Two numbers that make 20", siName: "ඉලක්කය හදමු", sec: 60,
    how: "Tap two numbers that make the target. New numbers come at once.", siHow: "එකතුව ඉලක්කයට සමාන වන අංක දෙකක් ඔබන්න.", tip: "Take one number and think: how much is missing?",
    levels: [{ id: "10", t: "Make 10", T: 10, m: [20, 14, 9] }, { id: "20", t: "Make 20", T: 20, m: [16, 11, 7], std: true }, { id: "50", t: "Make 50", T: 50, m: [11, 8, 5] }, { id: "100", t: "Make 100", T: 100, step: 5, m: [13, 9, 5] }, { id: "times", t: "Multiply", mul: true, m: [12, 8, 5] }],
    make(r){ r.score = 0; r.sel = -1; r.T = r.L.T || 0; r.v = []; }, start(r){ if (r.L.mul) r.T = this.product(); r.v = range(16).map(() => this.num(r)); this.solve(r); this.draw(r); },
    product(){ return pick([12, 18, 20, 24, 30, 36, 40, 42, 48, 56, 63, 72]); },
    num(r){ if (r.L.mul) return 2 + rnd(11); const s = r.L.step || 1; return s * (1 + rnd(r.T / s - 1)); },
    ok(r, a, b){ return r.L.mul ? a * b === r.T : a + b === r.T; },
    solve(r, keep){ const v = r.v; for (let i = 0; i < 16; i++) for (let j = i + 1; j < 16; j++) if (this.ok(r, v[i], v[j])) return; const [i, j] = keep || sample(range(16), 2); if (r.L.mul) { const d = range(11).map(x => x + 2).filter(x => r.T % x === 0 && r.T / x >= 2 && r.T / x <= 12), a = pick(d); v[i] = a; v[j] = r.T / a; } else { v[j] = r.T - v[i]; } },
    draw(r){ put(r, `<div class="fg-type"><div class="fg-top fg-goal">${r.L.mul ? "×" : "+"} <b>${r.T}</b></div>${grid(4, 4, r.v.map((x, i) => cell(i, x, r.sel === i ? "sel" : "")))}</div>`); },
    tap(r, i, el){
      if (r.sel < 0) { r.sel = i; playSfx("tap"); this.draw(r); return; } if (r.sel === i) { r.sel = -1; this.draw(r); return; }
      const j = r.sel; r.sel = -1; if (!this.ok(r, r.v[i], r.v[j])) { this.draw(r); bad(cellEl(r, i)); return; }
      good(r.score); this.add(r, 1); if (r.L.mul) r.T = this.product(); r.v[i] = this.num(r); r.v[j] = this.num(r); this.solve(r, [i, j]); this.draw(r);
    } }),
  clockGame({ id: "count", ic: "🔵", c: "#1D4ED8", name: "Quick count", sub: "How many dots did you see?", siName: "තිත් කීයද?", sec: 45,
    how: "Dots appear for one second. How many were there? A wrong answer costs one point.", siHow: "තත්පරයක් පෙනෙන තිත් ගණන තෝරන්න.", tip: "See groups of three or four, then add them.",
    levels: [{ id: "9", t: "3 to 9 dots", a: 3, z: 9, m: [18, 13, 8], std: true }, { id: "15", t: "6 to 15 dots", a: 6, z: 15, m: [14, 10, 6] }, { id: "24", t: "10 to 24 dots", a: 10, z: 24, m: [11, 7, 4] }],
    make(r){ r.score = 0; r.id = 0; }, start(r){ this.next(r); },
    next(r){ const old = r.k; do r.k = r.L.a + rnd(r.L.z - r.L.a + 1); while (r.k === old); const id = ++r.id; r.dots = sample(range(36), r.k).map(p => [10 + (p % 6) * 16 + rnd(7) - 3, 10 + Math.floor(p / 6) * 16 + rnd(7) - 3]); const s = new Set([r.k]); while (s.size < 4) { const x = r.k + pick([-3, -2, -1, 1, 2, 3]); if (x > 0) s.add(x); } r.opt = Array.from(s).sort((a, b) => a - b); r.open = true; this.draw(r); later(() => { if (r.id === id && !r.done) { r.open = false; this.draw(r); } }, 1000 + Math.max(0, r.k - 9) * 60); },
    draw(r){ put(r, `<div class="fg-count2"><svg viewBox="0 0 100 100" aria-hidden="true"><rect x="1" y="1" width="98" height="98" rx="8" fill="#0F172A" stroke="#475569"/>${r.open ? r.dots.map(d => `<circle cx="${d[0]}" cy="${d[1]}" r="5" fill="#38BDF8"/>`).join("") : `<text x="50" y="62" text-anchor="middle" font-size="34" fill="#64748B">?</text>`}</svg><div class="fg-keys" style="grid-template-columns:repeat(4,minmax(0,1fr))">${r.opt.map(v => cell(v, v, "key")).join("")}</div></div>`); },
    tap(r, v, el){ if (v === r.k) { good(r.score); this.add(r, 1); } else { bad(el); this.add(r, -1); } this.next(r); } }),
  Object.assign({ id: "order", ic: "📶", c: "#0369A1", name: "Small to large", sub: "Tap the smallest number first", siName: "කුඩා සිට විශාල",
    how: "Tap the numbers from the smallest to the largest. Nobody tells you the next one. A wrong tap costs one second.", siHow: "කුඩා ම සංඛ්‍යාවේ සිට විශාල ම සංඛ්‍යාව දක්වා පිළිවෙළට ඔබන්න.", tip: "Look for the three smallest numbers first.",
    levels: [{ id: "9", t: "9 numbers", n: 3, m: [13, 19, 28], std: true }, { id: "16", t: "16 numbers", n: 4, m: [34, 48, 68] }], kinds: [{ id: "num", t: "Up to 100" }, { id: "big", t: "Large numbers", f: 1.5 }, { id: "dec", t: "Decimals", f: 1.6 }, { id: "neg", t: "Below zero", f: 1.5 }],
    kindNote: { dec: "Compare the whole number first, then the tenths: 0.35 is smaller than 0.4.", neg: "−8 is smaller than −3." } }, inOrder, {
    make(r){ r.n = r.L.n; r.items = sorted(S.kind, r.n * r.n); r.pos = mixed(range(r.n * r.n)); r.next = 0; r.err = 0; },
    head(r){ info(r, `${S.runs.length > 2 ? "" : "Smallest first "}<b>${r.next}</b>of ${r.items.length}${r.err ? ` <small>+${r.err} s</small>` : ""}`); } }),
  { id: "word", ic: "🔤", c: "#16A34A", name: "Word builder", sub: "Tap the letters in order", siName: "වචන හදමු", unit: "s", low: true, same: true,
    how: "Tap the letters of the word in the right order. Five words make one round. A wrong tap costs one second.", siHow: "වචනයේ අකුරු නිවැරදි පිළිවෙළට ඔබන්න. එක් වටයකට වචන පහකි.", tip: "Spell quietly: R, I, V, E, R.",
    levels: [{ id: "4", t: "4 and 5 letters", a: 4, z: 5, m: [26, 36, 52], std: true }, { id: "6", t: "6 and 7 letters", a: 6, z: 7, m: [36, 50, 72] }, { id: "8", t: "8 to 10 letters", a: 8, z: 10, m: [48, 66, 92] }], kinds: [{ id: "see", t: "See the word" }, { id: "si", t: "From Sinhala", f: 1.5 }],
    kindNote: { si: "You see the Sinhala word and spell the English one." },
    make(r){ r.list = sample(SPELL.filter(w => w[0].length >= r.L.a && w[0].length <= r.L.z), 5); r.at = 0; r.i = 0; r.err = 0; }, start(r){ this.next(r); },
    next(r){ r.w = r.list[r.at]; r.i = 0; r.abc = r.w[0].toUpperCase().split(""); r.cells = mixed(r.abc.concat(sample("ABCDEFGHIKLMNOPRSTUVWY".split("").filter(x => !r.abc.includes(x)), 16 - r.abc.length))); r.used = new Set(); this.draw(r); },
    draw(r){ const see = S.kind !== "si"; put(r, `<div class="fg-type"><div class="fg-top fg-spell">${see ? "" : `<div class="fg-si">${esc(r.w[1])}</div>`}<div>${r.abc.map((c, j) => `<i class="${j < r.i ? "ok" : j === r.i ? "on" : ""}">${see || j < r.i ? c : ""}</i>`).join("")}</div></div>${grid(4, 4, r.cells.map((c, i) => cell(i, c, r.used.has(i) ? "off" : "")))}</div>`); info(r, `Word <b>${r.at + 1}</b> of 5${r.err ? ` <small>+${r.err} s</small>` : ""}`); },
    tap(r, i, el){
      if (r.used.has(i)) return; if (r.cells[i] !== r.abc[r.i]) { r.err++; bad(el); info(r, `Word <b>${r.at + 1}</b> of 5 <small>+${r.err} s</small>`); return; }
      r.used.add(i); r.i++; good(r.i * 2); if (r.i < r.abc.length) { this.draw(r); return; }
      r.at++; if (r.at === r.list.length) { this.draw(Object.assign(r, { at: r.at - 1 })); finish(r, one(spent(r) + r.err)); } else this.next(r);
    }, left(r){ return r.at + " of 5 words"; } },
  clockGame({ id: "side", ic: "↔️", c: "#B45309", name: "Left or right", sub: "Decide fast, but stay careful", siName: "වමට ද දකුණට ද?", sec: 30,
    how: "Look at the sign and choose the left or the right button. A wrong tap costs one point.", siHow: "ලකුණ බලා වම් හෝ දකුණු බොත්තම ඉක්මනින් ඔබන්න.", tip: "Look only at the middle. The others want to pull you away.",
    levels: [{ id: "norm", t: "30 seconds", m: [32, 24, 15], std: true }, { id: "mix", t: "Changing rule", mix: true, m: [20, 14, 9] }], kinds: [{ id: "arrow", t: "Middle arrow" }, { id: "even", t: "Even or odd" }, { id: "half", t: "Below or above 50" }, { id: "live", t: "Living or not", f: 0.8 }, { id: "vowel", t: "Vowels" }],
    make(r){ r.score = 0; }, start(r){ this.next(r); },
    next(r){ r.task = sideTask(r.L.mix ? pick(["arrow", "even", "half", "live", "vowel"]) : S.kind); this.draw(r); },
    draw(r){ const k = r.task; put(r, `<div class="fg-stroop"><div class="fg-rule ${r.L.mix ? "word" : ""}">${k.rule}</div><div class="fg-word ${k.arrow ? "fg-arrows" : ""}">${k.show}</div><div class="fg-keys" style="grid-template-columns:repeat(2,minmax(0,1fr))">${k.keys.map((x, i) => cell(i, x, "key side")).join("")}</div></div>`); },
    tap(r, i, el){ if (i === r.task.w) { good(r.score); this.add(r, 1); } else { bad(el); this.add(r, -1); } this.next(r); } }),
  { id: "gone", ic: "🙈", c: "#9333EA", name: "What is missing?", sub: "One picture disappears", siName: "නැති වූයේ කුමක් ද?", unit: "picture", low: false,
    how: "Look at the pictures. Then one of them is taken away. Which one is missing? One more picture is added every time. You have two lives.", siHow: "පින්තූර හොඳින් බලන්න. ඉන්පසු එකක් නැති වේ. නැති වූ පින්තූරය තෝරන්න.", tip: "Make a small story out of the pictures.",
    levels: [{ id: "norm", t: "Normal", ms: 900, per: 520, m: [10, 8, 5], std: true }, { id: "quick", t: "Quick look", ms: 500, per: 280, m: [8, 6, 4] }],
    make(r){ r.k = 3; r.best = 0; r.lives = 2; r.wait = true; r.opt = []; }, start(r){ this.deal(r); },
    board(a){ const n = a.length <= 4 ? 2 : a.length <= 9 ? 3 : 4; return `<div class="fg-top fg-show" style="--n:${n}">${a.map(x => `<i>${x}</i>`).join("")}</div>`; },
    deal(r){ r.wait = true; r.set = sample(PICS, Math.min(r.k, 16)); r.gone = pick(r.set); put(r, `<div class="fg-type">${this.board(r.set)}</div>`); info(r, `👀 <b>${r.set.length}</b> pictures <small>${"❤️".repeat(r.lives)}</small>`); later(() => { put(r, `<div class="fg-big">🙈</div>`); later(() => this.ask(r), 700); }, r.L.ms + r.k * r.L.per); },
    ask(r){ r.wait = false; r.opt = mixed([r.gone].concat(sample(PICS.filter(x => !r.set.includes(x)), 3))); info(r, `Which one is missing? <small>${"❤️".repeat(r.lives)}</small>`); put(r, `<div class="fg-type">${this.board(mixed(r.set.filter(x => x !== r.gone)))}<div class="fg-keys fg-picks">${r.opt.map((x, i) => cell(i, x, "key")).join("")}</div></div>`); },
    tap(r, i, el){
      if (r.wait) return; r.wait = true;
      if (r.opt[i] === r.gone) { r.best = r.set.length; r.k++; playSfx("ok"); blink(el, "lit", 600); info(r, `✅ <b>${r.best}</b>`); later(() => r.best >= 16 ? finish(r, r.best) : this.deal(r), 700); return; }
      r.lives--; bad(el); put(r, `<div class="fg-big">${r.gone}<small>This one was missing</small></div>`); info(r, r.lives ? "Almost" : "Game over"); later(() => r.lives ? this.deal(r) : finish(r, r.best), 1500);
    }, left(r){ return say1(r.best, "picture"); } }
];
const G = id => GAMES.find(g => g.id === id);
const std = g => (g.levels.find(l => l.std) || g.levels[0]).id;

// ---------- the course of a round ----------
const canSame = (g, n) => !!g.same && n >= 2 && (n <= 4 || (g.many && window.innerWidth >= 700));
const sameNow = () => S.g && (S.g.live ? S.who.length > 1 && canSame(S.g, S.who.length) : S.mode === "same" && canSame(S.g, S.who.length));
function start(){
  team(); if (minutesLeft() <= 0 && !S.cup) { S.view = "limit"; draw(); return; }
  S.res = {}; S.fresh = {}; S.turn = 0; S.table = 2 + rnd(8); S.shared = !!S.g.table || (S.g.live && sameNow()); S.together = S.shared || sameNow();
  if (S.who.length > 1 && !S.together) { S.view = "pass"; draw(); } else begin();
}
function begin(){
  stopTimers(); const L = S.g.levels.find(l => l.id === S.lvl), ids = S.together ? (S.g.table ? [S.who[0]] : S.who) : [S.who[S.turn]];
  S.runs = ids.map((id, b) => { const r = { b, p: person(id), L, done: false, val: null, score: 0, t0: now() }; S.g.make(r); return r; });
  S.view = "play"; S.live = true; S.count = 3; S.began = now(); shell(); info(S.runs[0], ""); playTone(440, 0.09, "sine", 0.12);
  const step = () => { S.count--; const e = $("fgCount"); if (S.count > 0) { if (e) e.textContent = S.count; playTone(440, 0.09, "sine", 0.12); later(step, 600); return; } if (e) e.remove(); playTone(880, 0.16, "sine", 0.14); go(); };
  later(step, 600);
}
function go(){
  const t = now(); S.runs.forEach(r => { r.t0 = t; if (S.g.timed) r.end = t + S.g.sec * 1000; });
  if (S.g.startAll) S.g.startAll(); else S.runs.forEach(r => S.g.start(r));
  every(tick, 100); tick();
}
function tick(){
  const c = $("fgClock"); if (!S.live) return;
  if (S.g.timed) { let most = 0; S.runs.forEach(r => { if (r.done) return; const left = r.end - now(); if (left <= 0) finish(r, r.score); else most = Math.max(most, left); }); if (c) { c.textContent = Math.ceil(most / 1000); if (c.classList) c.classList.toggle("hurry", most < 5500); } }
  else if (c && S.g.unit === "s") { const r = S.runs.find(x => !x.done); if (r) c.textContent = spent(r).toFixed(1); }
}
function finish(r, val){
  if (r.done) return; r.done = true; r.val = val;
  if (S.together && !S.shared && !S.g.timed) { const place = S.runs.filter(x => x.done).length; put(r, `<div class="fg-big">${["🥇", "🥈", "🥉"][place - 1] || "✓"}<small>${show(S.g, val)}</small></div>`); info(r, "Finished"); playSfx("win"); }
  if (S.runs.every(x => x.done)) { stopTimers(); if (!S.together || S.runs.length === 1) playSfx("win"); later(endRound, S.g.timed ? 500 : 900); } // still "live": nothing else may draw now
}
function endRound(){
  S.live = false; addUse((now() - S.began) / 1000); const key = recKey(S.g, S.lvl, S.kind);
  S.runs.forEach(r => {
    if (S.g.table && S.who.length > 1) { Object.assign(S.res, r.val); return; }
    S.res[r.p.id] = r.val; if (r.val === null || (S.shared && S.runs.length > 1)) return; S.fresh[r.p.id] = record(r.p, key, r.val);
  });
  saveState();
  if (!S.together && S.who.length > 1 && S.turn + 1 < S.who.length) { S.turn++; S.view = "pass"; draw(); return; }
  S.view = "result"; const rk = ranking(); if (S.cup) { rk.forEach(x => { S.cup.pts[x.p.id] = (S.cup.pts[x.p.id] || 0) + (S.who.length - x.place + 1); }); }
  if (S.who.length > 1) { state.gameWho = S.who.slice(); saveState(); }
  if (activeUserIdx >= 0 && activeUserIdx < 4) enqueueSync("focus_game", { g: S.g.id, l: S.lvl, r: Object.keys(S.res).filter(id => state.students.some(s => s.id === id)).map(id => id + ":" + S.res[id]).join(" ") });
  if (S.who.length > 1 || (S.fresh[S.who[0]] || {}).better) launchConfetti(false);
  draw(); window.scrollTo(0, 0);
}
// a game that is left early never counts
function halt(){ stopTimers(); if (S.live) { addUse((now() - S.began) / 1000); S.live = false; S.count = 0; S.view = S.g && !S.cup ? "setup" : "list"; S.cup = null; } }
const mixedAges = () => { const d = S.who.map(person).filter(p => !p.guest).map(p => p.grade); return d.some(g => g <= 5) && d.some(g => g > 5); };
const fair = () => state.settings.g5Handicap !== false && mixedAges();
function ranking(){
  const sh = S.shared && S.who.length > 1, low = S.g.low && !sh, f = fair() && !S.g.table;
  const rows = S.who.map(person).map(p => { const v = S.res[p.id]; const has = typeof v === "number", help = f && !p.guest && p.grade <= 5; return { p, v: has ? v : null, help, eff: !has ? (low ? Infinity : -1) : help ? v * (low ? 0.9 : 1.1) : v }; }).sort((a, b) => low ? a.eff - b.eff : b.eff - a.eff);
  rows.forEach((x, i) => { x.place = i && x.eff === rows[i - 1].eff ? rows[i - 1].place : i + 1; }); return rows;
}

// ---------- screens ----------
const bar = (t, right) => studentBar(t, right || "");
const chip = (on, label, js, extra) => `<button class="opt-btn ${on ? "active" : ""}" onclick="${js}" ${extra || ""}>${label}</button>`;
const avatar = p => `<span class="fg-av" style="background:${esc(p.color)}">${esc(p.name.slice(0, 2))}</span>`;
function playersCard(){
  const n = S.who.length, full = n >= MAX_PLAYERS;
  return `<div class="setup-card"><div class="row"><h3 style="margin:0">Who is playing?</h3><span class="pill-info">${say1(n, "player")}</span></div>
    <div class="fg-people">${people().map(p => `<span class="fg-p"><button class="fg-who ${S.who.includes(p.id) ? "on" : ""}" style="--p:${esc(p.color)}" onclick="FG.who('${ejs(p.id)}')" aria-pressed="${S.who.includes(p.id)}">${S.who.includes(p.id) ? "✓ " : ""}${esc(p.name)}</button>${S.edit && p.guest ? `<button class="fg-x" aria-label="Remove ${esc(p.name)}" onclick="FG.drop('${ejs(p.id)}')">✕</button>` : ""}</span>`).join("")}
      <button class="fg-who add" onclick="FG.addBox()">＋ Add a player</button>${guestList().length ? `<button class="fg-who add" onclick="FG.edit()">${S.edit ? "Done" : "✎"}</button>` : ""}</div>
    ${S.add ? `<div class="fx-in"><input class="text-input" id="fgName" maxlength="12" placeholder="Name, for example Mum" aria-label="Name of the new player">${btn("Add", "FG.addGuest()", "opt-btn active", "data-enter")}</div><p class="muted" style="margin:0;font-size:.84rem">Added players can use only the games. Their results stay on this tablet.</p>` : ""}
    ${full ? `<p class="muted" style="margin:6px 0 0;font-size:.84rem">Eight players are the most for one game.</p>` : ""}</div>`;
}
function listView(){
  const ps = team(), solo = ps.length === 1 ? ps[0] : null, left = minutesLeft();
  return bar("🎯 Focus games", btn("📊 Records", "FG.records()", "btn-back")) + `<div class="setup-body">${playersCard()}
    ${ps.length > 1 ? `<button class="fg-cup" onclick="FG.cup()"><span>🏆</span><span><b>Family cup</b><small>${cupPlan().length} games in a row, one champion</small></span></button>` : ""}
    <div class="fg-cards">${GAMES.map(g => { const b = solo ? bestOf(solo, recKey(g, std(g))) : null; return `<button class="fg-card" style="--c:${g.c}" onclick="FG.open('${g.id}')"><span class="ic">${g.ic}</span><b>${g.name}</b>${showSi() ? `<em>${g.siName}</em>` : ""}<small>${b !== null ? medal(g, std(g), "", b) + " Best: " + show(g, b) : g.sub}</small></button>`; }).join("")}</div>
    <p class="muted" style="text-align:center;font-size:.84rem">${left === Infinity ? "" : `Games left today on this tablet: ${say1(left, "minute")}. `}Short rounds train attention best.</p></div>`;
}
function modeRow(){
  const g = S.g, n = S.who.length; if (n < 2) return "";
  if (g.table) return `<p class="muted">You take turns on one board.</p>`;
  if (g.live) return canSame(g, n) ? `<p class="muted">Everybody has an own field on this screen and plays at the same time.</p>` : `<p class="muted">On this screen you play one after another. At the same time works for up to four players, on a tablet for eight.</p>`;
  return `<h3>How do you play?</h3><div class="opt-row">${chip(S.mode === "turn", "🔁 One after another", "FG.mode('turn')")}${g.same ? chip(S.mode === "same" && canSame(g, n), "⚡ At the same time", "FG.mode('same')", canSame(g, n) ? "" : "disabled") : ""}</div>${!g.same ? `<p class="muted">This game is played one after another.</p>` : !canSame(g, n) ? `<p class="muted">At the same time works for two to four players.</p>` : S.mode === "same" && window.innerWidth < 600 && n > 2 ? `<p class="muted">With more than two players a tablet is better. The fields are small on a phone.</p>` : ""}`;
}
function setupView(){
  const g = S.g, ps = team(), key = recKey(g, S.lvl, S.kind), gl = goalsOf(g, S.lvl, S.kind), rows = ps.map(p => ({ p, b: bestOf(p, key) })).filter(x => x.b !== null).sort((a, b) => g.low ? a.b - b.b : b.b - a.b), last = ps.length === 1 ? lastOf(ps[0], key) : [];
  return bar(g.ic + " " + g.name, btn("All games", "FG.list()", "btn-back")) + `<div class="setup-body">
    <div class="setup-card" style="border-left:5px solid ${g.c}"><p class="lead">${g.how}</p>${si(g.siHow)}<p class="muted" style="margin:8px 0 0">💡 ${g.tip}</p></div>
    <div class="setup-card">${g.levels.length > 1 ? `<h3>Choose a level</h3><div class="opt-row">${g.levels.map(l => chip(S.lvl === l.id, l.t, `FG.level('${l.id}')`)).join("")}</div>` : ""}
      ${g.kinds ? `<h3>Choose a kind</h3><div class="opt-row">${g.kinds.map(k => chip(S.kind === k.id, k.t, `FG.kindOf('${k.id}')`)).join("")}</div>${(g.kindNote || {})[S.kind] ? `<p class="muted">${g.kindNote[S.kind]}</p>` : ""}` : ""}
      ${modeRow()}</div>
    <div class="fg-start">${btn("▶ Start", "FG.start()", "btn-launch full-w", "data-next")}</div>
    ${playersCard()}
    <div class="setup-card"><h3 style="margin-top:0">Best results</h3>${rows.length ? `<div class="podium-list">${rows.map(x => `<div class="podium-row" style="border-left:6px solid ${esc(x.p.color)}"><span>${medal(g, S.lvl, S.kind, x.b)} ${esc(x.p.name)}</span><strong>${show(g, x.b)}</strong></div>`).join("")}</div>` : `<p class="muted" style="margin:0">No result yet. The first round sets your mark.</p>`}${trend(g, last)}
      <p class="muted" style="margin:8px 0 0;font-size:.86rem">🥇 ${show(g, gl[0])} &nbsp; 🥈 ${show(g, gl[1])} &nbsp; 🥉 ${show(g, gl[2])}${!g.low ? " or more" : g.unit === "try" ? " or fewer" : " or faster"}</p></div></div>`;
}
// the last tries as bars: a shorter bar is better for time, a longer one for points
function trend(g, a){ if (a.length < 2) return ""; const top = Math.max(...a, 1), best = g.low ? Math.min(...a) : Math.max(...a); return `<div class="fg-trend" role="img" aria-label="Last results: ${a.map(v => show(g, v)).join(", ")}">${a.map(v => `<i class="${v === best ? "best" : ""}" style="height:${Math.max(8, Math.round(v / top * 100))}%"><span>${g.unit === "s" ? v.toFixed(0) : v}</span></i>`).join("")}</div><p class="muted" style="margin:4px 0 0;font-size:.82rem">Your last ${a.length} rounds. ${g.low ? "Lower is better." : "Higher is better."}</p>`; }
function passView(){
  const p = person(S.who[S.turn]), rk = Object.keys(S.res).length ? ranking().filter(x => x.v !== null) : [];
  return bar(S.g.ic + " " + S.g.name) + `<div class="setup-body"><div class="setup-card" style="text-align:center;padding:26px 18px"><div class="fg-av big" style="background:${esc(p.color)}">${esc(p.name.slice(0, 2))}</div><h2 style="margin:12px 0 4px">${esc(p.name)}, it is your turn</h2><p class="muted" style="margin:0 0 16px">Player ${S.turn + 1} of ${S.who.length} • ${esc(S.g.levels.find(l => l.id === S.lvl).t)}</p>${btn("I am ready", "FG.begin()", "btn-launch full-w", "data-next")}${rk.length ? `<p style="margin:16px 0 0">To beat: <strong>${esc(rk[0].p.name)}, ${show(S.g, rk[0].v)}</strong></p>` : ""}</div></div>`;
}
function resultView(){
  const g = S.g, lv = g.levels.find(l => l.id === S.lvl), kd = (g.kinds || []).find(k => k.id === S.kind), sub = lv.t + (kd ? " • " + kd.t : ""), sh = S.shared && S.who.length > 1;
  const again = S.cup ? cupButton() : `${btn("🔄 Play again", "FG.start()", "btn-launch full-w", "data-next")}<div class="opt-row" style="margin-top:10px;justify-content:center">${btn("Change the level", "FG.setup()")}${btn("All games", "FG.list()")}</div>`;
  if (S.who.length === 1) {
    const p = person(S.who[0]), v = S.res[p.id], x = S.fresh[p.id] || {}, key = recKey(g, S.lvl, S.kind), md = medal(g, S.lvl, S.kind, v), gl = goalsOf(g, S.lvl, S.kind), nextI = gl.findIndex(m => g.low ? v <= m : v >= m), goal = nextI === 0 ? null : gl[nextI < 0 ? 2 : nextI - 1];
    return bar(g.ic + " " + g.name) + `<div class="setup-body"><div class="setup-card" style="text-align:center"><div style="font-size:3.2rem;line-height:1.1">${md || "👏"}</div><p class="muted" style="margin:4px 0">${sub}</p><div class="fg-score">${g.unit === "s" ? v.toFixed(1) + " <small>seconds</small>" : show(g, v)}</div><p class="lead">${x.better ? `New best! Before: ${show(g, x.old)}.` : x.first ? "This is your first mark." : `Your best: ${show(g, bestOf(p, key))}.`} ${goal !== null ? `Next medal: ${["🥇", "🥈", "🥉"][nextI < 0 ? 2 : nextI - 1]} ${show(g, goal)}.` : "Gold medal!"}</p>${again}</div><div class="setup-card">${trend(g, lastOf(p, key)) || `<p class="muted" style="margin:0">Play again to see how you improve.</p>`}</div></div>`;
  }
  const rk = ranking(), win = rk.filter(x => x.place === 1);
  return bar(g.ic + " " + g.name) + `<div class="setup-body"><div class="setup-card" style="text-align:center"><div style="font-size:3.2rem;line-height:1.1">🏆</div><h2 style="margin:4px 0">${win.length > 1 ? win.map(x => esc(x.p.name)).join(" and ") + " share the win" : esc(win[0].p.name) + " wins"}</h2><p class="muted" style="margin:0 0 12px">${sub}</p>
    <div class="podium-list">${rk.map(x => `<div class="podium-row" style="border-left:6px solid ${esc(x.p.color)}"><span>${["🥇", "🥈", "🥉"][x.place - 1] || x.place + "."} ${esc(x.p.name)}${x.help ? " ⚖️" : ""}${(S.fresh[x.p.id] || {}).better ? ` <small class="tag g">new best</small>` : ""}</span><strong>${show(g, x.v, sh)}${S.cup ? ` <small class="muted">+${S.who.length - x.place + 1}</small>` : ""}</strong></div>`).join("")}</div>${rk.some(x => x.help) ? `<p class="muted" style="font-size:.84rem">⚖️ Fair start: Grade 5 gets a bonus of ten percent. You can switch it off in Admin.</p>` : ""}<div style="height:12px"></div>${again}</div>${S.cup ? cupTable() : ""}</div>`;
}
// Family cup: three to five games in a row; every place gives points
function cupPlan(){ const n = S.who.length, lot = k => sample([["odd", "norm"], ["stars", "norm"], ["side", "norm"], ["stroop", "four"], ["order", "9"], ["count", "9"]], k); return n <= 4 ? [["hunt", "16"], ["fast", "light"]].concat(lot(2), [["pairs", "8"]]) : [["hunt", "16"], ["pairs", "12"]].concat(lot(1)); }
function cupNext(){ const c = S.cup, [id, lvl] = c.plan[c.i]; S.g = G(id); S.lvl = lvl; S.kind = S.g.kinds ? S.g.kinds[0].id : ""; start(); }
const cupRows = () => S.who.map(person).map(p => ({ p, n: S.cup.pts[p.id] || 0 })).sort((a, b) => b.n - a.n);
const cupTable = () => `<div class="setup-card"><h3 style="margin-top:0">Family cup after ${S.cup.i + 1} of ${S.cup.plan.length}</h3><div class="podium-list">${cupRows().map(x => `<div class="podium-row" style="border-left:6px solid ${esc(x.p.color)}"><span>${esc(x.p.name)}</span><strong>${say1(x.n, "point")}</strong></div>`).join("")}</div></div>`;
const cupButton = () => S.cup.i + 1 < S.cup.plan.length ? btn("Next game: " + G(S.cup.plan[S.cup.i + 1][0]).name + " →", "FG.cupNext()", "btn-launch full-w", "data-next") : btn("🏆 Who is the champion?", "FG.cupEnd()", "btn-launch full-w", "data-next");
function cupEndView(){ const r = cupRows(), w = r.filter(x => x.n === r[0].n); return bar("🏆 Family cup") + `<div class="setup-body"><div class="setup-card" style="text-align:center"><div style="font-size:4rem;line-height:1.1">🏆</div><h2 style="margin:6px 0">${w.map(x => esc(x.p.name)).join(" and ")} ${w.length > 1 ? "share the cup" : "wins the cup"}</h2><div class="podium-list">${r.map((x, i) => `<div class="podium-row" style="border-left:6px solid ${esc(x.p.color)}"><span>${["🥇", "🥈", "🥉"][i] || i + 1 + "."} ${esc(x.p.name)}</span><strong>${say1(x.n, "point")}</strong></div>`).join("")}</div><div style="height:12px"></div>${btn("New cup", "FG.cup()", "btn-launch full-w")}<div class="opt-row" style="margin-top:10px;justify-content:center">${btn("All games", "FG.list()")}</div></div></div>`; }
function recordsView(){
  const all = people(), rows = GAMES.map(g => { const lines = []; g.levels.forEach(l => (g.kinds || [{ id: "" }]).forEach(k => { const key = recKey(g, l.id, k.id), a = all.map(p => ({ p, b: bestOf(p, key) })).filter(x => x.b !== null).sort((x, y) => g.low ? x.b - y.b : y.b - x.b); if (a.length) lines.push(`<div class="fg-rec"><span class="muted">${l.t}${k.t && k.id !== g.kinds[0].id ? " • " + k.t : ""}</span><span>${a.slice(0, 5).map((x, i) => `${["🥇", "🥈", "🥉"][i] || ""} <b style="color:${esc(x.p.color)}">${esc(x.p.name)}</b> ${show(g, x.b)}`).join(" &nbsp; ")}</span></div>`); })); return lines.length ? `<div class="setup-card"><h3 style="margin-top:0">${g.ic} ${g.name}</h3>${lines.join("")}</div>` : ""; }).join("");
  return bar("📊 Family records", btn("All games", "FG.list()", "btn-back")) + `<div class="setup-body">${rows || `<div class="setup-card"><p class="lead" style="margin:0">No records yet. Play a round and come back.</p></div>`}</div>`;
}
const limitView = () => bar("🎯 Focus games") + `<div class="setup-body"><div class="setup-card" style="text-align:center"><div style="font-size:3rem">🌳</div><h2 style="margin:6px 0">Enough games for today</h2><p class="lead">Go outside, read a story or help at home. The games open again tomorrow.</p>${btn("A parent gives 15 minutes more", "FG.more()")}</div></div>`;
const VIEWS = { list: listView, setup: setupView, pass: passView, result: resultView, records: recordsView, limit: limitView, cupend: cupEndView };
function shell(){
  const root = $("appRoot"), n = S.runs.length, wide = window.innerWidth > window.innerHeight, rows = n === 1 || (n === 2 && wide) ? [[], S.runs] : [S.runs.slice(0, Math.floor(n / 2)), S.runs.slice(Math.floor(n / 2))];
  const pane = (r, rot) => `<section class="fg-pane ${rot ? "rot-180" : ""}" style="--p:${esc(r.p.color)}" data-b="${r.b}"><header class="fg-head">${n > 1 || S.who.length > 1 && !S.g.table ? `<b>${esc(r.p.name)}</b>` : ""}<span class="fg-info" id="fgI${r.b}" aria-live="polite"></span></header><div class="fg-area" id="fgA${r.b}"></div></section>`;
  root.innerHTML = `<div class="fg-shell n${n}" id="fgShell">${rows[0].length ? `<div class="fg-row">${rows[0].map(r => pane(r, true)).join("")}</div>` : ""}<div class="fg-bar"><button class="opt-btn" onclick="goBackInstant()">⬅ Stop</button><strong>${S.g.ic} ${S.g.name}</strong><span class="fg-clock" id="fgClock">${S.g.timed ? S.g.sec : S.g.unit === "s" ? "0.0" : ""}</span></div><div class="fg-row">${rows[1].map(r => pane(r, false)).join("")}</div><div class="fg-count" id="fgCount">3</div></div>`;
  const sh = $("fgShell"); if (!sh || !sh.addEventListener) return;
  const press = (e, i) => { const c = e.target.closest && e.target.closest("[data-i]"); if (!c) return; e.preventDefault(); tapAt(Number(c.closest("[data-b]").dataset.b), Number(c.dataset.i), c); };
  sh.addEventListener("pointerdown", press); sh.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) press(e); });
  sh.addEventListener("contextmenu", e => e.preventDefault());
}
function tapAt(b, i, el){ const r = S.runs[b]; if (!S.live || S.count > 0 || !r || r.done) return; S.g.tap(r, i, el); }
function draw(){
  if (S.live) return; const root = $("appRoot"); if (!root) return; team();
  root.innerHTML = `<div class="fs-stage">${(VIEWS[S.view] || listView)()}</div>`;
}
// ---------- buttons ----------
const go2 = v => { S.view = v; draw(); window.scrollTo(0, 0); };
const leavePin = next => { if (state.settings.deviceRole !== "games") return false; openPinModal("Parent PIN to leave the games", state.adminPinHash, () => { S.view = "list"; next(); }); return true; };
window.FG = {
  render(root){ if (S.view === "play") S.view = S.g ? "setup" : "list"; draw(); },
  live: () => S.live, halt,
  open(id){ playSfx("pop"); S.cup = null; S.g = G(id); S.lvl = std(S.g); S.kind = S.g.kinds ? S.g.kinds[0].id : ""; go2("setup"); },
  list(){ S.cup = null; go2("list"); }, setup(){ go2("setup"); }, records(){ go2("records"); }, start, begin, cupNext(){ S.cup.i++; cupNext(); }, cupEnd(){ launchConfetti(false); playSfx("win"); go2("cupend"); },
  cup(){ team(); if (minutesLeft() <= 0) { go2("limit"); return; } S.cup = { plan: cupPlan(), i: 0, pts: {} }; S.mode = "turn"; cupNext(); },
  level(l){ S.lvl = l; draw(); }, kindOf(k){ S.kind = k; draw(); }, mode(m){ S.mode = m; draw(); },
  who(id){ playSfx("tap"); if (S.who.includes(id)) { if (S.who.length === 1) { showToast("One player is needed", "#334155"); return; } S.who = S.who.filter(x => x !== id); } else { if (S.who.length >= MAX_PLAYERS) { showToast("Eight players are the most", "#B45309"); return; } S.who = people().map(p => p.id).filter(x => x === id || S.who.includes(x)); } draw(); },
  addBox(){ S.add = !S.add; S.edit = false; draw(); const e = $("fgName"); if (S.add && e && e.focus) e.focus(); }, edit(){ S.edit = !S.edit; S.add = false; draw(); },
  addGuest(){ const name = val("fgName").replace(/\s+/g, " ").trim().slice(0, 12); if (!name) { showToast("Write a name first", "#B45309"); return; } if (people().some(p => p.name.toLowerCase() === name.toLowerCase())) { showToast("This name is already there", "#B45309"); return; } if (guestList().length >= 12) { showToast("Remove a player first", "#B45309"); return; } const used = guestList().map(g => g.color), g = { id: "g_" + now(), name, color: GUEST_COLORS.find(c => !used.includes(c)) || pick(GUEST_COLORS) }; state.guests = guestList().concat([g]); if (S.who.length < MAX_PLAYERS) S.who.push(g.id); S.add = false; saveState(); playSfx("ok"); draw(); },
  drop(id){ const p = person(id); if (!p || !p.guest) return; askConfirm("Remove " + p.name + "?", "The results of this player are deleted.", "Remove", () => { state.guests = guestList().filter(g => g.id !== id); S.who = S.who.filter(x => x !== id); if (!guestList().length) S.edit = false; saveState(); draw(); }, "Keep"); },
  more(){ openPinModal("Parent PIN: 15 minutes more", state.adminPinHash, () => { const u = use(); state.gameUse = { d: u.d, s: u.s, x: Number(u.x || 0) + 15 }; saveState(); showToast("15 more minutes for today", "#059669"); S.view = S.g ? "setup" : "list"; draw(); }); },
  // Back goes one step inside the games; false means: leave the door
  back(){
    if (S.live) { askConfirm("Stop this game?", "This round does not count.", "Stop", () => { halt(); draw(); }, "Play on"); return true; }
    if (S.view === "list") return leavePin(goToGate);
    if (S.view === "pass" || S.view === "result" || S.view === "cupend") { const cup = S.cup; S.cup = null; go2(cup ? "list" : "setup"); return true; }
    go2("list"); return true;
  },
  home(leave){ if (S.live) { askConfirm("Stop this game?", "This round does not count.", "Stop", () => { halt(); S.view = "list"; leave(); }, "Play on"); return true; } if (leavePin(goToGate)) return true; S.view = "list"; S.cup = null; return false; },
  qa: { S, GAMES, tapAt, chain, sorted, sideTask, SPELL, ranking, record, recKey, medal, goalsOf, show, minutesLeft, addUse, people, cupPlan, finish, go, stopTimers }
};
window.addEventListener("resize", () => { if (S.live) S.runs.forEach(fit); });
document.addEventListener("visibilitychange", () => { if (document.hidden && S.live) { halt(); showToast("The game stopped because the app was closed", "#334155"); if (curScreen() === "door_stage" && currentDoor === "focus_games") draw(); } });

const css = `.fg-si{color:#FDE68A;font-size:.94rem;line-height:1.55;margin:4px 0}
.fg-people{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.fg-p{display:inline-flex}.fg-who{background:#0F172A;border:2px solid var(--p,#475569);border-radius:999px;padding:8px 16px;font-weight:800;min-height:48px;opacity:.72}.fg-who.on{background:var(--p);opacity:1;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.45)}.fg-who.add{border-style:dashed;opacity:1;color:#93C5FD}.fg-x{background:#7F1D1D;border-radius:999px;min-width:44px;margin-left:4px;font-weight:900}
.fg-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:12px;margin:14px 0}.fg-card{display:flex;flex-direction:column;align-items:flex-start;gap:3px;text-align:left;min-height:148px;padding:14px;border-radius:18px;border:1px solid rgba(255,255,255,.18);background:linear-gradient(150deg,var(--c),#0F172A 135%)}.fg-card .ic{font-size:2rem;line-height:1;margin-bottom:auto}.fg-card b{font-size:1.04rem;line-height:1.25}.fg-card em{font-style:normal;color:#FDE68A;font-size:.84rem;line-height:1.4}.fg-card small{font-size:.82rem;opacity:.95;line-height:1.35}
.fg-cup{display:flex;align-items:center;gap:14px;width:100%;text-align:left;border-radius:18px;padding:14px 18px;background:linear-gradient(120deg,#B45309,#78350F);border:1px solid #F59E0B;margin-top:12px}.fg-cup>span:first-child{font-size:2.1rem}.fg-cup b{display:block;font-size:1.1rem}.fg-cup small{color:#FDE68A;font-size:.88rem}
.fg-av{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%;font-weight:900;color:#fff}.fg-av.big{width:96px;height:96px;font-size:2.2rem}.fg-score{font-size:3.2rem;font-weight:900;line-height:1.15;margin:4px 0}.fg-score small{font-size:1.4rem}.fg-start{position:sticky;bottom:calc(8px + env(safe-area-inset-bottom));z-index:4;margin:0 0 14px}.fg-start .btn-launch{box-shadow:0 8px 26px rgba(0,0,0,.55)}
.fg-rec{display:flex;flex-wrap:wrap;gap:4px 14px;padding:8px 0;border-top:1px solid #334155;line-height:1.6;font-size:.94rem}.fg-rec>.muted{min-width:110px}
.fg-trend{display:flex;align-items:flex-end;gap:6px;height:92px;margin-top:22px}.fg-trend i{flex:1;max-width:54px;background:#334155;border-radius:6px 6px 0 0;position:relative}.fg-trend i.best{background:#10B981}.fg-trend span{position:absolute;top:-19px;left:0;right:0;text-align:center;font-size:.74rem;font-style:normal;color:#CBD5E1}
.fg-shell{position:relative;width:100vw;height:100dvh;background:#020617;display:flex;flex-direction:column;gap:6px;overflow:hidden;padding:calc(6px + env(safe-area-inset-top)) 6px calc(6px + env(safe-area-inset-bottom));touch-action:none;user-select:none;-webkit-user-select:none}
.fg-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 6px;font-size:.95rem}.fg-bar strong{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fg-clock{min-width:74px;text-align:right;font-size:1.5rem;font-weight:900;font-variant-numeric:tabular-nums;color:#FDE68A}.fg-clock.hurry{color:#FCA5A5}
.fg-row{flex:1 1 0;min-height:0;display:flex;gap:6px}.fg-pane{flex:1 1 0;min-width:0;display:flex;flex-direction:column;background:#0B1220;border:3px solid var(--p);border-radius:16px;overflow:hidden}.fg-pane.rot-180{transform:rotate(180deg)}
.fg-head{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 12px;min-height:42px;font-size:1.05rem;background:rgba(255,255,255,.05)}.fg-info{margin-left:auto;display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-weight:700}.fg-info b{font-size:1.45rem}.fg-info small{color:#FCA5A5;font-size:.86rem}.n1 .fg-info{margin:0 auto}.fg-next.red{color:#FCA5A5}.fg-next.blue{color:#93C5FD}
.fg-chip{padding:4px 12px;border-radius:999px;border:2px solid var(--p);font-size:.95rem;opacity:.75}.fg-chip.on{background:var(--p);opacity:1;color:#fff}
.fg-area{flex:1 1 0;min-height:0;display:flex;align-items:center;justify-content:center;padding:4px}.fg-grid{display:grid;font-size:calc(var(--c1,60px)*.44)}
.fg-cell{min-height:0;min-width:0;padding:0;background:#1E293B;border:2px solid #475569;border-radius:14%/14%;font-weight:900;font-size:inherit;line-height:1;display:flex;align-items:center;justify-content:center;touch-action:none;color:#F8FAFC;overflow:hidden}
.fg-cell.long{font-size:.78em}.fg-cell.vlong{font-size:.62em}.fg-cell.red{background:#991B1B;border-color:#FCA5A5}.fg-cell.blue{background:#1E40AF;border-color:#93C5FD;border-style:dashed}.fg-cell.off{opacity:.22}.fg-cell.star{color:#334155;border-color:transparent;background:none}.fg-cell.sel{background:#0C4A6E;border-color:#38BDF8}
.fg-cell.bad{background:#7F1D1D!important;border-color:#FCA5A5!important;animation:fgShake .3s}@keyframes fgShake{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.fg-cell.pad{background:var(--p);border-color:rgba(255,255,255,.25);opacity:.42;color:rgba(255,255,255,.9)}.fg-cell.pad.lit{opacity:1;box-shadow:0 0 28px var(--p);border-color:#fff}.fg-cell.sq.lit{background:#38BDF8;border-color:#E0F2FE}.fg-cell.sky{background:#0F172A;border-color:#1E293B;font-size:1.25em}.fg-cell.sky.full{background:#1E293B}.fg-cell.sky.lit{background:#065F46}
.fg-cell.card{background:linear-gradient(135deg,#334155,#1E293B);font-size:calc(var(--c1,80px)*.2);line-height:1.15}.fg-cell.card.pic{font-size:calc(var(--c1,80px)*.5)}.fg-cell.card.up{background:#F8FAFC;color:#0F172A;border-color:#94A3B8}.fg-cell.card.up span{padding:2px;overflow-wrap:anywhere;text-align:center}.fg-cell.card.got{border:4px solid var(--p,#10B981);opacity:.72}
.fg-stroop,.fg-count2,.fg-type{width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--h,400px)*.03)}.fg-rule{font-weight:900;padding:4px 16px;border-radius:999px;background:#1E293B;font-size:clamp(.9rem,calc(var(--q,300px)*.05),1.3rem)}.fg-rule.word{background:#78350F;color:#FDE68A}.fg-word{font-weight:900;font-size:clamp(2rem,calc(var(--q,300px)*.19),6rem);line-height:1.25}
.fg-keys{display:grid;gap:8px;width:min(100%,560px)}.fg-cell.key{border-radius:14px;min-height:clamp(44px,calc(var(--h,400px)*.13),84px);font-size:clamp(1rem,calc(var(--q,300px)*.06),1.6rem)}.fg-grid .fg-cell.key{min-height:0;font-size:1em}
.fg-count2 svg{width:min(var(--w,300px),calc(var(--h,400px)*.68));height:auto}.fg-big{text-align:center;font-weight:900;font-size:clamp(2.4rem,calc(var(--q,300px)*.17),6rem);letter-spacing:.06em;line-height:1.2}.fg-big small{display:block;font-size:1.1rem;letter-spacing:0;color:#CBD5E1}
.fg-slots{display:flex;gap:5px;justify-content:center;flex-wrap:wrap}.fg-slots i{font-style:normal;font-weight:900;font-size:1.4rem;width:32px;height:42px;border-bottom:4px solid #38BDF8;display:flex;align-items:center;justify-content:center}.fg-spell{text-align:center}.fg-spell>div{display:flex;gap:4px;justify-content:center;flex-wrap:wrap}.fg-spell .fg-si{font-size:clamp(1.1rem,calc(var(--q,300px)*.07),2rem);font-weight:800;margin:0 0 6px}.fg-spell i{font-style:normal;font-weight:900;font-size:clamp(1rem,calc(var(--q,300px)*.07),2.2rem);min-width:1.15em;padding:2px 0;border-bottom:4px solid #475569;color:#94A3B8;min-height:1.6em}.fg-spell i.on{border-color:#38BDF8;color:#F8FAFC}.fg-spell i.ok{border-color:#10B981;color:#6EE7B7}
.fg-arrows{letter-spacing:.08em;font-family:ui-monospace,Menlo,Consolas,monospace;color:#94A3B8}.fg-arrows b{color:inherit}.fg-cell.key.side{min-height:clamp(56px,calc(var(--h,400px)*.2),130px);font-size:clamp(1.05rem,calc(var(--q,300px)*.075),2rem)}
.fg-show{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:calc(var(--q,300px)*.03);width:min(100%,calc(var(--q,300px)*.9));background:#F8FAFC;border-radius:18px;padding:10px}.fg-show i{font-style:normal;text-align:center;font-size:calc(var(--q,300px)*.62/var(--n));line-height:1.15}.fg-picks{grid-template-columns:repeat(4,minmax(0,1fr))}.fg-picks .fg-cell.key{font-size:clamp(1.8rem,calc(var(--q,300px)*.13),3.6rem);background:#F8FAFC}.fg-picks .fg-cell.key.lit{background:#BBF7D0}
.fg-goal{font-size:1.5rem;font-weight:800;color:#FDE68A}.fg-goal b{font-size:2.2rem}
.fg-pad{width:100%;height:100%;border-radius:14px;font-size:clamp(1.5rem,calc(var(--q,300px)*.13),4rem);font-weight:900;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;touch-action:none;color:#fff}.fg-pad small{font-size:1.05rem;font-weight:700}.fg-pad.red{background:#7F1D1D}.fg-pad.green{background:#15803D}.fg-pad.blue{background:#1E3A8A}.fg-pad.grey{background:#334155;color:#CBD5E1}
.fg-count{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:7rem;font-weight:900;background:rgba(2,6,23,.72);z-index:5}
@media (max-height:480px){.fg-head{min-height:32px;padding:2px 10px;font-size:.9rem}.fg-bar .opt-btn{min-height:36px;padding:3px 12px}.fg-info b{font-size:1.15rem}}`;
const st = document.createElement("style"); st.textContent = css; if (document.head && document.head.appendChild) document.head.appendChild(st);
})();
