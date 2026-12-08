'use strict';
// =========================================================================
// AIIA FORCE v9.0.2 — MODULAR ROLLING ENGINES
// Offline Pack Manager, Simplified 5-Door Home, Zero-XP Award Cabinet,
// Screen-Free Parent Host Studio, Sinhala-First Procedural SVG Spatial IQ,
// Reading Shadowing / Study Superpowers, and Triple I Phonics + Sleepy World
// =========================================================================

function getPacksCacheName() {
  return (window.AIIA_CONFIG && window.AIIA_CONFIG.packsCache) || "aiia-force-v9-0-2-packs";
}

// Monotonic render token to prevent stale async fetch() callbacks from hijacking the DOM
let v9RenderSeq = 0;

// --- A. SIMPLIFIED 5-DOOR STUDENT HOME + ZERO-XP + CO-OP QUEST BAR ---
window.renderV9StudentHome = function(root) {
  const st = state.students[activeUserIdx] || state.students[0];
  const hideXp = state.settings.hideXpForKids !== false;
  const examOn = !!state.settings.examSeason;
  const completedCount = Object.keys(st.completedUnits || {}).length;
  const familyUnits = state.students.reduce((sum, s) => sum + Object.keys(s.completedUnits || {}).length, 0);
  const coopGoal = 20;
  const coopPct = Math.min(100, Math.round((familyUnits / coopGoal) * 100));
  const statBadge = hideXp
    ? `<span>🔥 ${st.streak || 0} Streak • 🏅 ${(st.badges || []).length} Seals</span>`
    : `<span>⭐ ${st.xp || 0} XP • 🔥 ${st.streak || 0} • 🏅 ${(st.badges || []).length}</span>`;

  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar(`${escapeHtml(st.name)} • Grade ${st.grade}`, `${statBadge} <button class="opt-btn active" onclick="openDoor('v9_award_cabinet')">🏆 Cabinet</button>`)}
      <div class="setup-body">
        <div class="setup-card" style="border-left:5px solid ${examOn ? '#EF4444' : escapeHtml(st.color)};margin-bottom:14px">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <div>
              <span class="pill-info">${examOn ? '🚨 EXAM SEASON MODE ON' : '🎯 TODAY’S 5-CARD MISSION'}</span>
              <h3 style="margin:6px 0 2px">${escapeHtml(st.mission || "Complete 1 Term 1 unit + 5 lexicon cards!")}</h3>
              <div class="muted" style="font-size:0.84rem">${completedCount} Term units sealed • ${(st.savedWords||[]).length} Word Vault items • ${(st.mistakes||[]).length} Clinic items</div>
            </div>
            <button class="opt-btn active" onclick="openDoor('${examOn ? 'exam_sim' : 'daily_warmup'}')">▶ Start Today's Mission</button>
          </div>
          <div style="margin-top:12px">
            <div style="display:flex;justify-content:space-between;font-size:0.82rem;margin-bottom:4px">
              <strong>🤝 Shared Family Co-op Quest (${familyUnits}/${coopGoal} Units)</strong>
              <span>${coopPct}%</span>
            </div>
            <div style="height:10px;background:rgba(255,255,255,.12);border-radius:999px;overflow:hidden">
              <div style="width:${coopPct}%;height:100%;background:linear-gradient(90deg,#10B981,#38BDF8)"></div>
            </div>
          </div>
        </div>

        <div class="grid-2x2" style="gap:12px">
          <button class="setup-card" style="text-align:left;cursor:pointer;border-top:4px solid #3B82F6" onclick="openDoor('v9_packs_hub')">
            <div style="font-size:1.8rem">📘</div>
            <h3 style="margin:4px 0">1. School Subjects</h3>
            <p class="muted" style="font-size:0.85rem;margin:0">Term 1 Textbook Packs • WebP Diagrams • Fast-Skip • Feynman • Notebook Mode</p>
          </button>

          <button class="setup-card" style="text-align:left;cursor:pointer;border-top:4px solid #10B981" onclick="openDoor('stories')">
            <div style="font-size:1.8rem">📖</div>
            <h3 style="margin:4px 0">2. English &amp; Reading</h3>
            <p class="muted" style="font-size:0.85rem;margin:0">Graded Stories • Word Vault • Listen &amp; Repeat Shadowing</p>
          </button>

          <button class="setup-card" style="text-align:left;cursor:pointer;border-top:4px solid #F59E0B" onclick="openDoor('v9_shadowing')">
            <div style="font-size:1.8rem">🧠</div>
            <h3 style="margin:4px 0">3. Smart Mind &amp; GK</h3>
            <p class="muted" style="font-size:0.85rem;margin:0">6 Study Superpowers • Shadowing Drills • Legends &amp; Sports</p>
          </button>

          <button class="setup-card" style="text-align:left;cursor:pointer;border-top:4px solid #8B5CF6" onclick="openDoor('shafii_hub')">
            <div style="font-size:1.8rem">🕌</div>
            <h3 style="margin:4px 0">4. Islamic &amp; Character</h3>
            <p class="muted" style="font-size:0.85rem;margin:0">Shafi'i Wudu &amp; Salah • Daily Duas • Good Deeds Jar</p>
          </button>

          <button class="setup-card" style="text-align:left;cursor:pointer;border-top:4px solid #EF4444;grid-column:1/-1" onclick="openDoor('${st.grade === 5 ? 'v9_spatial_iq' : 'quiz_arena'}')">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
              <div>
                <div style="font-size:1.6rem">⚔️ 5. Arena &amp; Exams</div>
                <p class="muted" style="font-size:0.85rem;margin:2px 0">${st.grade === 5 ? 'Sinhala-First Scholarship Spatial IQ • Timed Exams • Quiz Arena • Mistake Clinic' : 'Timed Exam Simulator • 2P/4P Quiz Arena • Weak-Spot Clinic • Syllabus Tracker'}</p>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                ${st.grade === 5 ? `<span class="pill-info">🇱🇰 Sinhala Spatial IQ</span>` : ''}
                <span class="pill-info">⏱️ Exam Sim</span>
                <span class="pill-info">🩺 Clinic</span>
              </div>
            </div>
          </button>
        </div>

        <div class="opt-row" style="margin-top:12px;flex-wrap:wrap">
          <button class="opt-btn" onclick="openDoor('syllabus_hub')">📅 Full Syllabus Tracker</button>
          <button class="opt-btn active" onclick="openDoor('v9_lexicon')">📘 Term 1 Lexicon (Box 1-3)</button>
          <button class="opt-btn" onclick="openDoor('vocab_bank')">📚 Word Vault</button>
          <button class="opt-btn" onclick="openDoor('quiz_arena')">⚔️ Quiz Arena</button>
          <button class="opt-btn" onclick="openDoor('exam_sim')">🎓 Timed Exams</button>
          <button class="opt-btn" onclick="openDoor('weak_clinic')">🩺 Mistake Clinic</button>
          <button class="opt-btn" onclick="openDoor('sports_hub')">🏏 Sports</button>
          <button class="opt-btn" onclick="openDoor('deeds_jar')">🏺 Good Deeds</button>
        </div>
      </div>
    </div>
  `;
};

// --- B. TERM 1 PACK READER (WEBP DIAGRAMS + FAST-SKIP + FEYNMAN + NOTEBOOK COMPANION) ---
let v9CatalogCache = null;
let v9ActivePack = null;
let v9ActiveUnitIdx = 0;
let v9LastMcqFb = null; // { uid, ok, msg } preserved across renderApp()

window.renderV9PacksHub = async function(root) {
  const seq = ++v9RenderSeq;
  const st = state.students[activeUserIdx] || state.students[0];
  // Strict Grade 5/7 isolation: never keep an active pack from a different grade
  if (v9ActivePack && Number(v9ActivePack.grade) !== Number(st.grade)) {
    v9ActivePack = null;
    v9ActiveUnitIdx = 0;
    v9LastMcqFb = null;
  }

  root.innerHTML = `<div class="fs-stage">${studentBar(`📘 Grade ${st.grade} Term 1 Packs`)}<div class="setup-body"><div class="setup-card"><p>Loading Grade ${st.grade} Term 1 textbook packs...</p></div></div></div>`;
  try {
    if (!v9CatalogCache) {
      const r = await fetch("./catalog.json");
      if (!r.ok) throw new Error("HTTP " + r.status);
      v9CatalogCache = await r.json();
    }
  } catch (e) {
    if (seq !== v9RenderSeq || curScreen() !== "door_stage" || currentDoor !== "v9_packs_hub") return;
    root.innerHTML = `<div class="fs-stage">${studentBar(`📘 Grade ${st.grade} Term 1 Packs`)}<div class="setup-body"><div class="setup-card"><p>Offline catalog unavailable here — opening built-in Syllabus Tracker.</p><button class="opt-btn active" onclick="openDoor('syllabus_hub')">Open Syllabus Tracker</button></div></div></div>`;
    return;
  }

  if (seq !== v9RenderSeq || curScreen() !== "door_stage" || currentDoor !== "v9_packs_hub") return;

  const gradePacks = (v9CatalogCache.packs || []).filter(p => Number(p.grade) === Number(st.grade));
  if (!v9ActivePack) {
    root.innerHTML = `
      <div class="fs-stage">
        ${studentBar(`📘 Grade ${st.grade} Term 1 Textbook Packs`, `<button class="opt-btn" onclick="openDoor('syllabus_hub')">📅 Classic View</button>`)}
        <div class="setup-body">
          <div class="grid-2x2" style="gap:10px">
            ${gradePacks.map(p => `
              <button class="setup-card" style="text-align:left;cursor:pointer" onclick="loadV9Pack('${escapeJs(p.file)}')">
                <h3 style="margin:0 0 4px">${escapeHtml(p.subject)}</h3>
                <div class="muted" style="font-size:0.82rem">Term ${p.term} • ${p.units} Units • ${p.diagrams} WebP Diagrams • ${(p.size_bytes/1024).toFixed(1)} KB</div>
              </button>
            `).join("")}
          </div>
        </div>
      </div>
    `;
    return;
  }

  const pk = v9ActivePack;
  const units = pk.units || [];
  const u = units[v9ActiveUnitIdx % Math.max(1, units.length)];
  const doneMap = st.completedUnits || {};
  const isDone = u && !!doneMap[u.unit_id];
  const isFlag = u && !!(st.flaggedUnits && st.flaggedUnits[u.unit_id]);
  const fbHtml = (u && v9LastMcqFb && v9LastMcqFb.uid === u.unit_id)
    ? `<div class="${v9LastMcqFb.ok ? 'fb-ok' : 'fb-no'}">${escapeHtml(v9LastMcqFb.msg)}</div>`
    : '';

  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar(`📘 ${escapeHtml(pk.subject)} (G${pk.grade})`, `<button class="opt-btn" onclick="v9ActivePack=null;v9LastMcqFb=null;renderApp()">← All Subjects</button>`)}
      <div class="setup-body">
        <div class="story-tabs-scroll" style="margin-bottom:10px">
          ${units.map((it, i) => `<button class="opt-btn ${i===v9ActiveUnitIdx?'active':''}" onclick="v9ActiveUnitIdx=${i};v9LastMcqFb=null;renderApp()">${doneMap[it.unit_id]?'✓ ':''}${escapeHtml(it.title)}</button>`).join("")}
        </div>
        ${u ? `
          <div class="setup-card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
              <h2 style="margin:0">${escapeHtml(u.title)}</h2>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button class="opt-btn ${isDone?'active':''}" onclick="markV9Unit('${escapeJs(u.unit_id)}','know')">${isDone?'✓ Sealed':'✓ I Know This'}</button>
                <button class="opt-btn ${isFlag?'active':''}" onclick="markV9Unit('${escapeJs(u.unit_id)}','flag')">${isFlag?'🔖 Flagged':'🔖 Read Again'}</button>
              </div>
            </div>
            ${u.diagram ? `<div style="margin:12px 0;text-align:center"><img src="${escapeHtml(u.diagram)}" alt="Textbook Diagram" style="max-width:100%;max-height:320px;border-radius:10px;border:1px solid rgba(255,255,255,.15)"></div>` : ''}
            <p style="font-size:1rem;line-height:1.6">${makeTappableText(u.en_summary || "")}</p>
            ${state.settings.bilingualSinhala && u.si_summary ? `<p class="si-badge" style="display:block;font-size:0.95rem;line-height:1.5;margin-top:6px">${escapeHtml(u.si_summary)}</p>` : ''}
            ${u.textbook_excerpt ? `<details style="margin-top:10px"><summary style="cursor:pointer;font-weight:700">📄 View Extracted Textbook Excerpt</summary><pre style="white-space:pre-wrap;font-size:0.82rem;opacity:0.88;margin-top:6px">${escapeHtml(u.textbook_excerpt)}</pre></details>` : ''}

            ${u.fast_skip_check ? `
              <div class="story-check" style="margin-top:14px">
                <h4>⚡ 1-Minute Understanding Check (Fast-Skip Verify)</h4>
                <p style="font-weight:700">${escapeHtml(u.fast_skip_check.q)}</p>
                <div class="grid-2x2">${(u.fast_skip_check.o||[]).map((opt, oi) => `<button class="opt-btn" onclick="checkV9UnitMcq('${escapeJs(u.unit_id)}',${oi},${u.fast_skip_check.a})">${escapeHtml(opt)}</button>`).join("")}</div>
                <div id="v9UnitFb" style="margin-top:8px">${fbHtml}</div>
              </div>
            ` : ''}

            <div class="grid-2x2" style="margin-top:14px;gap:10px">
              <div class="an-card">
                <strong>🎤 30-Sec Teach It Back (Feynman)</strong>
                <p style="font-size:0.86rem;margin:6px 0">${escapeHtml(u.feynman_teach_back?.prompt_en || '')}</p>
                ${state.settings.bilingualSinhala && u.feynman_teach_back?.prompt_si ? `<p class="muted" style="font-size:0.82rem;margin:0">${escapeHtml(u.feynman_teach_back.prompt_si)}</p>` : ''}
              </div>
              <div class="an-card">
                <strong>✍️ 5-Min Paper &amp; Pen Notebook Mode</strong>
                <p style="font-size:0.86rem;margin:6px 0">${escapeHtml(u.notebook_companion?.prompt || '')}</p>
                <details><summary style="cursor:pointer;font-size:0.82rem">Reveal Model Answer</summary><p style="font-size:0.82rem;margin:4px 0">${escapeHtml(u.notebook_companion?.model_answer || '')}</p></details>
              </div>
            </div>
          </div>
        ` : ''}
      </div>
    </div>
  `;
};

