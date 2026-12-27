// AIIA FORCE v9.3.0 — family cloud sync for Google Sheets
//
// SET-UP (five minutes, once):
//   1. In your Google Sheet: Extensions > Apps Script. Delete what is there, paste this file, save.
//   2. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Copy nothing yet, just finish it.
//   3. Choose the function  setupAiia  in the bar above and press Run. Allow the access that Google asks for.
//   4. Open the Execution log. It shows ONE setup link. Open that link on each tablet and enter the parent PIN.
//   Later code changes: Deploy > Manage deployments > pencil > New version. The link stays the same.
//
// WHAT IS STORED: one row per child (progress only), one row per family setting, and a short event log.
// The secret token lives in Script Properties. It is never written into the Sheet or into GitHub.

var APP_VERSION = '9.3.0';
var APP_PAGE = 'https://peklipampam.github.io/AIIA-FORCE/';
var WEB_APP_URL = '';                      // leave empty. Only if the log asks: paste the Web app address (ends with /exec) here
var STUDENTS_SHEET = 'AIIA_STUDENTS_V861'; // the old sheet names stay, so earlier data is kept
var META_SHEET = 'AIIA_META_V861';
var LOG_SHEET = 'AIIA_LOG_V8';
var LEGACY_SHEET = 'AIIA_STATE_V8';
var MAX_CELL_CHARS = 48000;                // a Sheets cell holds 50 000
var MAX_LOG_ROWS = 3000;

// ---------------------------------------------------------------- set-up
function setupAiia() {
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty('AIIA_SYNC_TOKEN');
  if (!token) {
    token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 40);
    props.setProperty('AIIA_SYNC_TOKEN', token);
  }
  var ss = getSheet_();
  getOrCreateSheet_(ss, STUDENTS_SHEET, ['studentId', 'updatedAt', 'jsonPayload']);
  getOrCreateSheet_(ss, META_SHEET, ['metaKey', 'updatedAt', 'jsonPayload']);
  getOrCreateSheet_(ss, LOG_SHEET, ['Timestamp', 'Device', 'User', 'Event', 'Summary']);
  var url = WEB_APP_URL || ScriptApp.getService().getUrl() || '';
  if (!/\/exec$/.test(url)) {
    Logger.log('The Sheet is ready. Now: 1) Deploy > New deployment > Web app (Execute as: Me, Access: Anyone). 2) Copy the Web app address, it ends with /exec. 3) Paste it between the quotes of WEB_APP_URL at the top of this file and save. 4) Run setupAiia again. The log then shows the link for the tablets.');
    return;
  }
  var code = Utilities.base64EncodeWebSafe(JSON.stringify({ u: url, t: token }), Utilities.Charset.UTF_8).replace(/=+$/, '');
  Logger.log('Ready. Open this link on every tablet and enter the parent PIN. Keep it private:\n\n' + APP_PAGE + '#sync=' + code);
}

// Run this if the link was seen by somebody else. Then run setupAiia and connect the tablets again.
function newSecretToken() {
  PropertiesService.getScriptProperties().deleteProperty('AIIA_SYNC_TOKEN');
  setupAiia();
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Open this script from the Google Sheet (Extensions > Apps Script).');
  return ss;
}

// ---------------------------------------------------------------- helpers
function constantTimeEquals_(a, b) {
  var sa = String(a || ''), sb = String(b || ''), diff = sa.length ^ sb.length, len = Math.max(sa.length, sb.length);
  for (var i = 0; i < len; i++) diff |= (sa.charCodeAt(i) || 0) ^ (sb.charCodeAt(i) || 0);
  return diff === 0;
}
function checkAuth_(token) {
  var expected = PropertiesService.getScriptProperties().getProperty('AIIA_SYNC_TOKEN') || '';
  if (!expected) return { ok: false, error: 'Not set up yet. Run setupAiia in Apps Script.' };
  if (!constantTimeEquals_(String(token || '').trim(), expected)) return { ok: false, error: 'This tablet has an old link. Open the setup link again.' };
  return { ok: true };
}
// A cell that starts with = + - @ could run as a formula
function sanitizeCell_(val) {
  var s = String(val === undefined || val === null ? '' : val);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return s.length > 5000 ? s.slice(0, 5000) : s;
}
function jsonOut_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
function getOrCreateSheet_(ss, name, headers) {
  var sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); if (headers && headers.length) sh.appendRow(headers); }
  return sh;
}
function rowsOf_(sheet) { return sheet && sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 3).getValues() : []; }
function parse_(s) { try { return JSON.parse(s); } catch (e) { return null; } }

