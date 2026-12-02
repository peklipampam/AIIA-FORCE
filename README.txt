AIIA FORCE — Free Tablet PWA + Google Sheets Setup (5 Minutes)

1. HOST FOR FREE (GitHub Pages or Cloudflare Pages):
   - Create a free GitHub repository named `aiia-force`.
   - Upload index.html, manifest.json, and sw.js from this folder.
   - Enable Settings -> Pages -> Branch: main -> Save.
   - Open the GitHub Pages link on each tablet -> tap "Add to Home Screen".
   - It now opens fullscreen like a native mobile app with the AIIA FORCE icon!

2. CONNECT GOOGLE SHEETS (Optional Cloud Questions & Leaderboard):
   - Create a Google Sheet with a tab named `Questions`.
   - Row 1 headers: Topic | Question | CorrectAnswer | Wrong2 | Wrong3 | Wrong4 | Tip
   - Open Extensions -> Apps Script, paste Code.gs, and Deploy -> Web App (Who has access: Anyone).
   - Paste the Web App URL into the "Teacher & Sync" tab inside AIIA FORCE.