window.loadV9Pack = async function(file) {
  try {
    const r = await fetch(file);
    if (!r.ok) throw new Error("HTTP " + r.status);
    v9ActivePack = await r.json();
    v9ActiveUnitIdx = 0;
    v9LastMcqFb = null;
    renderApp();
  } catch (e) { showToast("Could not load pack offline — cache it in Pack Manager first", "#B45309"); }
};

window.markV9Unit = function(uid, action) {
  const st = state.students[activeUserIdx];
  if (!st) return;
  st.completedUnits = st.completedUnits || {};
  st.flaggedUnits = st.flaggedUnits || {};
  if (action === "know") {
    st.completedUnits[uid] = Date.now();
    delete st.flaggedUnits[uid];
    if (!st.badges.includes("unit_seal_1")) st.badges.push("unit_seal_1");
    showToast("Unit Sealed! Added to Silent Trust Check queue.", "#059669");
  } else {
    st.flaggedUnits[uid] = true;
    showToast("Flagged for Term Exam Revision!", "#B45309");
  }
  st.updatedAt = Date.now();
  saveState();
  renderApp();
};

window.checkV9UnitMcq = function(uid, oi, ans) {
  if (oi === ans) {
    playSfx("ok");
    v9LastMcqFb = { uid, ok: true, msg: "✅ Mastery Verified! Milestone Seal earned." };
    window.markV9Unit(uid, "know");
  } else {
    playSfx("no");
    v9LastMcqFb = { uid, ok: false, msg: "Almost! Review the 2 key sentences above and try again (Safe Retry)." };
    const fb = document.getElementById("v9UnitFb");
    if (fb) fb.innerHTML = `<div class="fb-no">${escapeHtml(v9LastMcqFb.msg)}</div>`;
  }
};