function readAllState_(ss) {
  var students = [], meta = {};
  rowsOf_(ss.getSheetByName(STUDENTS_SHEET)).forEach(function(r) { var o = r[2] && parse_(r[2]); if (o && o.id) students.push(o); });
  rowsOf_(ss.getSheetByName(META_SHEET)).forEach(function(r) { if (r[0] && r[2]) { var o = parse_(r[2]); if (o !== null) meta[r[0]] = o; } });
  // One-time read of the very old single-cell copy
  if (!students.length) {
    var legacy = ss.getSheetByName(LEGACY_SHEET), prev = legacy && parse_(legacy.getRange('A1').getValue() || 'null');
    if (prev && Array.isArray(prev.students)) { students = prev.students; ['settings', 'customQs', 'adminPinHash', 'tripleStars', 'hostSessions'].forEach(function(k) { if (prev[k] !== undefined) meta[k] = prev[k]; }); }
  }
  if (!students.length) return { ok: true, empty: true, version: APP_VERSION };
  return { ok: true, version: APP_VERSION, students: students, settings: meta.settings || {}, customQs: meta.customQs || [], adminPinHash: meta.adminPinHash || '', adminPinAt: Number(meta.adminPinAt || 0), tripleStars: Number(meta.tripleStars || 0), tripleKids: max3_(meta.tripleKids), tripleStick: max3_(meta.tripleStick), hostSessions: meta.hostSessions || [], cloudSavedAt: meta.cloudSavedAt || '' };
}

// ---------------------------------------------------------------- merge (the same rules as mergeStudent in app.js)
function assignAll_() { var o = {}; for (var i = 0; i < arguments.length; i++) { var a = arguments[i] || {}; Object.keys(a).forEach(function(k) { o[k] = a[k]; }); } return o; }
function keys_() { var s = {}; for (var i = 0; i < arguments.length; i++) Object.keys(arguments[i] || {}).forEach(function(k) { s[k] = 1; }); return Object.keys(s); }
function byId_(a, b, max) { var m = {}; (a || []).concat(b || []).forEach(function(x) { if (x && x.id) m[x.id] = x; }); return Object.keys(m).map(function(k) { return m[k]; }).sort(function(x, y) { return String(x.id) < String(y.id) ? -1 : 1; }).slice(-max); }
function maxMap_(a, b, low) { var o = {}; keys_(a, b).forEach(function(k) { o[k] = Math.max(Number((a || {})[k] || low), Number((b || {})[k] || low)); }); return o; }

