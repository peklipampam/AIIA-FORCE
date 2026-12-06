# AIIA FORCE V8.6 — Sri Lanka Bilingual Learning Ecosystem (PWA)

Offline-first Progressive Web App built for **Grade 7 (`A1`, `I1`)**, **Grade 5 (`A2`, `I2`)**, and **Triple I Force (Ages 3, 4 & 6)** in Sri Lanka, combining English + Sinhala bilingual study, official 2027 NIE Term 1–3 syllabi, Shafi'i Islamic values, Sports Learning Studio, Visual Vocabulary Memory Bank, Good Deeds Reflection Jar, and Two-Way Live Cloud Sync.

## What's Verified in V8.6
- **2,142** unique deduplicated questions (`Grade 7: 1,184`, `Grade 5: 858`, `Shared/Islamic: 100`) with zero Grade 5 Scholarship leaks into Grade 7.
- **67** real photographic assets precached 1-to-1 in `sw.js` (`aiia-force-v8-6`).
- **Offline Audio Cache Fix:** Aligned `app.js` and `sw.js` on `aiia-force-v8-6-audio` so cached real animal/bird sounds persist cleanly offline.
- **Seamless Progress Migration:** Automatically upgrades saved student progress from v5/v7/v8.0/v8.1/v8.2/v8.5 and normalizes imported JSON backups.

## Quick GitHub Pages Upload
1. Extract `V8.6.zip` and upload all files (including the `assets/` folder) directly to the root of `peklipampam/AIIA-FORCE`.
2. Commit to `main`. GitHub Pages serves `index.html` automatically (`.nojekyll` included).
3. *(Optional Two-Way Cloud Sync)* Paste `Code.gs` into your Google Sheet's Apps Script editor, deploy as Web App (`Execute as: Me`, `Who has access: Anyone`), and paste the Web App URL into **Master Admin (`PIN 1234`)**.

## Default PINs
- **Triple I Force:** No login PIN (Parent Admin PIN `1234` to exit; 3-tap back guard)
- **Grade 7:** `A1: 1111`, `I1: 2222`
- **Grade 5:** `A2: 3333`, `I2: 4444`
- **Master Admin:** `1234`