// --- C. GRADE 5 SINHALA-FIRST PROCEDURAL SVG NON-VERBAL SPATIAL IQ ENGINE ---
let iqTimedMode = false;
let iqScore = 0;
let iqCurrent = null;

function generateProceduralSpatialIQ() {
  const kinds = ["rotation", "mirror", "cubes", "grid", "odd"];
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  if (kind === "rotation") {
    const angles = [90, 180, 270];
    const ang = angles[Math.floor(Math.random() * angles.length)];
    const ansIdx = ang === 90 ? 0 : (ang === 180 ? 1 : 2);
    return {
      q_si: `පහත රූපය දක්ෂිණාවර්තව අංශක ${ang}° ක් කරකැවූ විට ත්‍රිකෝණය කුමන දිශාවට හැරේද?`,
      q_en: `If you rotate this shape ${ang}° clockwise, which direction does the orange triangle point?`,
      svg: `<svg viewBox="0 0 100 100" width="110" height="110"><rect x="12" y="12" width="76" height="76" rx="10" fill="#0F172A" stroke="#38BDF8" stroke-width="3"/><polygon points="50,20 68,48 32,48" fill="#F59E0B"/><circle cx="50" cy="68" r="8" fill="#10B981"/></svg>`,
      o_si: ["දකුණට (Right)", "පහළට (Down)", "වමට (Left)", "ඉහළට (Up)"],
      a: ansIdx
    };
  }
  if (kind === "mirror") {
    return {
      q_si: "සිරස් කණ්ණාඩියක් ඉදිරියේ මෙම 'L' රූපය තැබූ විට පෙනෙන ප්‍රතිබිම්බය කුමක්ද?",
      q_en: "Which reflection appears when this 'L' shape is placed in front of a vertical mirror?",
      svg: `<svg viewBox="0 0 120 80" width="130" height="86"><path d="M24,14 V64 H56" fill="none" stroke="#F59E0B" stroke-width="7" stroke-linecap="round"/><line x1="74" y1="8" x2="74" y2="72" stroke="#94A3B8" stroke-dasharray="5,5" stroke-width="3"/></svg>`,
      o_si: ["පාදය වම් පැත්තට හැරුණු ⅃ හැඩය", "උඩු යටිකුරු Γ හැඩය", "වෙනස් නොවන L හැඩය", "T හැඩය"],
      a: 0
    };
  }
  if (kind === "cubes") {
    const base = [4, 6, 9][Math.floor(Math.random() * 3)];
    const top = Math.floor(Math.random() * 3) + 1;
    const total = base + top;
    const opts = [total - 1, total, total + 1, total + 2].map(String);
    return {
      q_si: `පහළ තට්ටුවේ ඝනක ${base}ක් සහ ඉහළ තට්ටුවේ ඝනක ${top}ක් තබා ඇත්නම්, මුළු ඝනක ගණන කීයද?`,
      q_en: `There are ${base} cubes in the bottom layer and ${top} cubes stacked on top. How many cubes in total?`,
      svg: `<svg viewBox="0 0 120 86" width="126" height="90"><rect x="18" y="48" width="32" height="26" fill="#3B82F6" stroke="#fff"/><rect x="50" y="48" width="32" height="26" fill="#2563EB" stroke="#fff"/><rect x="34" y="22" width="32" height="26" fill="#60A5FA" stroke="#fff"/><text x="90" y="64" fill="#F8FAFC" font-size="13">${base}+${top}</text></svg>`,
      o_si: opts,
      a: 1
    };
  }
  if (kind === "grid") {
    return {
      q_si: "3×3 රටාව සම්පූර්ණ කරන්න: පේළිය 1 (● ▲ ■) | පේළිය 2 (▲ ■ ●) | පේළිය 3 (■ ● ___) ?",
      q_en: "Complete the 3×3 pattern grid: Row 1 (● ▲ ■), Row 2 (▲ ■ ●), Row 3 (■ ● ?).",
      svg: `<svg viewBox="0 0 110 100" width="115" height="104"><rect x="4" y="4" width="102" height="92" rx="8" fill="#0F172A" stroke="#64748B" stroke-width="2"/><text x="16" y="30" fill="#F8FAFC" font-size="20">●  ▲  ■</text><text x="16" y="58" fill="#F8FAFC" font-size="20">▲  ■  ●</text><text x="16" y="86" fill="#F59E0B" font-size="20">■  ●  ?</text></svg>`,
      o_si: ["● (වෘත්තය)", "▲ (ත්‍රිකෝණය)", "■ (සමචතුරස්‍රය)", "★ (තරුව)"],
      a: 1
    };
  }
  return {
    q_si: "පහත සංඛ්‍යා අතරින් රටාවට නොගැලපෙන වෙනස් සංඛ්‍යාව තෝරන්න: 9, 16, 25, 32, 36",
    q_en: "Pick the odd number out: 9, 16, 25, 32, 36 (all others are perfect squares).",
    svg: `<svg viewBox="0 0 210 46" width="210" height="46"><rect x="2" y="4" width="206" height="38" rx="8" fill="#0F172A" stroke="#38BDF8"/><text x="16" y="29" fill="#38BDF8" font-size="17" font-weight="bold">9   16   25   32   36</text></svg>`,
    o_si: ["16", "25", "32", "36"],
    a: 2
  };
}