function max3_(a, b) { return [0, 1, 2].map(function(i) { return Math.max(Number((a || [])[i] || 0), Number((b || [])[i] || 0)); }); } // stars and stickers of the three in Triple I
function mergeFocus_(a, b) {
  if (!a || !b) return a || b;
  var o = { b: {}, h: {}, n: Math.max(Number(a.n || 0), Number(b.n || 0)) }, ab = a.b || {}, bb = b.b || {}, ah = a.h || {}, bh = b.h || {};
  keys_(ab, bb).forEach(function(k) { var x = ab[k], y = bb[k]; o.b[k] = typeof x !== 'number' ? y : typeof y !== 'number' ? x : k.indexOf('t_') === 0 ? Math.min(x, y) : Math.max(x, y); });
  keys_(ah, bh).forEach(function(k) { var m = {}; (ah[k] || []).concat(bh[k] || []).forEach(function(x) { if (Array.isArray(x)) m[x[0]] = x; }); o.h[k] = Object.keys(m).sort(function(x, y) { return x - y; }).map(function(t) { return m[t]; }).slice(-8); });
  return o;
}
function moreOf_(x, y, f) { var a = f(x), b = f(y); return a !== b ? (a > b ? x : y) : JSON.stringify(x || '') >= JSON.stringify(y || '') ? x : y; }
function mergeStudent_(a, b) {
  if (!a) return b;
  if (!b) return a;
  var n = Number(b.updatedAt || 0) >= Number(a.updatedAt || 0) ? assignAll_(a, b) : assignAll_(b, a);
  // set by a parent: the latest parent change wins, not the latest use of the app
  var pa = Number(a.cfgAt || 0), pb = Number(b.cfgAt || 0), parent = pa > pb ? a : b;
  if (pa !== pb) ['grade', 'door', 'pinHash', 'mission', 'reward', 'rewardGoal', 'langMode', 'timeLimitMin', 'gate', 'gradeHistory'].forEach(function(k) { if (parent[k] !== undefined) n[k] = parent[k]; });
  n.cfgAt = Math.max(pa, pb);
  ['seenIds', 'duaDone', 'seals', 'mindDone'].forEach(function(k) { n[k] = assignAll_(a[k], b[k]); });
  // the latest tap on each unit wins
  n.completedUnits = {}; n.flaggedUnits = {}; n.unitClock = {};
  keys_(a.completedUnits, b.completedUnits, a.flaggedUnits, b.flaggedUnits, a.unitClock, b.unitClock).forEach(function(u) {
    var ta = Number((a.unitClock || {})[u] || 0), tb = Number((b.unitClock || {})[u] || 0), from = ta > tb ? a : b;
    var val = function(k) { return ta === tb ? ((a[k] || {})[u] || (b[k] || {})[u]) : (from[k] || {})[u]; };
    if (val('completedUnits')) n.completedUnits[u] = val('completedUnits');
    if (val('flaggedUnits')) n.flaggedUnits[u] = val('flaggedUnits');
    if (Math.max(ta, tb)) n.unitClock[u] = Math.max(ta, tb);
  });
  // +time = still a mistake, -time = repaired; the latest event wins
  var mc = {}, has = function(s, q) { return (s.mistakes || []).indexOf(q) >= 0 ? 1 : 0; }, ids = {};
  (a.mistakes || []).concat(b.mistakes || []).forEach(function(q) { ids[q] = 1; });
  keys_(ids, a.mistakeClock, b.mistakeClock).forEach(function(q) { var x = Number((a.mistakeClock || {})[q] || has(a, q)), y = Number((b.mistakeClock || {})[q] || has(b, q)); mc[q] = Math.abs(x) === Math.abs(y) ? Math.max(x, y) : Math.abs(x) > Math.abs(y) ? x : y; });
  n.mistakes = Object.keys(mc).filter(function(q) { return mc[q] > 0; }).slice(-200);
  n.mistakeClock = {}; Object.keys(mc).filter(function(q) { return Math.abs(mc[q]) > 1; }).sort(function(x, y) { return Math.abs(mc[y]) - Math.abs(mc[x]); }).slice(0, 400).forEach(function(q) { n.mistakeClock[q] = mc[q]; });
  n.vocabBoxes = maxMap_(a.vocabBoxes, b.vocabBoxes, 1);
  n.vocabDue = maxMap_(a.vocabDue, b.vocabDue, 0);
  var tq = {}; (a.trustQueue || []).concat(b.trustQueue || []).forEach(function(t) { if (t && t.uid && n.completedUnits[t.uid] && !n.seals[t.uid]) tq[t.uid] = t; }); n.trustQueue = Object.keys(tq).map(function(k) { return tq[k]; });
  n.goodDeeds = byId_(a.goodDeeds, b.goodDeeds, 120); n.readLog = byId_(a.readLog, b.readLog, 60); n.examLog = byId_(a.examLog, b.examLog, 60);
  var sw = {}; (a.savedWords || []).concat(b.savedWords || []).forEach(function(w) { var o = typeof w === 'string' ? { w: w, en: '', si: '' } : w; if (!o || !o.w) return; var k = String(o.w).trim().toLowerCase(); if (k && (!sw[k] || (o.en && !sw[k].en))) sw[k] = { w: k, en: String(o.en || ''), si: String(o.si || '') }; }); n.savedWords = Object.keys(sw).map(function(k) { return sw[k]; }).slice(-300);
  var set = function(k) { var s = {}; (a[k] || []).concat(b[k] || []).forEach(function(x) { s[x] = 1; }); return Object.keys(s).sort(); };
  n.badges = set('badges'); n.dailyDates = set('dailyDates');
  n.missionsDone = Math.max(Number(a.missionsDone || 0), Number(b.missionsDone || 0));
  if (a.focus || b.focus) n.focus = mergeFocus_(a.focus, b.focus);
  // v9.3.0: parts that were read (all of them), order of the questions (the longer list), planned revision (the later one), days (every tablet for itself)
  var fd = {}; (a.famDays || []).concat(b.famDays || []).forEach(function(d) { fd[d] = 1; }); n.famDays = Object.keys(fd).sort().slice(-120);
  n.read = {}; keys_(a.read, b.read).forEach(function(u) { n.read[u] = Number((a.read || {})[u] || 0) | Number((b.read || {})[u] || 0); });
  n.asked = {}; keys_(a.asked, b.asked).forEach(function(u) { var x = (a.asked || {})[u] || [], y = (b.asked || {})[u] || []; n.asked[u] = moreOf_(x, y, function(v) { return Array.isArray(v) ? v.length : -1; }); });
  n.rev = {}; keys_(a.rev, b.rev).forEach(function(u) { var x = (a.rev || {})[u], y = (b.rev || {})[u]; n.rev[u] = moreOf_(x, y, function(v) { return Array.isArray(v) ? Number(v[2] || 0) : -1; }); });
  n.days = {}; keys_(a.days, b.days).forEach(function(d) { var x = (a.days || {})[d] || {}, y = (b.days || {})[d] || {}, sum = function(v) { return Array.isArray(v) ? Number(v[0] || 0) + Number(v[2] || 0) + Number(v[4] || 0) : -1; }; n.days[d] = assignAll_(x); Object.keys(y).forEach(function(k) { n.days[d][k] = moreOf_(x[k], y[k], sum); }); });
  if (a.usedDate === b.usedDate) { n.usedMinToday = Math.max(Number(a.usedMinToday || 0), Number(b.usedMinToday || 0)); n.extraMinToday = Math.max(Number(a.extraMinToday || 0), Number(b.extraMinToday || 0)); }
  // one tablet has already moved the child to another grade: that grade's marks count, the older marks go to its history
  if (a.grade && b.grade && a.grade !== b.grade) {
    var now = n.grade === b.grade ? b : a, before = now === b ? a : b;
    ['completedUnits', 'flaggedUnits', 'unitClock', 'mistakeClock', 'rev'].forEach(function(k) { n[k] = assignAll_(now[k]); });
    n.mistakes = (now.mistakes || []).slice(); n.trustQueue = (now.trustQueue || []).filter(function(t) { return t && t.uid && n.completedUnits[t.uid] && !n.seals[t.uid]; });
    n.missionDay = now.missionDay || null; n.currentTerm = now.currentTerm || 1;
    n.gradeHistory = (now.gradeHistory || []).map(function(h) { return h.g === before.grade ? assignAll_(h, { done: assignAll_(before.completedUnits, h.done) }) : h; });
  }
  Object.keys(n.rev).forEach(function(u) { if (!n.completedUnits[u] && !n.seals[u]) delete n.rev[u]; });
  delete n.pin;
  return n;
}

