'use strict';
// =========================================================================
// AIIA FORCE v9.3.0 — GRADE 5 SCHOLARSHIP ENGINE (SINHALA FIRST)
// Every puzzle is made on the tablet (about 1 KB of SVG each), so practice never runs out and needs no internet.
// A generator returns { kind, q, en, svg?, opts:[correct, w1, w2, w3], tip }. An option is a text or { svg }.
// These are practice questions in the style of Paper I. They are not official past-paper questions.
// =========================================================================
(function(){
  let rnd = Math.random;
  const R = n => Math.floor(rnd() * n), ri = (a, b) => a + R(b - a + 1), pick = a => a[R(a.length)];
  const mix = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = R(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const some = (a, n) => mix(a).slice(0, n);
  // three different wrong numbers near the answer
  function near(ans, hints, min){
    const lo = min === undefined ? 1 : min, set = new Set();
    (hints || []).forEach(h => { if (h !== ans && h >= lo && set.size < 3) set.add(h); });
    let step = 1; while (set.size < 3) { const c = ans + (R(2) ? step : -step); if (c >= lo && c !== ans) set.add(c); step++; if (step > 60) step = 1; }
    return Array.from(set).slice(0, 3);
  }
  const INK = "#0F172A", BLUE = "#2563EB", ORANGE = "#F59E0B", MUTE = "#94A3B8";
  const fig = (w, h, inner, label) => `<svg class="iq-svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label || "රූපය"}"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="10" fill="#F8FAFC" stroke="#CBD5E1"/>${inner}</svg>`;
  const NAMES = ["නිමල්", "අමල්", "කමල්", "සුනිල්", "රුවන්", "අමායා", "නදීශා", "යූසුෆ්", "අමීනා", "මරියම්"];
  const DAYS = ["සඳුදා", "අඟහරුවාදා", "බදාදා", "බ්‍රහස්පතින්දා", "සිකුරාදා", "සෙනසුරාදා", "ඉරිදා"];
  const pad = n => String(n).padStart(2, "0"), hhmm = m => { m = ((m % 1440) + 1440) % 1440; return Math.floor(m / 60) + "." + pad(m % 60); };

  // --- figures -------------------------------------------------------------
  // shapes without any symmetry: every turn and every mirror image looks different
  const SHAPES = [
    `<path d="M34,82 V20 H70 M34,48 H60" fill="none" stroke="${INK}" stroke-width="10"/>`,
    `<path d="M32,18 V82 H68" fill="none" stroke="${INK}" stroke-width="10"/><circle cx="62" cy="34" r="9" fill="${ORANGE}"/>`,
    `<path d="M50,84 V22 M50,22 L74,38 L50,52" fill="${BLUE}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><circle cx="34" cy="74" r="7" fill="${ORANGE}"/>`,
    `<rect x="24" y="24" width="52" height="52" fill="none" stroke="${INK}" stroke-width="6"/><rect x="27" y="27" width="22" height="22" fill="${BLUE}"/><circle cx="64" cy="37" r="7" fill="${ORANGE}"/>`,
    `<path d="M22,30 H78 L50,80 Z" fill="none" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><circle cx="37" cy="41" r="7" fill="${ORANGE}"/>`
  ];
  const turned = (s, a, mirror) => fig(100, 100, `<g transform="rotate(${a} 50 50)${mirror ? " translate(100 0) scale(-1 1)" : ""}">${s}</g>`);
  const S = (svg, key) => ({ svg, key });

  function kRotate(){
    const s = pick(SHAPES), a = pick([90, 180, 270]), ccw = a !== 180 && R(3) === 0, real = ccw ? 360 - a : a;
    const word = a === 180 ? "අඩක් (180°)" : (ccw ? "වාමාවර්තව (ඔරලෝසු කටු යන අතට විරුද්ධව) " : "දක්ෂිණාවර්තව (ඔරලෝසු කටු යන අතට) ") + a + "°";
    const others = mix([0, 90, 180, 270].filter(x => x !== real)).slice(0, 2);
    return { kind: "fig", q: `මෙම රූපය ${word}${a === 180 ? "" : " ක්"} කරකැවූ විට ලැබෙන රූපය තෝරන්න.`, en: `Turn this picture ${a}° ${a === 180 ? "" : ccw ? "anticlockwise" : "clockwise"}. Which picture do you get?`, svg: turned(s, 0),
      opts: [S(turned(s, real), real), S(turned(s, others[0]), others[0]), S(turned(s, others[1]), others[1]), S(turned(s, real, true), "m" + real)], tip: "කඩදාසියක රූපය ඇඳ, කඩදාසිය ම කරකවා බලන්න." };
  }
  function kMirror(){
    const s = pick(SHAPES), water = R(2) === 0;
    const line = water ? `<line x1="8" y1="104" x2="112" y2="104" stroke="${MUTE}" stroke-width="3" stroke-dasharray="6 5"/>` : `<line x1="112" y1="6" x2="112" y2="98" stroke="${MUTE}" stroke-width="3" stroke-dasharray="6 5"/>`;
    const base = fig(120, 112, `<g transform="translate(8 4)">${s}</g>${line}`);
    const right = water ? turned(s, 180, true) : turned(s, 0, true), swap = water ? turned(s, 0, true) : turned(s, 180, true);
    return { kind: "fig", q: water ? "මෙම රූපය නිසල ජලයේ පෙනෙන අයුරු තෝරන්න." : "සිරස් කණ්ණාඩියක් අසල තැබූ විට මෙම රූපයේ ප්‍රතිබිම්බය තෝරන්න.", en: water ? "How does this picture look in still water?" : "Which is the mirror image of this picture?", svg: base,
      opts: [S(right, "a"), S(swap, "b"), S(turned(s, 0), "c"), S(turned(s, 180), "d")], tip: water ? "ජලයේ ප්‍රතිබිම්බයේ උඩ සහ යට මාරු වේ. වම සහ දකුණ මාරු නොවේ." : "කණ්ණාඩියේ වම සහ දකුණ මාරු වේ. උඩ සහ යට මාරු නොවේ." };
  }
  const poly = (n, cx, cy, r, rot) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI - Math.PI / 2 + (rot || 0); return (cx + r * Math.cos(t)).toFixed(1) + "," + (cy + r * Math.sin(t)).toFixed(1); }).join(" ");
  const shape = (n, cx, cy, r, fill) => n === 0 ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="3"/>` : `<polygon points="${poly(n, cx, cy, n === 3 ? r * 1.15 : r, n === 4 ? Math.PI / 4 : 0)}" fill="${fill}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  function kMatrix(){
    const kinds = some([0, 3, 4, 5], 3), fills = mix(["#FFFFFF", "#93C5FD", INK]), mode = R(2);
    const cell = (r, c) => mode === 0 ? { n: kinds[(r + c) % 3], f: fills[c], k: 1 } : { n: kinds[r], f: fills[r], k: c + 1 };
    const draw = (x, y, o) => o.k === 1 ? shape(o.n, x + 24, y + 24, 14, o.f) : Array.from({ length: o.k }, (_, i) => shape(o.n, x + 24 + (i - (o.k - 1) / 2) * 15, y + 24, 6.5, o.f)).join("");
    let g = ""; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { g += `<rect x="${6 + c * 50}" y="${6 + r * 50}" width="48" height="48" fill="#fff" stroke="#CBD5E1"/>`; g += r === 2 && c === 2 ? `<text x="${30 + c * 50}" y="${39 + r * 50}" font-size="26" font-weight="700" text-anchor="middle" fill="${ORANGE}">?</text>` : draw(6 + c * 50, 6 + r * 50, cell(r, c)); }
    const right = cell(2, 2), one = o => S(fig(60, 60, draw(6, 6, o)), JSON.stringify(o));
    const w = mode === 0 ? [{ n: right.n, f: fills[0], k: 1 }, { n: kinds[(kinds.indexOf(right.n) + 1) % 3], f: right.f, k: 1 }, { n: kinds[(kinds.indexOf(right.n) + 2) % 3], f: fills[1], k: 1 }] : [{ n: right.n, f: right.f, k: 2 }, { n: kinds[0], f: fills[0], k: 3 }, { n: kinds[1], f: right.f, k: 3 }];
    return { kind: "fig", q: "රටාව අනුව ප්‍රශ්නාර්ථ ලකුණ ඇති කොටුවට ගැළපෙන රූපය තෝරන්න.", en: "Which picture belongs in the empty box?", svg: fig(162, 162, g), opts: [one(right)].concat(w.map(one)), tip: mode === 0 ? "පේළියක් පාසා හැඩ තුන ම තිබේ. තීරුවක් පාසා පාට එක ම ය." : "පේළිය දිගේ ගණන 1, 2, 3 ලෙස වැඩි වේ." };
  }
  function kSeries(){
    const step = pick([45, 90, 135]), start = pick([0, 45, 90]), dot = R(2);
    const f = (i, k) => fig(62, 62, `<g transform="rotate(${start + i * step} 31 31)"><path d="M31,50 V14 M31,12 L22,25 M31,12 L40,25" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></g>` + Array.from({ length: k }, (_, j) => `<circle cx="${9 + j * 9}" cy="54" r="3.4" fill="${ORANGE}"/>`).join(""));
    const n = i => dot ? i + 1 : 0; let g = "";
    for (let i = 0; i < 4; i++) g += `<g transform="translate(${i * 68} 0)">${f(i, n(i)).replace(/<\/?svg[^>]*>/g, "")}</g>`;
    g += `<text x="${4 * 68 + 28}" y="42" font-size="30" font-weight="700" text-anchor="middle" fill="${ORANGE}">?</text>`;
    const key = (i, k) => ((start + i * step) % 360) + "/" + k, right = [4, n(4)], cand = [[3, n(4)], [5, n(4)], [4, dot ? 3 : 1], [2, n(4)], [4, dot ? 4 : 2]].filter(c => key(...c) !== key(...right)), out = [], seen = new Set();
    cand.forEach(c => { if (out.length < 3 && !seen.has(key(...c))) { seen.add(key(...c)); out.push(c); } });
    return { kind: "fig", q: "රූප රටාවේ ඊළඟට එන රූපය තෝරන්න.", en: "Which picture comes next in the pattern?", svg: `<svg class="iq-svg" viewBox="0 0 330 62" width="330" height="62" role="img" aria-label="රූප රටාව">${g}</svg>`, opts: [right].concat(out).map(c => S(f(...c), key(...c))), tip: `ඊතලය සෑම විට ම ${step}° ක් හැරේ.${dot ? " තිත් ගණන එකකින් වැඩි වේ." : ""}` };
  }
  function kCubes(){
    // heights never rise towards the viewer, so no column can hide behind another
    const w = ri(2, 3), d = ri(2, 3), h = []; for (let i = 0; i < w; i++) { h.push([]); for (let j = 0; j < d; j++) { const top = Math.min(i ? h[i - 1][j] : 3, j ? h[i][j - 1] : 3); h[i].push(Math.max(i + j === 0 ? 2 : 0, top - R(2))); } }
    let total = 0, seenTop = 0, g = ""; const ox = 20 + d * 20, oy = 14 + h[0][0] * 22, ux = [20, 11], uy = [-20, 11], uz = 22;
    const P = (x, y, z) => (ox + x * ux[0] + y * uy[0]).toFixed(0) + "," + (oy + x * ux[1] + y * uy[1] - z * uz).toFixed(0);
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { total += h[i][j]; if (h[i][j]) seenTop++; for (let k = 0; k < h[i][j]; k++) { g += `<polygon points="${P(i, j, k + 1)} ${P(i + 1, j, k + 1)} ${P(i + 1, j + 1, k + 1)} ${P(i, j + 1, k + 1)}" fill="#BFDBFE" stroke="${INK}" stroke-width="1.6"/><polygon points="${P(i, j + 1, k + 1)} ${P(i + 1, j + 1, k + 1)} ${P(i + 1, j + 1, k)} ${P(i, j + 1, k)}" fill="#60A5FA" stroke="${INK}" stroke-width="1.6"/><polygon points="${P(i + 1, j, k + 1)} ${P(i + 1, j + 1, k + 1)} ${P(i + 1, j + 1, k)} ${P(i + 1, j, k)}" fill="${BLUE}" stroke="${INK}" stroke-width="1.6"/>`; } }
    const W = 40 + (w + d) * 20, H = oy + (w + d) * 11 + 14;
    return { kind: "fig", q: "මෙම ගොඩෙහි ඝනක කීයක් තිබේ ද? (වෙනත් ඝනක යට සැඟවී ඇති ඒවා ද ගණන් කරන්න.)", en: "How many cubes are in this pile? Count the hidden ones too.", svg: fig(W, H, g), opts: [total].concat(near(total, [total - 1, total + 1, seenTop, total + 2], 2)).map(String), tip: "එක් එක් කුළුනේ උස වෙන වෙන ම ගණන් කර එකතු කරන්න." };
  }
  function kOdd(){
    if (R(2)) {
      const s = pick(SHAPES), a = mix([0, 90, 180, 270]);
      return { kind: "fig", q: "අනෙක් රූප තුනට නොගැළපෙන රූපය තෝරන්න.", en: "Which picture is different from the other three?", opts: [S(turned(s, a[0], true), "m"), S(turned(s, a[1]), 1), S(turned(s, a[2]), 2), S(turned(s, a[3]), 3)], tip: "අනෙක් තුන එක ම රූපය කරකැවූ අයුරු ය. මෙය කණ්ණාඩි ප්‍රතිබිම්බයකි." };
    }
    const ns = some([3, 4, 5, 6], 4), one = (n, k) => S(fig(84, 84, shape(n, 42, 42, 32, "#fff") + Array.from({ length: k }, (_, i) => { const t = (i / k) * 2 * Math.PI; return `<circle cx="${(42 + (k > 1 ? 12 : 0) * Math.cos(t)).toFixed(1)}" cy="${(44 + (k > 1 ? 12 : 0) * Math.sin(t)).toFixed(1)}" r="4" fill="${ORANGE}"/>`; }).join("")), n + "/" + k);
    return { kind: "fig", q: "අනෙක් රූප තුනට නොගැළපෙන රූපය තෝරන්න.", en: "Which picture does not follow the same rule?", opts: [one(ns[0], ns[0] === 6 ? 5 : ns[0] + 1), one(ns[1], ns[1]), one(ns[2], ns[2]), one(ns[3], ns[3])], tip: "පැති ගණන සහ තිත් ගණන සමාන ද කියා බලන්න." };
  }
  function kCount(){
    const m = R(3);
    if (m === 0) { const n = ri(2, 4), pts = Array.from({ length: n + 1 }, (_, i) => 14 + (i * 132) / n), t = (n * (n + 1)) / 2; return { kind: "fig", q: "මෙම රූපයේ ත්‍රිකෝණ කීයක් තිබේ ද?", en: "How many triangles are in this picture?", svg: fig(160, 120, `<path d="M80,12 L14,106 H146 Z" fill="#fff" stroke="${INK}" stroke-width="3"/>` + pts.slice(1, -1).map(x => `<line x1="80" y1="12" x2="${x}" y2="106" stroke="${INK}" stroke-width="3"/>`).join("")), opts: [t].concat(near(t, [n, t + 1, t - 1, n + 1], 1)).map(String), tip: `කුඩා ත්‍රිකෝණ ${n} කි. ඒවා එකට එකතු වී සෑදෙන විශාල ත්‍රිකෝණ ද ගණන් කරන්න. මුළු ගණන ${t}.` }; }
    if (m === 1) { const n = ri(2, 3), t = n === 2 ? 5 : 14; let g = ""; for (let i = 0; i <= n; i++) g += `<path d="M14,${14 + (i * 108) / n} H122 M${14 + (i * 108) / n},14 V122" stroke="${INK}" stroke-width="3"/>`; return { kind: "fig", q: "මෙම රූපයේ සමචතුරස්‍ර කීයක් තිබේ ද?", en: "How many squares are in this picture?", svg: fig(136, 136, g), opts: [t].concat(near(t, [n * n, n * n + 2, t + 2, t - 1], 1)).map(String), tip: n === 2 ? "කුඩා 4 ක් සහ විශාල 1 ක්: 5." : "කුඩා 9 ක්, මධ්‍යම 4 ක් සහ විශාල 1 ක්: 14." }; }
    const n = ri(3, 4), t = (n * (n + 1)) / 2; return { kind: "fig", q: "මෙම රූපයේ සෘජුකෝණාස්‍ර කීයක් තිබේ ද?", en: "How many rectangles are in this picture?", svg: fig(180, 84, `<rect x="12" y="14" width="156" height="56" fill="#fff" stroke="${INK}" stroke-width="3"/>` + Array.from({ length: n - 1 }, (_, i) => `<line x1="${12 + ((i + 1) * 156) / n}" y1="14" x2="${12 + ((i + 1) * 156) / n}" y2="70" stroke="${INK}" stroke-width="3"/>`).join("")), opts: [t].concat(near(t, [n, n + 1, t + 1, t - 1], 1)).map(String), tip: `එක් කොටුව බැගින් ${n} කි. කොටු දෙක, තුන එකට ගත් විට ලැබෙන ඒවා ද ගණන් කරන්න. මුළු ගණන ${t}.` };
  }
  function kFold(){
    const x = pick([14, 30]), y = pick([18, 50, 72]), hole = (a, b) => `<circle cx="${a}" cy="${b}" r="6" fill="${INK}"/>`, paper = h => fig(100, 90, `<rect x="6" y="6" width="88" height="78" fill="#FEF9C3" stroke="${INK}" stroke-width="2"/><line x1="50" y1="6" x2="50" y2="84" stroke="${MUTE}" stroke-dasharray="5 4" stroke-width="2"/>` + h.map(p => hole(...p)).join(""));
    const fx = 50 + x, mx = 50 - x, my = y === 50 ? 22 : 90 - y, x2 = x === 30 ? 14 : 30;
    const first = fig(100, 90, `<rect x="50" y="6" width="44" height="78" fill="#FDE68A" stroke="${INK}" stroke-width="2"/><rect x="6" y="6" width="44" height="78" fill="none" stroke="${MUTE}" stroke-dasharray="4 4"/>` + hole(fx, y));
    const wrongs = [[[fx, y]], [[fx, y], [mx, my]], [[50 + x2, y], [50 - x2, y]]];
    return { kind: "fig", q: "කඩදාසියක් මැදින් දෙකට නවා සිදුරක් විදින ලදී. කඩදාසිය දිග හැරිය විට පෙනෙන අයුරු තෝරන්න.", en: "The paper is folded in half and one hole is made. How does it look when you open it?", svg: first, opts: [S(paper([[fx, y], [mx, y]]), "ok"), S(paper(wrongs[0]), "1"), S(paper(wrongs[1]), "2"), S(paper(wrongs[2]), "3")], tip: "නැවූ ඉරෙන් දෙපැත්තේ, එක ම දුරින් සිදුරු දෙකක් ලැබේ." };
  }
  function kInside(){
    const a = some([0, 3, 4, 5, 6], 4), nest = (o, i) => S(fig(76, 76, shape(o, 38, 39, 29, "#fff") + shape(i, 38, 40, 10, BLUE)), o + ">" + i), strip = v => v.replace(/<\/?svg[^>]*>/g, "");
    const at = (x, s) => `<g transform="translate(${x} 0)">${strip(s.svg)}</g>`, T = (x, t) => `<text x="${x}" y="46" font-size="24" font-weight="700" text-anchor="middle" fill="${INK}">${t}</text>`;
    return { kind: "fig", q: "පළමු රූප දෙක අතර සම්බන්ධය අනුව ප්‍රශ්නාර්ථ ලකුණට ගැළපෙන රූපය තෝරන්න.", en: "The first two pictures follow a rule. Which picture follows it for the third?", svg: `<svg class="iq-svg" viewBox="0 0 330 76" width="330" height="76" role="img" aria-label="රූප සම්බන්ධය"><rect x="1" y="1" width="328" height="74" rx="10" fill="#F8FAFC"/>${at(0, nest(a[0], a[1]))}${T(86, "→")}${at(96, nest(a[1], a[0]))}${T(184, ";")}${at(194, nest(a[2], a[3]))}${T(281, "→")}<text x="308" y="50" font-size="30" font-weight="700" text-anchor="middle" fill="${ORANGE}">?</text></svg>`,
      opts: [nest(a[3], a[2]), nest(a[2], a[3]), nest(a[3], a[1]), nest(a[0], a[2])], tip: "පිටත හැඩය ඇතුළට යයි. ඇතුළත හැඩය පිටතට එයි." };
  }
  const clock = (m, mir) => { const h = ((m / 60) % 12) * 30, mm = (m % 60) * 6, L = (a, r, w, c) => { const t = ((mir ? -a : a) - 90) * Math.PI / 180; return `<line x1="50" y1="50" x2="${(50 + r * Math.cos(t)).toFixed(1)}" y2="${(50 + r * Math.sin(t)).toFixed(1)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`; }; return fig(100, 100, `<circle cx="50" cy="50" r="42" fill="#fff" stroke="${INK}" stroke-width="3"/>` + Array.from({ length: 12 }, (_, i) => { const t = i * Math.PI / 6, r = i % 3 ? 37 : 33; return `<line x1="${(50 + r * Math.sin(t)).toFixed(1)}" y1="${(50 - r * Math.cos(t)).toFixed(1)}" x2="${(50 + 40 * Math.sin(t)).toFixed(1)}" y2="${(50 - 40 * Math.cos(t)).toFixed(1)}" stroke="${INK}" stroke-width="${i % 3 ? 2 : 4}"/>`; }).join("") + L(h, 21, 6, INK) + L(mm, 32, 4, BLUE) + `<circle cx="50" cy="50" r="4" fill="${ORANGE}"/>`, "ඔරලෝසුව"); };
  const t12 = m => { const h = Math.floor((((m % 720) + 720) % 720) / 60); return (h === 0 ? 12 : h) + "." + pad(((m % 60) + 60) % 60); };
  function kMirrorClock(){
    const real = ri(1, 11) * 60 + pick([0, 15, 20, 30, 40, 45]), shown = 720 - real, w = [shown, real + 60, shown + 60, real + 30, shown - 60].map(t12), a = t12(real);
    return { kind: "fig", q: "ඔරලෝසුවක් කණ්ණාඩියකින් බැලූ විට මෙසේ පෙනේ. සැබෑ වේලාව කීය ද?", en: "This is a clock seen in a mirror. What is the real time?", svg: clock(real, true), opts: [a].concat(Array.from(new Set(w.filter(x => x !== a))).slice(0, 3)), tip: "කණ්ණාඩියේ වම සහ දකුණ මාරු වේ. කඩදාසියේ පිටුපසින් බැලුවත් සැබෑ වේලාව පෙනේ." };
  }

  // --- numbers and logic ----------------------------------------------------
  function kNumSeries(){
    const m = R(6); let s = [], tip = "", en = "Which number comes next?";
    if (m === 0) { const a = ri(2, 20), d = ri(3, 12); s = Array.from({ length: 6 }, (_, i) => a + i * d); tip = `සෑම විට ම ${d} ක් එකතු වේ.`; }
    else if (m === 1) { const a = ri(1, 5), r = pick([2, 3]); s = Array.from({ length: 6 }, (_, i) => a * Math.pow(r, i)); tip = `සෑම විට ම ${r} න් ගුණ වේ.`; }
    else if (m === 2) { const a = ri(1, 9), p = ri(2, 6), q = ri(1, 5) + (p === 1 ? 1 : 0); s = [a]; for (let i = 0; i < 5; i++) s.push(s[i] + (i % 2 ? q : p)); if (p === q) return kNumSeries(); tip = `මාරුවෙන් මාරුවට +${p} සහ +${q}.`; }
    else if (m === 3) { const a = ri(1, 8), b = ri(1, 3); s = [a]; for (let i = 0; i < 5; i++) s.push(s[i] + b + i); tip = `වෙනස එකකින් වැඩි වේ: +${b}, +${b + 1}, +${b + 2}...`; }
    else if (m === 4) { const a = ri(1, 4); s = Array.from({ length: 6 }, (_, i) => (a + i) * (a + i)); tip = "වර්ග සංඛ්‍යා: එක ම සංඛ්‍යාව දෙවරක් ගුණ කරන්න."; }
    else { const a = ri(60, 99), d = ri(4, 9); s = Array.from({ length: 6 }, (_, i) => a - i * d); tip = `සෑම විට ම ${d} ක් අඩු වේ.`; }
    const mid = R(3) === 0, at = mid ? 3 : 5, ans = s[at], g = Math.abs(s[at] - s[at - 1]) || 2;
    return { kind: "num", q: (mid ? "හිස්තැනට ගැළපෙන සංඛ්‍යාව කුමක් ද?" : "ඊළඟට එන සංඛ්‍යාව කුමක් ද?") + "\n" + s.map((v, i) => i === at ? "___" : v).join(", "), en: mid ? "Which number is missing?" : en, opts: [ans].concat(near(ans, [ans + 1, ans - 1, ans + g, ans + 2], 0)).map(String), tip };
  }
  function kShare(){
    const a = pick(NAMES), b = pick(NAMES.filter(x => x !== a)); const thing = pick(["අඹ ගෙඩි", "බෝල", "පබළු", "මුද්දර"]);
    if (R(2)) { const p = ri(1, 4), q = ri(p + 1, 6), u = ri(3, 9), t = (p + q) * u; return { kind: "num", q: `${thing} ${t} ක් ${a} සහ ${b} අතර ${p}:${q} අනුපාතයට බෙදේ. ${b}ට ලැබෙන ගණන කීය ද?`, en: `${t} things are shared in the ratio ${p}:${q}. How many does the second child get?`, opts: [q * u].concat(near(q * u, [p * u, t - q, (q - 1) * u, (q + 1) * u])).map(String), tip: `මුළු කොටස් ${p} + ${q} = ${p + q}. එක් කොටසක් ${t} ÷ ${p + q} = ${u}. පිළිතුර ${q} × ${u} = ${q * u}.` }; }
    const d = ri(2, 9), x = ri(6, 25), t = 2 * x + d; return { kind: "num", q: `${thing} ${t} ක් දෙදෙනකුට බෙදා දෙන ලදී. ${a}ට, ${b}ට වඩා ${d} ක් වැඩියෙන් ලැබුණි. ${a}ට ලැබුණු ගණන කීය ද?`, en: `${t} things are shared between two children. The first gets ${d} more than the second. How many does the first get?`, opts: [x + d].concat(near(x + d, [x, Math.floor(t / 2), x + d + 1, t - d])).map(String), tip: `පළමුව ${d} ක් අඩු කරන්න: ${t} − ${d} = ${2 * x}. දෙකට බෙදන්න: ${x}. ඉන්පසු ${d} ක් එකතු කරන්න: ${x + d}.` };
  }
  function kTime(){
    if (R(3) === 0) { const m = ri(1, 11) * 60 + pick([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]), a = t12(m), sw = (() => { const h = Math.floor(m / 60) % 12, mi = m % 60; return t12((Math.round(mi / 5) % 12) * 60 + h * 5); })(), w = Array.from(new Set([sw, t12(m + 60), t12(m - 60), t12(m + 5), t12(m + 30)].filter(x => x !== a))).slice(0, 3); return { kind: "num", q: "ඔරලෝසුවේ වේලාව කීය ද?", en: "What time is it?", svg: clock(m), opts: [a].concat(w), tip: "කෙටි කටුව පැය පෙන්වයි. දිග කටුව මිනිත්තු පෙන්වයි." }; }
    const s = ri(6, 16) * 60 + pick([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]), d = pick([25, 35, 40, 45, 50, 55, 70, 80, 95, 110]), e = s + d;
    if (R(2)) return { kind: "num", q: `පාඩමක් ${hhmm(s)} ට ආරම්භ වී මිනිත්තු ${d} ක් පවතී. එය අවසන් වන්නේ කීයට ද?`, en: `A lesson starts at ${hhmm(s)} and lasts ${d} minutes. When does it end?`, opts: [hhmm(e), hhmm(e + 10), hhmm(e - 10), hhmm(e + 60)], tip: `මිනිත්තු 60 ක් පැයකි. ${hhmm(s)} සිට මිනිත්තු ${d} ක් ඉදිරියට ගණන් කරන්න.` };
    return { kind: "num", q: `දුම්රියක් ${hhmm(s)} ට පිටත් වී ${hhmm(e)} ට ළඟා විය. ගමනට ගත වූ කාලය මිනිත්තු කීය ද?`, en: `A train leaves at ${hhmm(s)} and arrives at ${hhmm(e)}. How many minutes does it take?`, opts: [d].concat(near(d, [d + 10, d - 10, d + 40, d + 5], 5)).map(String), tip: "පළමුව ඊළඟ පැය දක්වා ගණන් කරන්න. ඉන්පසු ඉතිරි මිනිත්තු එකතු කරන්න." };
  }
  function kCalendar(){
    if (R(2)) { const d = R(7), n = ri(9, 60), a = DAYS[(d + n) % 7]; return { kind: "num", q: `අද ${DAYS[d]} නම්, දින ${n} කට පසු එළඹෙන්නේ කවර දිනය ද?`, en: `If today is day ${d + 1} of the week (Monday = 1), which day comes after ${n} days?`, opts: [a].concat(some(DAYS.filter(x => x !== a), 3)), tip: `${n} න් 7 බැගින් ඉවත් කරන්න. ඉතිරිය ${n % 7}. ${DAYS[d]} සිට දින ${n % 7} ක් ගණන් කරන්න.` }; }
    const f = R(7), day = ri(10, 28), a = DAYS[(f + day - 1) % 7]; return { kind: "num", q: `මාසයක 1 වැනි දා ${DAYS[f]} දිනයකි. එම මාසයේ ${day} වැනි දා කවර දිනයක් ද?`, en: `The 1st of a month is ${["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"][f]}. Which day is the ${day}th?`, opts: [a].concat(some(DAYS.filter(x => x !== a), 3)), tip: `1, 8, 15, 22 සහ 29 වැනි දා එක ම දිනය ය. එතැනින් ඉදිරියට ගණන් කරන්න.` };
  }
  function kQueue(){
    const n = pick(NAMES), f = ri(4, 12), b = ri(4, 12), t = f + b - 1;
    if (R(2)) return { kind: "num", q: `පෝලිමක ${n} ඉදිරියේ සිට ${f} වැනියා ය. පසුපස සිට ${b} වැනියා ය. පෝලිමේ සිටින මුළු ගණන කීය ද?`, en: `A child is number ${f} from the front and number ${b} from the back. How many people are in the queue?`, opts: [t].concat(near(t, [t + 1, t - 1, t + 2])).map(String), tip: `${f} + ${b} − 1 = ${t}. ${n} දෙවරක් ගණන් නොවන සේ 1 ක් අඩු කරන්න.` };
    return { kind: "num", q: `ළමයි ${t} දෙනකු සිටින පෝලිමක ${n} ඉදිරියේ සිට ${f} වැනියා ය. ඔහුට හෝ ඇයට පසුපසින් කී දෙනෙක් සිටිත් ද?`, en: `There are ${t} children in a queue and one child is number ${f} from the front. How many are behind?`, opts: [t - f].concat(near(t - f, [t - f + 1, t - f - 1, f])).map(String), tip: `${t} − ${f} = ${t - f}.` };
  }
  const DIR = ["උතුර", "නැගෙනහිර", "දකුණ", "බටහිර"];
  function kDirection(){
    const n = pick(NAMES);
    if (R(2)) { const s = R(4), t = pick([[1, "දකුණු අත පැත්තට 90° ක්"], [3, "වම් අත පැත්තට 90° ක්"], [2, "පිටුපසට (180° ක්)"]]), u = pick([[1, "දකුණු අත පැත්තට 90° ක්"], [3, "වම් අත පැත්තට 90° ක්"]]), a = (s + t[0] + u[0]) % 4; return { kind: "log", q: `${n} ${DIR[s]} දෙසට මුහුණලා සිටී. පළමුව ${t[1]} ද, ඉන්පසු ${u[1]} ද හැරේ. දැන් මුහුණලා සිටින්නේ කුමන දිශාවට ද?`, en: "The child turns twice. Which way is the child facing now?", opts: [DIR[a]].concat(mix(DIR.filter((_, i) => i !== a))), tip: "කඩදාසියේ කුරුසයක් ඇඳ, උතුර ඉහළින් ලියා ගන්න. පියවරෙන් පියවර හැරෙන්න." }; }
    const a = ri(2, 9) * 10, b = ri(2, 9) * 10, s = pick([0, 2]), e = pick([1, 3]); return { kind: "log", q: `${n} නිවසේ සිට ${DIR[s]}ට මීටර ${a} ක් ද, එතැනින් ${DIR[e]}ට මීටර ${b} ක් ද, එතැනින් ${DIR[(s + 2) % 4]}ට මීටර ${a} ක් ද ගියේ ය. දැන් සිටින්නේ නිවසේ සිට කොපමණ දුරකින්, කුමන දිශාවෙන් ද?`, en: "Three walks. How far is the child from home, and in which direction?", opts: [`මීටර ${b}, ${DIR[e]}`, `මීටර ${b}, ${DIR[(e + 2) % 4]}`, `මීටර ${a}, ${DIR[s]}`, `මීටර ${a * 2 + b}, ${DIR[e]}`], tip: `${DIR[s]}ට ගිය දුර සහ ආපසු ආ දුර සමාන ය. ඉතිරි වන්නේ ${DIR[e]}ට ගිය මීටර ${b} පමණි.` };
  }
  function kAge(){
    if (R(2)) { const c = ri(5, 12), k = ri(3, 5); return { kind: "num", q: `තාත්තාගේ වයස පුතාගේ වයස මෙන් ${k} ගුණයකි. පුතාගේ වයස අවුරුදු ${c} කි. දෙදෙනාගේ වයස්වල එකතුව කීය ද?`, en: `A father is ${k} times as old as his son. The son is ${c}. What is the sum of their ages?`, opts: [c * (k + 1)].concat(near(c * (k + 1), [c * k, c + k, c * (k + 1) - c, c * (k + 1) + 5])).map(String), tip: `තාත්තා: ${c} × ${k} = ${c * k}. එකතුව: ${c * k} + ${c} = ${c * (k + 1)}.` }; }
    const a = ri(8, 14), d = ri(2, 6), y = ri(3, 9), n = some(NAMES, 2); return { kind: "num", q: `${n[0]}ගේ වයස අවුරුදු ${a} කි. ${n[1]}, ${n[0]}ට වඩා අවුරුදු ${d} කින් බාල ය. තව අවුරුදු ${y} කින් ${n[1]}ගේ වයස කීය ද?`, en: `One child is ${a}. The other is ${d} years younger. How old will the younger one be in ${y} years?`, opts: [a - d + y].concat(near(a - d + y, [a + d + y, a + y, a - d, a - d + y + 1])).map(String), tip: `දැන් වයස ${a} − ${d} = ${a - d}. තව අවුරුදු ${y} කින් ${a - d} + ${y} = ${a - d + y}.` };
  }
  const CAT = {
    "පලතුරු": ["අඹ", "කෙසෙල්", "පේර", "පැපොල්", "අන්නාසි", "දොඩම්"], "එළවළු": ["කැරට්", "බෝංචි", "වම්බටු", "රාබු", "බණ්ඩක්කා"], "කුරුල්ලෝ": ["කපුටා", "මොනරා", "ගිරවා", "පරවියා", "බකමූණා"],
    "වනයේ සත්තු": ["අලියා", "කොටියා", "වලසා", "මුවා", "නරියා"], "කෘමීන්": ["මීමැස්සා", "මදුරුවා", "කූඹියා", "සමනලයා", "කැරපොත්තා"], "වාහන": ["බස් රථය", "පාපැදිය", "දුම්රිය", "ලොරිය", "නැව"],
    "ගෘහ භාණ්ඩ": ["පුටුව", "මේසය", "ඇඳ", "අල්මාරිය", "බංකුව"], "ලියන උපකරණ": ["පෑන", "පැන්සල", "මකනය", "කෝදුව"], "ශරීරයේ කොටස්": ["ඇස", "කන", "නාසය", "අත", "කකුල"],
    "රැකියා": ["ගුරුවරයා", "වෛද්‍යවරයා", "ගොවියා", "ධීවරයා", "වඩුවා"], "නගර": ["කොළඹ", "මහනුවර", "ගාල්ල", "යාපනය", "මාතර"], "හැඩ": ["ත්‍රිකෝණය", "සමචතුරස්‍රය", "වෘත්තය", "සෘජුකෝණාස්‍රය"],
    "ඇඳුම්": ["කමිසය", "සාරිය", "සරම", "ගවුම", "කලිසම"], "සංගීත භාණ්ඩ": ["බටනලාව", "බෙරය", "වයලීනය", "ගිටාරය"], "සතියේ දින": ["සඳුදා", "බදාදා", "සිකුරාදා", "ඉරිදා"], "මාස": ["ජනවාරි", "මාර්තු", "ජුනි", "ඔක්තෝබර්"]
  };
  function kOddWord(){ const k = some(Object.keys(CAT), 2), odd = pick(CAT[k[1]]), w = some(CAT[k[0]], 3); return { kind: "log", q: "අනෙක් වචනවලට නොගැළපෙන වචනය තෝරන්න.\n" + mix(w.concat([odd])).join(", "), en: "Which word does not belong with the others?", opts: [odd].concat(w), tip: `අනෙක් තුන ${k[0]}. "${odd}" අයත් වන්නේ ${k[1]} යන කාණ්ඩයට ය.` }; }
  const REL = [
    [["මීමැස්සා", "මී වදය"], ["කුරුල්ලා", "කූඩුව"], ["මකුළුවා", "මකුළු දැල"], ["සිංහයා", "ගුහාව"], ["ගවයා", "ගව ගාල"]],
    [["ගුරුවරයා", "පාසල"], ["වෛද්‍යවරයා", "රෝහල"], ["ගොවියා", "කුඹුර"], ["ධීවරයා", "මුහුද"], ["නියමුවා", "ගුවන් යානය"]],
    [["උස", "මිටි"], ["දිග", "කෙටි"], ["උණුසුම්", "සීතල"], ["දහවල", "රාත්‍රිය"], ["ලොකු", "කුඩා"], ["ආරම්භය", "අවසානය"]],
    [["ඔරලෝසුව", "වේලාව"], ["උෂ්ණත්වමානය", "උෂ්ණත්වය"], ["තරාදිය", "බර"], ["කෝදුව", "දිග"]],
    [["ඇස", "පෙනීම"], ["කන", "ඇසීම"], ["නාසය", "සුවඳ"], ["දිව", "රසය"]],
    [["පිටුව", "පොත"], ["ඇඟිල්ල", "අත"], ["දිනය", "සතිය"], ["මාසය", "වර්ෂය"], ["තත්පරය", "මිනිත්තුව"], ["කොළය", "ගස"]],
    [["ඉන්දියාව", "නවදිල්ලිය"], ["ජපානය", "ටෝකියෝ"], ["ප්‍රංශය", "පැරිස්"], ["ඊජිප්තුව", "කයිරෝ"]]
  ];
  function kAnalogy(){ const L = pick(REL), s = some(L, 4), wrong = [s[0][1], s[2][1], s[3][1]]; return { kind: "log", q: `පළමු වචන යුගලයේ සම්බන්ධය අනුව හිස්තැනට ගැළපෙන වචනය තෝරන්න.\n${s[0][0]} : ${s[0][1]}   ⇒   ${s[1][0]} : ___`, en: "The first two words have a link. Find the word that gives the same link.", opts: [s[1][1]].concat(wrong), tip: `සම්බන්ධය වාක්‍යයකින් කියන්න. ${s[0][0]} සමඟ ${s[0][1]} යෙදෙන පරිදි ම ${s[1][0]} සමඟ ${s[1][1]} යෙදේ.` }; }
  const CODEW = ["නගර", "මකර", "සරල", "ගමන", "වසර", "පහන", "අහස", "සතර", "අතර", "කතර", "රබර", "සමය", "වනය", "අලස", "පලස"];
  function kCode(){
    const w = pick(CODEW), L = Array.from(new Set(w.split(""))), extra = "නගරමකසලවහතබයපඅ".split("").filter(c => !L.includes(c)); const all = mix(L.concat(some(extra, 5 - L.length))), num = some([1, 2, 3, 4, 5, 6, 7, 8, 9], all.length), map = {}; all.forEach((c, i) => { map[c] = num[i]; });
    const code = x => x.split("").map(c => map[c]).join(""), ans = code(w), key = all.map(c => c + " = " + map[c]).join(", "), set = new Set(); let guard = 0;
    while (set.size < 3 && guard++ < 200) { const v = mix(ans.split("")).join(""); const z = v === ans || set.has(v) ? ans.slice(0, -1) + pick(num) : v; if (z !== ans) set.add(z); }
    return { kind: "log", q: `${key} නම්, "${w}" යන වචනයේ කේතය කුමක් ද?`, en: "Each letter has a number. What is the code of the word?", opts: [ans].concat(Array.from(set)), tip: w.split("").map(c => c + " = " + map[c]).join(", ") + ". පිළිවෙළ වෙනස් නොකර ලියන්න." };
  }
  function kPrice(){ const [t, u] = pick([["පැන්සල්", 5], ["පොත්", 20], ["අඹ ගෙඩි", 10], ["මකන", 5]]), p = ri(3, 14) * u, a = ri(2, 6), b = ri(a + 1, 9); return { kind: "num", q: `${t} ${a} ක මිල රු. ${a * p} නම්, එවැනි ම ${t} ${b} ක මිල කීය ද?`, en: `${a} of them cost Rs. ${a * p}. How much do ${b} cost?`, opts: [b * p].concat(near(b * p, [a * p + b, (b + 1) * p, (b - 1) * p, a * p + p])).map(v => "රු. " + v), tip: `එකක මිල ${a * p} ÷ ${a} = ${p}. ${b} ක මිල ${b} × ${p} = ${b * p}.` }; }
  function kOrder(){ const n = some(NAMES, 4), top = R(2), [w, x] = pick([["උස", "උස"], ["බර", "බර"]]); const st = mix([`${n[0]} ${n[1]}ට වඩා ${w} ය.`, `${n[1]} ${n[2]}ට වඩා ${w} ය.`, `${n[2]} ${n[3]}ට වඩා ${w} ය.`]); return { kind: "log", q: st.join(" ") + ` මේ හතර දෙනා අතුරෙන් ${top ? "වැඩියෙන් ම" : "අඩුවෙන් ම"} ${x} කවුද?`, en: `Three comparisons. Who is the ${top ? "most" : "least"} ${w === "උස" ? "tall" : "heavy"}?`, opts: top ? [n[0], n[1], n[2], n[3]] : [n[3], n[2], n[1], n[0]], tip: `පිළිවෙළ: ${n.join(" > ")}` }; }
  function kChange(){ const c = ri(2, 5), p = ri(5, 19) * 5, t = c * p, note = t < 95 ? 100 : t < 480 ? 500 : 1000; return { kind: "num", q: `රු. ${p} බැගින් වන පොත් ${c} ක් මිල දී ගෙන රු. ${note} නෝට්ටුවක් දුන් විට ඉතිරි මුදල කීය ද?`, en: `${c} books cost Rs. ${p} each. How much change do you get from Rs. ${note}?`, opts: [note - t].concat(near(note - t, [note - t + 10, note - t - 5, note - p, t], 0)).map(v => "රු. " + v), tip: `පොත්වල මිල ${c} × ${p} = ${t}. ඉතිරිය ${note} − ${t} = ${note - t}.` }; }
  function kCuts(){
    if (R(2)) { const l = ri(3, 9), n = ri(4, 9); return { kind: "log", q: `මීටර ${l * n} ක් දිග ලණුවක් මීටර ${l} බැගින් වූ කොටස්වලට කැපීමට කී වරක් කැපිය යුතු ද?`, en: `A rope of ${l * n} m is cut into pieces of ${l} m. How many cuts are needed?`, opts: [n - 1].concat(near(n - 1, [n, n + 1, n - 2])).map(String), tip: `කොටස් ගණන ${l * n} ÷ ${l} = ${n}. කැපුම් ගණන කොටස් ගණනට වඩා එකක් අඩු ය.` }; }
    const g = ri(3, 10), n = ri(6, 12); return { kind: "log", q: `පාරක් දිගේ ගස් ${n} ක් පේළියට සිටුවා ඇත. ගස් දෙකක් අතර දුර මීටර ${g} කි. පළමු ගසත් අවසාන ගසත් අතර දුර කීය ද?`, en: `${n} trees stand in a row, ${g} m apart. How far is it from the first tree to the last?`, opts: [g * (n - 1)].concat(near(g * (n - 1), [g * n, g * (n - 2), g * (n + 1)])).map(v => "මීටර " + v), tip: `ගස් ${n} ක් අතර පරතර ${n - 1} කි. ${n - 1} × ${g} = ${g * (n - 1)}.` };
  }
  function kWeigh(){ const a = ri(2, 6), b = ri(2, 5), t = [pick(["කොමඩු", "පැපොල්", "අන්නාසි"]), pick(["දොඩම්", "අඹ", "පේර"]), pick(["නාරං", "රඹුටන්"])]; return { kind: "log", q: `${t[0]} ගෙඩියක බර ${t[1]} ගෙඩි ${a} ක බරට සමාන ය. ${t[1]} ගෙඩියක බර ${t[2]} ගෙඩි ${b} ක බරට සමාන ය. ${t[0]} ගෙඩියක බරට සමාන වන්නේ ${t[2]} ගෙඩි කීයක් ද?`, en: "Fruits on a balance. How many of the smallest fruit weigh the same as the largest one?", opts: [a * b].concat(near(a * b, [a + b, a * b + a, a * b - b, a * b + 1])).map(String), tip: `${a} × ${b} = ${a * b}.` }; }
  function kOddNumber(){
    const m = R(3); let good = [], odd = 0, why = "";
    if (m === 0) { const d = ri(4, 9), k = some([2, 3, 4, 5, 6, 7, 8, 9, 10], 3); good = k.map(x => x * d); odd = ri(2, 10) * d + ri(1, d - 1); why = `අනෙක් තුන ${d} හි ගුණාකාර ය.`; }
    else if (m === 1) { const k = some([2, 3, 4, 5, 6, 7, 8, 9], 4); good = k.slice(0, 3).map(x => x * x); odd = k[3] * k[3] + 2; why = "අනෙක් තුන වර්ග සංඛ්‍යා ය."; }
    else { good = some([13, 17, 19, 23, 29, 31, 37, 41, 43], 3); odd = pick([15, 21, 27, 33, 35, 39, 45]); why = "අනෙක් තුන ප්‍රථමක සංඛ්‍යා ය. ඒවා බෙදිය හැක්කේ 1 න් සහ එම සංඛ්‍යාවෙන් පමණි."; }
    return { kind: "num", q: "අනෙක් සංඛ්‍යාවලට නොගැළපෙන සංඛ්‍යාව තෝරන්න.\n" + mix(good.concat([odd])).join(", "), en: "Which number does not follow the same rule as the others?", opts: [odd].concat(good).map(String), tip: why };
  }

  const FIG = [kRotate, kMirror, kMatrix, kSeries, kCubes, kOdd, kCount, kFold, kInside, kMirrorClock], NUM = [kNumSeries, kShare, kTime, kCalendar, kQueue, kAge, kPrice, kChange, kOddNumber], LOG = [kDirection, kOddWord, kAnalogy, kCode, kOrder, kCuts, kWeigh];
  const okOpts = p => { const k = p.opts.map(o => typeof o === "object" ? String(o.key) : String(o)); return k.length === 4 && new Set(k).size === 4 && !k.some(x => x.includes("undefined") || x.includes("NaN")); };
  function make(fn){ for (let i = 0; i < 40; i++) { const p = fn(); if (okOpts(p)) { p.gen = fn.name; return p; } } throw new Error("no valid puzzle: " + fn.name); }
  const byKind = { all: FIG.concat(NUM, LOG), fig: FIG, num: NUM, log: LOG };
  // A paper: 40 questions, 14 with pictures, easier kinds first, no kind more than three times
  function paper(){
    const plan = mix(FIG).concat(some(FIG, 4)), rest = mix(NUM).concat(mix(NUM), mix(LOG), some(LOG, 1)).slice(0, 26), list = [];
    for (let i = 0; i < 40; i++) list.push(i % 3 === 1 && plan.length ? plan.shift() : (rest.shift() || plan.shift()));
    return list.map(make);
  }
  window.AIIA_IQ = { make: k => make(pick(byKind[k] || byKind.all)), paper, kinds: byKind, makeKind: make,
    seed: n => { if (n === null) { rnd = Math.random; return; } let s = n | 0; rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; } };
})();