window.renderV9SpatialIQ = function(root) {
  const st = state.students[activeUserIdx] || state.students[2];
  if (Number(st.grade) !== 5) {
    root.innerHTML = `<div class="fs-stage">${studentBar("Spatial IQ")}<div class="setup-body"><div class="setup-card"><p>Grade 5 Scholarship Spatial IQ is isolated to Grade 5 students only.</p></div></div></div>`;
    return;
  }
  if (!iqCurrent) iqCurrent = generateProceduralSpatialIQ();
  const q = iqCurrent;
  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("🇱🇰 5 ශ්‍රේණිය ශිෂ්‍යත්ව IQ (Sinhala-First)", `<button class="opt-btn ${iqTimedMode?'active':''}" onclick="iqTimedMode=!iqTimedMode;renderApp()">${iqTimedMode?'⏱️ Exam Mode (EN Locked)':'🔓 Practice Mode'}</button>`)}
      <div class="setup-body">
        <div class="setup-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <span class="pill-info">Paper I • Procedural SVG Spatial IQ</span>
            <span class="pill-info">Correct: ${iqScore}</span>
          </div>
          <div style="text-align:center;margin:12px 0">${q.svg}</div>
          <h3 style="margin:8px 0;line-height:1.5">${escapeHtml(q.q_si)}</h3>
          ${!iqTimedMode ? `<details style="margin-bottom:10px"><summary style="cursor:pointer;font-size:0.84rem;color:#38BDF8">🇬🇧 Tap for English Hint (Practice Only)</summary><p style="font-size:0.86rem;margin:4px 0">${escapeHtml(q.q_en)}</p></details>` : `<div class="muted" style="font-size:0.8rem;margin-bottom:10px">🔒 Timed Exam Mode: Sinhala-only (matches official Scholarship Paper I).</div>`}
          <div class="grid-2x2">${q.o_si.map((o, oi) => `<button class="opt-btn" onclick="answerV9SpatialIQ(${oi})">${escapeHtml(o)}</button>`).join("")}</div>
          <div id="iqFb" style="margin-top:10px"></div>
          <button class="opt-btn active" style="margin-top:10px" onclick="iqCurrent=generateProceduralSpatialIQ();renderApp()">Next Puzzle →</button>
        </div>
      </div>
    </div>
  `;
};

window.answerV9SpatialIQ = function(oi) {
  const fb = document.getElementById("iqFb");
  if (!iqCurrent) return;
  if (oi === iqCurrent.a) {
    playSfx("ok");
    iqScore++;
    const st = state.students[activeUserIdx];
    if (st && iqScore >= 3 && !st.badges.includes("iq_master")) {
      st.badges.push("iq_master");
      st.updatedAt = Date.now();
      saveState();
    }
    if (fb) fb.innerHTML = "<div class='fb-ok'>✅ නිවැරදියි! (Correct!)</div>";
  } else {
    playSfx("no");
    if (fb) fb.innerHTML = "<div class='fb-no'>නැවත උත්සාහ කරන්න! (Look closely at the shape and try again.)</div>";
  }
};

// --- D. ZERO-XP MASTERY-GATED AWARD CABINET + SHAREABLE TROPHY CARD ---
window.renderV9AwardCabinet = function(root) {
  const st = state.students[activeUserIdx] || state.students[0];
  const seals = Object.keys(st.completedUnits || {}).length;
  const masteredVocab = Object.values(st.vocabBoxes || {}).filter(b => b === 3).length;
  const trophies = [
    { icon: "🏅", title: "Term 1 Explorer Seal", unlocked: seals >= 1, req: "Complete 1 Term 1 unit check" },
    { icon: "🏆", title: "Subject Champion Trophy", unlocked: seals >= 5, req: "Seal 5 Term 1 units" },
    { icon: "📚", title: "Bilingual Lexicon Trophy", unlocked: masteredVocab >= 10 || (st.savedWords||[]).length >= 5, req: "Master 10 words or save 5 Word Vault cards" },
    { icon: "🩺", title: "Mistake Healer Seal", unlocked: (st.badges||[]).includes("clinic_fix"), req: "Fix 3 mistakes in Mistake Clinic" },
    { icon: "🕌", title: "Adab & Good Deeds Trophy", unlocked: (st.goodDeeds||[]).length >= 3, req: "Log 3 Good Deeds" }
  ];
  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar(`🏆 ${escapeHtml(st.name)}'s Award Cabinet`, `<button class="opt-btn active" onclick="downloadTrophyCard()">📸 Share Trophy Card</button>`)}
      <div class="setup-body">
        <div class="setup-card" style="margin-bottom:12px">
          <h3 style="margin:0 0 4px">Mastery-Gated Seals &amp; Trophies (Zero-XP Mode)</h3>
          <p class="muted" style="margin:0;font-size:0.86rem">Every seal is earned through real understanding checks — no point-grinding.</p>
        </div>
        <div class="grid-2x2" style="gap:10px">
          ${trophies.map(t => `
            <div class="setup-card" style="opacity:${t.unlocked?1:0.5};border-left:5px solid ${t.unlocked?'#10B981':'#475569'}">
              <div style="font-size:1.8rem">${t.icon}</div>
              <h4 style="margin:4px 0">${escapeHtml(t.title)}</h4>
              <div class="muted" style="font-size:0.82rem">${t.unlocked ? '✅ Earned!' : '🔒 ' + escapeHtml(t.req)}</div>
            </div>
          `).join("")}
        </div>
      </div>
    </div>
  `;
};

window.downloadTrophyCard = function() {
  const st = state.students[activeUserIdx] || state.students[0];
  const c = document.createElement("canvas");
  c.width = 720; c.height = 420;
  const ctx = c.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 720, 420);
  g.addColorStop(0, "#0F172A"); g.addColorStop(1, "#1E3A8A");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 720, 420);
  ctx.fillStyle = "#F59E0B"; ctx.font = "bold 34px sans-serif";
  ctx.fillText("AIIA FORCE v9.0.2 — AWARD CABINET", 40, 74);
  ctx.fillStyle = "#FFFFFF"; ctx.font = "bold 46px sans-serif";
  ctx.fillText(`${st.name} (Grade ${st.grade})`, 40, 148);
  ctx.font = "24px sans-serif"; ctx.fillStyle = "#93C5FD";
  ctx.fillText(`Units Sealed: ${Object.keys(st.completedUnits||{}).length}  |  Badges: ${(st.badges||[]).length}  |  Word Vault: ${(st.savedWords||[]).length}`, 40, 220);
  ctx.fillStyle = "#34D399"; ctx.font = "22px sans-serif";
  ctx.fillText(`Verified Mastery • ${todayStr()}`, 40, 350);
  const a = document.createElement("a");
  a.href = c.toDataURL("image/png");
  a.download = `AIIA_FORCE_${st.name}_TrophyCard.png`;
  a.click();
  showToast("Trophy Card PNG saved!", "#059669");
};

// --- E. SCREEN-FREE PARENT HOST STUDIO (4 LIVE MODES + TRIPLE I DIALOGIC READING) ---
let hostMode = "table_talk";
let hostCardIdx = 0;

const HOST_CARDS = {
  laugh_think: [
    { q: "What has keys that open no locks, space but no room, and lets you enter without going inside?", a: "A computer keyboard!", target: "All Kids" },
    { q: "A farmer in Polonnaruwa has 17 sheep. All but 9 run away. How many are left?", a: "9 sheep! (Careful listening check!)", target: "G5 & G7" },
    { q: "The more you take away from me, the bigger I get. What am I?", a: "A hole!", target: "All Kids" }
  ],
  storyteller: [
    { q: "Story Starter: 'The Power Cut in Colombo' — Each child adds 2 sentences describing how they solve a mystery using only a torch and a compass.", a: "Parent prompt: Ask 'Why did the character choose that?' (Elaboration).", target: "Family Circle" },
    { q: "Prophetic Character Pause: Tell a 2-minute story about honesty in trade, then ask each child for one school-day example.", a: "Parent prompt: Connect to Good Deeds Jar.", target: "All Kids" }
  ],
  quiz_show: [
    { q: "G7 Turn (A1/I1): Name the 3 main components inside a CPU (ICT Unit 1).", a: "ALU (Arithmetic & Logical Unit), CU (Control Unit), and Memory Registers.", target: "Grade 7" },
    { q: "G5 Turn (A2/I2): අනෙක් ඇඟිලි හතරේ ම තුඩුවලට ස්පර්ශ කළ හැකි ඇඟිල්ල කුමක්ද?", a: "මහපටැඟිල්ල (Thumb).", target: "Grade 5" },
    { q: "G7 Turn (A1/I1): What is the difference between Earth's rotation and revolution?", a: "Rotation = spinning on its axis (24 hrs / 1 day). Revolution = orbiting the Sun (365 days / 1 year).", target: "Grade 7" }
  ],
  table_talk: [
    { q: "Kitchen Analogy (ICT Unit 1): If our home kitchen is a computer, who is the CPU, what is the program, and what is the Memory Register?", a: "Chef = CPU; Recipe = Program; Cutting board = Memory Registers (tiny, ultra-fast); Pantry = Hard Disk.", target: "G7 & G5" },
    { q: "2-Min Thumb Challenge (G5 Sinhala Lesson 1): Try picking up a spoon without using your thumb — why did Grandpa call the thumb the leader?", a: "Opposable thumb enables gripping, writing, and fine motor tasks.", target: "All Kids" },
    { q: "Triple I Dialogic Reading (PEER & CROWD): While reading a Spoken English Booklet, ask a Completion prompt ('The cat sat on the ___') and a Recall prompt ('What color was the bus?').", a: "Wait 5 full seconds after asking; expand their answer with one new adjective.", target: "Ages 3, 4 & 6" }
  ]
};

let v9DynamicHostLoaded = false;
let v9DynamicHostLoading = false;
async function ensureDynamicHostGuides() {
  if (v9DynamicHostLoaded || v9DynamicHostLoading) return;
  v9DynamicHostLoading = true;
  let added = 0;
  try {
    const catRes = await fetch("./catalog.json");
    if (!catRes.ok) throw new Error("HTTP " + catRes.status);
    const catObj = await catRes.json();
    for (const p of (catObj.packs || [])) {
      try {
        const pr = await fetch(p.file);
        if (!pr.ok) continue;
        const pd = await pr.json();
        (pd.units || []).forEach(u => {
          if (u.host_guide && u.host_guide.warm_up) {
            HOST_CARDS.table_talk.push({
              q: `[G${pd.grade} ${pd.subject} • ${u.title}] ${u.host_guide.warm_up}`,
              a: u.host_guide.parent_key || u.en_summary || "",
              target: `Grade ${pd.grade} • Term ${pd.term}`
            });
            added++;
          }
        });
      } catch (e) {}
    }
    // Only latch true after at least one pack guide loaded so offline retries work later
    if (added > 0) {
      v9DynamicHostLoaded = true;
      if (curScreen() === "door_stage" && currentDoor === "v9_host_studio") renderApp();
    }
  } catch (e) {
    // Allow future retry once online or packs are cached
  } finally {
    v9DynamicHostLoading = false;
  }
}

window.logV9HostSession = function() {
  const list = HOST_CARDS[hostMode] || HOST_CARDS.table_talk;
  const card = list[hostCardIdx % list.length];
  state.hostSessions = Array.isArray(state.hostSessions) ? state.hostSessions : [];
  const rec = {
    id: "hs_" + Date.now(),
    date: todayStr(),
    mode: hostMode,
    target: card ? card.target : "Family",
    prompt: card ? String(card.q || "").slice(0, 120) : ""
  };
  state.hostSessions.push(rec);
  if (state.hostSessions.length > 100) state.hostSessions = state.hostSessions.slice(-100);
  saveState();
  enqueueSync("host_session", rec);
  playSfx("ok");
  showToast(`Logged screen-free session #${state.hostSessions.length}!`, "#059669");
  renderApp();
};