// Shrinks step by step and always returns complete JSON. A cut-off text could never be read again.
function fitStudentPayload_(st) {
  var c = assignAll_(st); delete c.pin;
  var fits = function() { return JSON.stringify(c).length <= MAX_CELL_CHARS; };
  var lastKeys = function(k, n) { var o = {}; Object.keys(c[k] || {}).slice(-n).forEach(function(x) { o[x] = c[k][x]; }); c[k] = o; };
  var steps = [function() { if (c.focus) c.focus = { b: c.focus.b || {}, h: {}, n: c.focus.n || 0 }; }, function() { lastKeys('seenIds', 1000); }, function() { lastKeys('seenIds', 300); }, function() { lastKeys('mistakeClock', 150); }, function() { c.mistakes = (c.mistakes || []).slice(-100); }, function() { c.goodDeeds = (c.goodDeeds || []).slice(-50); }, function() { c.savedWords = (c.savedWords || []).slice(-150); }, function() { c.seenIds = {}; }, function() { var k = Object.keys(c.days || {}).sort(), o = {}; k.slice(-45).forEach(function(d) { o[d] = c.days[d]; }); c.days = o; }, function() { c.gradeHistory = (c.gradeHistory || []).slice(-1); }, function() { c.savedWords = (c.savedWords || []).slice(-50); c.mistakeClock = {}; }];
  for (var i = 0; i < steps.length && !fits(); i++) steps[i]();
  if (!fits()) throw new Error('The progress of ' + st.id + ' is too large to save. Nothing was changed.');
  return JSON.stringify(c);
}

function writeRows_(sheet, items) { // items: [[key, json]]
  var now = new Date().toISOString(), at = {};
  rowsOf_(sheet).forEach(function(r, i) { if (r[0]) at[String(r[0])] = i + 2; });
  items.forEach(function(it) { if (at[it[0]]) sheet.getRange(at[it[0]], 1, 1, 3).setValues([[it[0], now, it[1]]]); else sheet.appendRow([it[0], now, it[1]]); });
}