window.renderV9HostStudio = function(root) {
  ensureDynamicHostGuides();
  const list = HOST_CARDS[hostMode] || HOST_CARDS.table_talk;
  const card = list[hostCardIdx % list.length];
  const totalLogged = Array.isArray(state.hostSessions) ? state.hostSessions.length : 0;
  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("🎙️ Screen-Free Parent Host Studio", `<span class="pill-info">${totalLogged} Logged</span> <button class="opt-btn" onclick="openDoor('admin')">⚙️ Admin</button>`)}
      <div class="setup-body">
        <div class="opt-row" style="margin-bottom:12px;flex-wrap:wrap">
          <button class="opt-btn ${hostMode==='table_talk'?'active':''}" onclick="hostMode='table_talk';hostCardIdx=0;renderApp()">🍽️ Smart Table Talk</button>
          <button class="opt-btn ${hostMode==='quiz_show'?'active':''}" onclick="hostMode='quiz_show';hostCardIdx=0;renderApp()">🎤 Live Quiz Show</button>
          <button class="opt-btn ${hostMode==='laugh_think'?'active':''}" onclick="hostMode='laugh_think';hostCardIdx=0;renderApp()">😄 Laugh &amp; Think</button>
          <button class="opt-btn ${hostMode==='storyteller'?'active':''}" onclick="hostMode='storyteller';hostCardIdx=0;renderApp()">📖 Storyteller</button>
        </div>
        <div class="setup-card" style="border-left:5px solid #F59E0B">
          <span class="pill-info">Target: ${escapeHtml(card.target)} • Card ${(hostCardIdx%list.length)+1}/${list.length}</span>
          <h2 style="margin:10px 0;line-height:1.45">${escapeHtml(card.q)}</h2>
          <details style="margin:12px 0;padding:10px;background:rgba(16,185,129,.12);border-radius:8px">
            <summary style="cursor:pointer;font-weight:700">👁️ Parent-Only Answer Key &amp; Coaching Cue</summary>
            <p style="margin:8px 0 0;line-height:1.5">${escapeHtml(card.a)}</p>
          </details>
          <div class="opt-row" style="flex-wrap:wrap">
            <button class="opt-btn active" onclick="hostCardIdx++;renderApp()">Next Host Card →</button>
            <button class="opt-btn" onclick="logV9HostSession()">✅ Log Session Complete</button>
          </div>
        </div>
      </div>
    </div>
  `;
};

// --- F. OFFLINE PACK MANAGER (CATALOG.JSON + PROGRESS + IOS PERSISTENCE GUARD) ---
window.renderV9PackManager = async function(root) {
  const seq = ++v9RenderSeq;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.navigator.standalone;
  root.innerHTML = `<div class="fs-stage">${studentBar("📦 Offline Pack Manager")}<div class="setup-body"><div class="setup-card"><p>Reading catalog.json...</p></div></div></div>`;
  let cat = null;
  try {
    const r = await fetch("./catalog.json");
    if (!r.ok) throw new Error("HTTP " + r.status);
    cat = await r.json();
    v9CatalogCache = cat;
  } catch (e) {
    if (seq !== v9RenderSeq || curScreen() !== "door_stage" || currentDoor !== "v9_pack_manager") return;
    root.innerHTML = `<div class="fs-stage">${studentBar("📦 Offline Pack Manager")}<div class="setup-body"><div class="setup-card"><p>Connect to Wi-Fi once on GitHub Pages to load catalog.json.</p></div></div></div>`;
    return;
  }
  if (seq !== v9RenderSeq || curScreen() !== "door_stage" || currentDoor !== "v9_pack_manager") return;
  const totalKB = ((cat.packs||[]).reduce((s,p)=>s+(p.size_bytes||0),0) + (cat.lexicon?.size_bytes||0)) / 1024;
  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("📦 Offline Pack Manager (v9.0.2)", `<button class="opt-btn" onclick="openDoor('admin')">← Admin</button>`)}
      <div class="setup-body">
        ${isIOS ? `<div class="setup-card" style="border-left:5px solid #F59E0B;margin-bottom:12px"><strong>🍎 iOS / iPadOS Persistence Guard:</strong> Tap <strong>Share → Add to Home Screen</strong> before downloading packs so Safari never wipes offline storage after 7 days.</div>` : ''}
        <div class="setup-card" style="margin-bottom:12px">
          <h3 style="margin:0 0 6px">Term 1 Content Catalog (${(cat.packs||[]).length} Subject Packs + ${cat.lexicon?.total_words||0}-Word Lexicon • ${totalKB.toFixed(0)} KB)</h3>
          <div class="opt-row" style="flex-wrap:wrap;margin-top:8px">
            <button class="opt-btn active" onclick="downloadV9Packs('all')">⬇️ Download All Term 1 Packs</button>
            <button class="opt-btn" onclick="downloadV9Packs('7')">📘 Grade 7 Only</button>
            <button class="opt-btn" onclick="downloadV9Packs('5')">🎓 Grade 5 Only</button>
            <button class="opt-btn" onclick="verifyV9Packs()">🔍 Verify / Repair Cache</button>
          </div>
          <div id="v9PackProg" class="muted" style="margin-top:10px;font-size:0.86rem">Ready for Wi-Fi download.</div>
        </div>
      </div>
    </div>
  `;
};

window.downloadV9Packs = async function(filterGrade) {
  const el = document.getElementById("v9PackProg");
  if (!("caches" in window) || !v9CatalogCache) { if (el) el.textContent = "Cache API requires HTTPS / GitHub Pages."; return; }
  const urls = ["./catalog.json", "./master_lexicon.json"];
  (v9CatalogCache.packs || []).forEach(p => {
    if (filterGrade === "all" || String(p.grade) === String(filterGrade)) {
      urls.push(p.file);
      (p.diagram_files || []).forEach(df => urls.push(df));
    }
  });
  let ok = 0;
  try {
    const cache = await caches.open(getPacksCacheName());
    for (const u of urls) {
      try {
        const res = await fetch(u);
        if (res.ok) { await cache.put(u, res); ok++; }
      } catch (err) {
        if (err && err.name === "QuotaExceededError") {
          showToast("Storage full! Free space and tap Verify/Repair.", "#DC2626");
          break;
        }
      }
      if (el) el.textContent = `Downloading offline packs: ${ok}/${urls.length} cached...`;
    }
    if (el) el.textContent = `✅ ${ok}/${urls.length} Term 1 packs verified offline!`;
    showToast("Offline packs ready for airplane mode!", "#059669");
  } catch (e) { if (el) el.textContent = "Offline download failed — check Wi-Fi."; }
};

window.verifyV9Packs = async function() {
  const el = document.getElementById("v9PackProg");
  if (!("caches" in window)) return;
  const cache = await caches.open(getPacksCacheName());
  const keys = await cache.keys();
  if (el) el.textContent = `🔍 Cache Verify: ${keys.length} pack files currently stored offline in ${getPacksCacheName()}.`;
};

// --- G. LISTEN & REPEAT SHADOWING + 6 STUDY SUPERPOWERS ---
const SHADOW_LINES = [
  "Excuse me, could you please explain this step one more time?",
  "I checked my answer carefully before submitting the paper.",
  "Water evaporates from the ocean and forms clouds in the sky.",
  "Respecting elders and helping neighbors builds a strong community."
];
const STUDY_SUPERPOWERS = [
  ["1. Spaced Practice", "Study 15 minutes across 4 days instead of cramming 1 hour the night before."],
  ["2. Retrieval Practice", "Close the book and recall 3 key points from memory before re-reading."],
  ["3. Dual Coding", "Pair every new concept with a quick sketch or textbook diagram."],
  ["4. Elaboration", "Ask 'Why does this work?' and connect it to something at home."],
  ["5. Concrete Examples", "Turn every abstract rule into one real Sri Lankan everyday example."],
  ["6. Interleaving", "Mix 2 related topics (like Fractions + Decimals) instead of repeating one formula 20 times."]
];