// ---------------------------------------------------------------- web app
// GET shows only that the address works. It never accepts a token.
function doGet() { return jsonOut_({ ok: false, app: 'AIIA FORCE', version: APP_VERSION, error: 'This address works. The app talks to it by POST.' }); }

function doPost(e) {
  var lock = LockService.getScriptLock(), locked = false;
  try {
    if (!e || !e.postData || !e.postData.contents) return jsonOut_({ ok: false, error: 'Empty request' });
    var p = JSON.parse(e.postData.contents), auth = checkAuth_(p.token);
    if (!auth.ok) return jsonOut_(auth);
    var ss = getSheet_();
    if (p.action === 'pull') return jsonOut_(readAllState_(ss));
    if (p.action !== 'push') return jsonOut_({ ok: false, error: 'Unknown action' });

    lock.waitLock(20000); locked = true;
    var cur = readAllState_(ss), inc = p.state || {}, map = {};
    (cur.students || []).forEach(function(s) { if (s && s.id) map[s.id] = s; });
    (inc.students || []).forEach(function(s) { if (s && s.id) map[s.id] = mergeStudent_(map[s.id], s); });
    var students = Object.keys(map).map(function(k) { return map[k]; });

    var q = {}; (cur.customQs || []).concat(inc.customQs || []).forEach(function(x) { if (x && x.id && !(q[x.id] && q[x.id].deleted)) q[x.id] = x; });
    // family settings and the admin PIN hash: the newest change wins, never the last tablet that happened to sync
    var cs = cur.settings || {}, is = inc.settings || {}, settings = Number(is.familyAt || 0) >= Number(cs.familyAt || 0) ? assignAll_(cs, is) : assignAll_(is, cs);
    ['syncToken', 'sheetsUrl', 'deviceRole', 'autoFullscreen', 'tripleTimeLimitMin'].forEach(function(k) { delete settings[k]; });
    var incPin = inc.adminPinHash && Number(inc.adminPinAt || 0) >= Number(cur.adminPinAt || 0) && (Number(inc.adminPinAt || 0) > 0 || !cur.adminPinHash);
    var meta = {
      settings: settings, customQs: Object.keys(q).map(function(k) { return q[k]; }).slice(-200),
      adminPinHash: incPin ? inc.adminPinHash : (cur.adminPinHash || ''), adminPinAt: incPin ? Number(inc.adminPinAt || 0) : Number(cur.adminPinAt || 0),
      tripleStars: Math.max(Number(cur.tripleStars || 0), Number(inc.tripleStars || 0)), tripleKids: max3_(cur.tripleKids, inc.tripleKids), tripleStick: max3_(cur.tripleStick, inc.tripleStick), hostSessions: byId_(cur.hostSessions, inc.hostSessions, 100), cloudSavedAt: new Date().toISOString()
    };
    // prepare every text first; only then write, so a problem cannot leave half a family
    var rows = students.map(function(s) { return [String(s.id), fitStudentPayload_(s)]; });
    var metaRows = Object.keys(meta).map(function(k) { var v = meta[k]; while (Array.isArray(v) && v.length && JSON.stringify(v).length > MAX_CELL_CHARS) v = v.slice(1); return [k, JSON.stringify(v)]; });
    writeRows_(getOrCreateSheet_(ss, STUDENTS_SHEET, ['studentId', 'updatedAt', 'jsonPayload']), rows);
    writeRows_(getOrCreateSheet_(ss, META_SHEET, ['metaKey', 'updatedAt', 'jsonPayload']), metaRows);

    if (Array.isArray(p.batch) && p.batch.length) {
      var log = getOrCreateSheet_(ss, LOG_SHEET, ['Timestamp', 'Device', 'User', 'Event', 'Summary']);
      var add = p.batch.slice(-200).map(function(x) { return [sanitizeCell_(x.ts), sanitizeCell_(p.device || 'Web'), sanitizeCell_(x.user), sanitizeCell_(x.type), sanitizeCell_(JSON.stringify(x.payload || {}))]; });
      log.getRange(log.getLastRow() + 1, 1, add.length, 5).setValues(add);
      if (log.getLastRow() > MAX_LOG_ROWS + 500) log.deleteRows(2, log.getLastRow() - MAX_LOG_ROWS);
    }
    return jsonOut_({ ok: true, state: assignAll_({ version: APP_VERSION, students: students }, meta) });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message || err) });
  } finally {
    if (locked) try { lock.releaseLock(); } catch (x) {}
  }
}