window.renderV9Shadowing = function(root) {
  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar("🧠 Smart Mind, Study Superpowers & Shadowing")}
      <div class="setup-body">
        <div class="setup-card" style="margin-bottom:12px">
          <h3>🗣️ 2-Minute Listen &amp; Repeat (English Shadowing)</h3>
          <p class="muted" style="font-size:0.84rem">Tap Play, listen to rhythm &amp; pronunciation, then repeat aloud immediately.</p>
          ${SHADOW_LINES.map(line => `
            <div class="an-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
              <span style="font-size:0.9rem">${escapeHtml(line)}</span>
              <div style="display:flex;gap:4px">
                <button class="opt-btn" onclick="speakText('${escapeJs(line)}',0.75,1)">🐢 0.75x</button>
                <button class="opt-btn active" onclick="speakText('${escapeJs(line)}',0.95,1)">🔊 Play</button>
              </div>
            </div>
          `).join("")}
        </div>
        <div class="setup-card">
          <h3>⚡ 6 Visual Study Superpowers (Learning Scientists)</h3>
          <div class="grid-2x2" style="gap:8px;margin-top:8px">
            ${STUDY_SUPERPOWERS.map(([t, d]) => `<div class="an-card"><strong>${escapeHtml(t)}</strong><p class="muted" style="font-size:0.82rem;margin:4px 0 0">${escapeHtml(d)}</p></div>`).join("")}
          </div>
        </div>
      </div>
    </div>
  `;
};

// --- H. TRIPLE I FORCE (100% ENGLISH ONLY): SYNTHETIC PHONICS & 2-MIN SLEEPY WORLD ---
const PHONICS_CVC = [
  { word: "cat", sounds: ["c", "a", "t"], img: "cat" },
  { word: "dog", sounds: ["d", "o", "g"], img: "dog" },
  { word: "sun", sounds: ["s", "u", "n"], img: "sun" },
  { word: "bus", sounds: ["b", "u", "s"], img: "bus" },
  { word: "bee", sounds: ["b", "ee"], img: "bee" },
  { word: "ship", sounds: ["sh", "i", "p"], img: "boat" }
];
let phonicsIdx = 0;

window.renderTriplePhonics = function(root) {
  const item = PHONICS_CVC[phonicsIdx % PHONICS_CVC.length];
  root.innerHTML = `
    <div class="fs-stage" style="background:linear-gradient(160deg,#FFF7ED,#FEF3C7);color:#1E293B">
      ${tripleBar("🔤 Phonics & Early Readers (Ages 5–6)", `<button class="kids-chip" onclick="openDoor('t_sleepy')">🌙 Sleepy World</button>`)}
      <div class="setup-body">
        <div class="setup-card" style="background:#FFFFFF;color:#1E293B;text-align:center;border:2px solid #FCD34D">
          <img src="${getPhotoSrc(item.img)}" alt="${escapeHtml(item.word)}" style="width:180px;height:140px;object-fit:cover;border-radius:16px;margin-bottom:12px">
          <div style="display:flex;justify-content:center;gap:10px;margin-bottom:14px">
            ${item.sounds.map(s => `<button class="opt-btn active" style="font-size:1.8rem;padding:12px 22px;background:#F59E0B;color:#fff" onclick="speakText('${escapeJs(s)}',0.72,1.1)">${escapeHtml(s)}</button>`).join("")}
          </div>
          <button class="opt-btn active" style="font-size:1.4rem;padding:12px 28px;background:#10B981;color:#fff" onclick="speakText('${escapeJs(item.sounds.join('... ') + '... ' + item.word)}',0.78,1.05)">🔊 Blend: ${escapeHtml(item.word.toUpperCase())}</button>
          <div style="margin-top:16px">
            <button class="opt-btn" style="color:#1E293B;border-color:#CBD5E1" onclick="phonicsIdx++;renderApp()">Next Phonics Word →</button>
          </div>
        </div>
      </div>
    </div>
  `;
};

window.renderTripleSleepyWorld = function(root) {
  let secLeft = 120;
  root.innerHTML = `
    <div class="fs-stage" style="background:linear-gradient(180deg,#1E1B4B,#312E81,#4C1D95);color:#F8FAFC">
      <div class="setup-body" style="text-align:center;padding-top:40px">
        <div style="font-size:4rem">🌙✨🦉</div>
        <h1 style="margin:12px 0">Sleepy World Wind-Down</h1>
        <p style="font-size:1.1rem;opacity:0.9">The little animals are getting cozy for bed. Let us take 3 slow breaths together.</p>
        <div id="sleepyTimer" style="font-size:2.4rem;font-weight:800;margin:20px 0;color:#FDE68A">02:00</div>
        <button class="opt-btn active" onclick="speakText('Goodnight little stars. Time to rest our eyes and dream sweet dreams.',0.72,0.95)">🔊 Calm Goodnight Voice</button>
        <div style="margin-top:24px">
          <button class="opt-btn" onclick="parentOverrideTime('exit')">🔒 Parent Exit (PIN)</button>
        </div>
      </div>
    </div>
  `;
  const iv = setInterval(() => {
    secLeft = Math.max(0, secLeft - 1);
    const el = document.getElementById("sleepyTimer");
    if (el) el.textContent = formatMMSS(secLeft);
    if (secLeft <= 0) clearInterval(iv);
  }, 1000);
  activeIntervals.push(iv);
};

// --- I. YEAR-END PROMOTE STUDENT (SWAPS ROLLING GRADE LAYER, KEEPS LIFELONG LAYER) ---
window.promoteStudentGrade = function(idx) {
  const st = state.students[idx];
  if (!st) return;
  st.grade = Number(st.grade) + 1;
  st.completedUnits = {}; // Swap Rolling Grade Layer only; keep savedWords, vocabBoxes, badges, goodDeeds, duaDone!
  st.flaggedUnits = {};
  st.currentTerm = 1;
  st.updatedAt = Date.now();
  saveState();
  showToast(`Promoted ${st.name} to Grade ${st.grade}! Lifelong Vault & Awards preserved.`, "#059669");
  renderApp();
};

// --- J. CURRICULUM-PACED BILINGUAL LEXICON ENGINE (master_lexicon.json • BOX 1 / 2 / 3) ---
let v9LexData = null;
let v9LexTierFilter = 0; // 0=All, 1=Tier1, 2=Tier2, 3=Tier3
let v9LexIdx = 0;

window.renderV9Lexicon = async function(root) {
  const seq = ++v9RenderSeq;
  const st = state.students[activeUserIdx] || state.students[0];
  if (!v9LexData) {
    root.innerHTML = `<div class="fs-stage">${studentBar("📘 Term 1 Curriculum Lexicon")}<div class="setup-body"><div class="setup-card"><p>Loading master_lexicon.json...</p></div></div></div>`;
    try {
      const r = await fetch("./master_lexicon.json");
      if (!r.ok) throw new Error("HTTP " + r.status);
      v9LexData = await r.json();
    } catch (e) {
      if (seq !== v9RenderSeq || curScreen() !== "door_stage" || currentDoor !== "v9_lexicon") return;
      root.innerHTML = `<div class="fs-stage">${studentBar("📘 Term 1 Curriculum Lexicon")}<div class="setup-body"><div class="setup-card"><p>Download Term 1 packs in Offline Pack Manager first to use the Lexicon offline.</p></div></div></div>`;
      return;
    }
  }
  if (seq !== v9RenderSeq || curScreen() !== "door_stage" || currentDoor !== "v9_lexicon") return;

  const allEntries = (v9LexData.entries || []).filter(e => {
    const gradeMatch = !(e.appearances && e.appearances.length) || e.appearances.some(a => Number(a.grade) === Number(st.grade));
    if (!gradeMatch) return false;
    if (v9LexTierFilter > 0 && Number(e.tier) !== v9LexTierFilter) return false;
    return true;
  });
  if (!allEntries.length) {
    root.innerHTML = `<div class="fs-stage">${studentBar("📘 Term 1 Curriculum Lexicon")}<div class="setup-body"><div class="setup-card"><p>No lexicon words match this filter.</p><button class="opt-btn active" onclick="v9LexTierFilter=0;renderApp()">Show All Tiers</button></div></div></div>`;
    return;
  }
  const entry = allEntries[v9LexIdx % allEntries.length];
  st.vocabBoxes = st.vocabBoxes || {};
  const box = Number(st.vocabBoxes[entry.id] || 1);
  const masteredCount = allEntries.filter(e => Number(st.vocabBoxes[e.id] || 1) >= 3).length;

  root.innerHTML = `
    <div class="fs-stage">
      ${studentBar(`📘 Term 1 Lexicon (G${st.grade})`, `<span class="pill-info">Mastered: ${masteredCount}/${allEntries.length}</span>`)}
      <div class="setup-body">
        <div class="opt-row" style="margin-bottom:10px;flex-wrap:wrap">
          <button class="opt-btn ${v9LexTierFilter===0?'active':''}" onclick="v9LexTierFilter=0;v9LexIdx=0;renderApp()">All (${allEntries.length})</button>
          <button class="opt-btn ${v9LexTierFilter===1?'active':''}" onclick="v9LexTierFilter=1;v9LexIdx=0;renderApp()">⭐ Tier 1 Overlap</button>
          <button class="opt-btn ${v9LexTierFilter===2?'active':''}" onclick="v9LexTierFilter=2;v9LexIdx=0;renderApp()">📘 Tier 2 Subject</button>
          <button class="opt-btn ${v9LexTierFilter===3?'active':''}" onclick="v9LexTierFilter=3;v9LexIdx=0;renderApp()">🌍 Tier 3 Fluency</button>
        </div>

        <div class="setup-card" style="border-left:5px solid ${box===3?'#10B981':(box===2?'#F59E0B':'#38BDF8')}">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
            <span class="pill-info">Box ${box} / 3 • Tier ${entry.tier} • CEFR ${escapeHtml(entry.cefr || 'A2')}</span>
            <button class="opt-btn active" onclick="speakText('${escapeJs(entry.display || entry.word)}',0.85,1)">🔊 Pronounce</button>
          </div>
          ${box === 1 ? `
            <h2 style="margin:12px 0 4px">${escapeHtml(entry.display || entry.word)}</h2>
            <p style="margin:4px 0;font-size:1rem">${escapeHtml(entry.en_meaning || '')}</p>
            ${state.settings.bilingualSinhala && entry.si_meaning ? `<p class="si-badge" style="display:inline-block;margin-top:4px;font-size:0.95rem">${escapeHtml(entry.si_meaning)}</p>` : ''}
            <div class="opt-row" style="margin-top:14px;flex-wrap:wrap">
              <button class="opt-btn active" onclick="setV9LexBox('${escapeJs(entry.id)}',2)">✓ I Know This → Box 2 Context</button>
              <button class="opt-btn" onclick="v9LexIdx++;renderApp()">Keep in Box 1 → Next</button>
            </div>
          ` : `
            <div class="muted" style="font-size:0.82rem;margin-top:8px">Box ${box} Textbook Context Recall (Fill in the blank):</div>
            <h3 style="margin:8px 0;line-height:1.5">${escapeHtml(entry.context_sentence || '')}</h3>
            ${state.settings.bilingualSinhala && entry.si_meaning ? `<div class="muted" style="font-size:0.84rem;margin-bottom:8px">Hint (SI): ${escapeHtml(entry.si_meaning)}</div>` : ''}
            <div class="an-row" style="margin-top:8px">
              <input class="text-input" id="v9LexAnsInp" placeholder="Type the missing word...">
              <button class="opt-btn active" onclick="checkV9LexBlank('${escapeJs(entry.id)}','${escapeJs(entry.answer || entry.word)}',${box})">Check ✓</button>
            </div>
            <div id="v9LexFb" style="margin-top:8px"></div>
            <div class="opt-row" style="margin-top:10px">
              <button class="opt-btn" onclick="v9LexIdx++;renderApp()">Skip → Next Word</button>
            </div>
          `}
        </div>
      </div>
    </div>
  `;
};

window.setV9LexBox = function(id, newBox) {
  const st = state.students[activeUserIdx];
  if (!st) return;
  st.vocabBoxes = st.vocabBoxes || {};
  st.vocabBoxes[id] = newBox;
  st.updatedAt = Date.now();
  saveState();
  playSfx("ok");
  v9LexIdx++;
  renderApp();
};

window.checkV9LexBlank = function(id, answer, curBox) {
  const val = (document.getElementById("v9LexAnsInp")?.value || "").trim().toLowerCase();
  const fb = document.getElementById("v9LexFb");
  if (val && val === String(answer || "").trim().toLowerCase()) {
    const nextBox = Math.min(3, curBox + 1);
    window.setV9LexBox(id, nextBox); // setV9LexBox plays 'ok' sfx once
    showToast(nextBox === 3 ? "Mastered (Box 3)!" : "Promoted to Box " + nextBox + "!", "#059669");
  } else {
    playSfx("no");
    if (fb) fb.innerHTML = `<div class="fb-no">Answer: <strong>${escapeHtml(answer)}</strong> — try again next round!</div>`;
  }
};

// Reset all per-student v9 session globals on logout / profile switch (enforces Grade 5/7 isolation)
window.resetV9SessionState = function() {
  v9RenderSeq++;
  v9ActivePack = null;
  v9ActiveUnitIdx = 0;
  v9LastMcqFb = null;
  iqCurrent = null;
  iqScore = 0;
  iqTimedMode = false;
  v9LexIdx = 0;
  v9LexTierFilter = 0;
};
