// AIIA FORCE v9.0.2 — Hardened Two-Way Cloud Sync
// Features: Per-student Sheet rows (<50k chars/cell), LockService, Deny-by-Default Sync Token Auth,
// POST-only token transport (no query-string token leak), Formula Injection Sanitization,
// Full v9.0.2 state merge (flaggedUnits, currentTerm, hostSessions, settings, tripleStars, tasbihCount).
// Deploy as Web App: Execute as "Me", Who has access: "Anyone"
// REQUIRED FIRST STEP: Run setAiiaSyncToken("your-secret-family-token") once in Apps Script.

var APP_VERSION = '9.0.2';
var STUDENTS_SHEET = 'AIIA_STUDENTS_V861';
var META_SHEET = 'AIIA_META_V861';
var LOG_SHEET = 'AIIA_LOG_V8';
var LEGACY_SHEET = 'AIIA_STATE_V8';
var MAX_CELL_CHARS = 48000;

function setAiiaSyncToken(token) {
  var clean = String(token || '').trim();
  if (clean.length < 8) {
    throw new Error('AIIA_SYNC_TOKEN must be at least 8 characters long.');
  }
  PropertiesService.getScriptProperties().setProperty('AIIA_SYNC_TOKEN', clean);
  return 'AIIA_SYNC_TOKEN updated (length ' + clean.length + ')';
}

function constantTimeEquals_(a, b) {
  var sa = String(a || '');
  var sb = String(b || '');
  var diff = sa.length ^ sb.length;
  var len = Math.max(sa.length, sb.length);
  for (var i = 0; i < len; i++) {
    diff |= (sa.charCodeAt(i) || 0) ^ (sb.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function checkAuth_(token) {
  var expected = PropertiesService.getScriptProperties().getProperty('AIIA_SYNC_TOKEN') || '';
  if (!expected) {
    return {
      ok: false,
      error: 'Sync token not configured on server. Run setAiiaSyncToken("your-secret") once in Apps Script.'
    };
  }
  if (!constantTimeEquals_(String(token || '').trim(), expected)) {
    return { ok: false, error: 'Unauthorized sync token' };
  }
  return { ok: true };
}

// Neutralize Google Sheets formula injection (=, +, -, @, tab, CR)
function sanitizeCell_(val) {
  var s = String(val === undefined || val === null ? '' : val);
  if (/^[=+\-@\t\r]/.test(s)) {
    return "'" + s;
  }
  return s.length > 5000 ? s.slice(0, 5000) : s;
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateSheet_(ss, name, headers) {
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    if (headers && headers.length) sh.appendRow(headers);
  }
  return sh;
}

function readAllState_(ss) {
  var stSheet = ss.getSheetByName(STUDENTS_SHEET);
  var metaSheet = ss.getSheetByName(META_SHEET);
  var students = [];
  var meta = {};

  if (stSheet && stSheet.getLastRow() > 1) {
    var rows = stSheet.getRange(2, 1, stSheet.getLastRow() - 1, 3).getValues();
    for (var i = 0; i < rows.length; i++) {
      if (rows[i][2]) {
        try {
          var parsedSt = JSON.parse(rows[i][2]);
          if (parsedSt && parsedSt.id) students.push(parsedSt);
        } catch (e) {}
      }
    }
  }

  if (metaSheet && metaSheet.getLastRow() > 1) {
    var mRows = metaSheet.getRange(2, 1, metaSheet.getLastRow() - 1, 3).getValues();
    for (var j = 0; j < mRows.length; j++) {
      if (mRows[j][0] && mRows[j][2]) {
        try { meta[mRows[j][0]] = JSON.parse(mRows[j][2]); } catch (e) {}
      }
    }
  }

  // One-time fallback read from legacy single-cell AIIA_STATE_V8!A1 if new sheets are empty
  if (students.length === 0) {
    var legacy = ss.getSheetByName(LEGACY_SHEET);
    if (legacy) {
      var raw = legacy.getRange('A1').getValue();
      if (raw) {
        try {
          var prev = JSON.parse(raw);
          if (prev && Array.isArray(prev.students)) {
            students = prev.students;
            meta.settings = prev.settings || {};
            meta.customQs = prev.customQs || [];
            meta.adminPinHash = prev.adminPinHash || '';
            meta.tripleStars = prev.tripleStars || 0;
            meta.tasbihCount = prev.tasbihCount || 0;
            meta.hostSessions = prev.hostSessions || [];
          }
        } catch (e) {}
      }
    }
  }

  if (students.length === 0) return { ok: true, empty: true, version: APP_VERSION };
  return {
    ok: true,
    version: APP_VERSION,
    students: students,
    settings: meta.settings || {},
    customQs: meta.customQs || [],
    adminPinHash: meta.adminPinHash || '',
    tripleStars: meta.tripleStars || 0,
    tasbihCount: meta.tasbihCount || 0,
    hostSessions: meta.hostSessions || [],
    cloudSavedAt: meta.cloudSavedAt || ''
  };
}

function normalizeSavedWord_(w) {
  if (typeof w === 'string') {
    var clean = w.trim().toLowerCase();
    return clean ? { w: clean, en: '', si: '' } : null;
  }
  if (w && typeof w === 'object' && w.w) {
    var key = String(w.w).trim().toLowerCase();
    return key ? { w: key, en: String(w.en || ''), si: String(w.si || '') } : null;
  }
  return null;
}

function mergeStudent_(oldSt, newSt) {
  if (!oldSt) return newSt;
  if (!newSt) return oldSt;
  var newer = (newSt.updatedAt || 0) >= (oldSt.updatedAt || 0)
    ? Object.assign({}, oldSt, newSt)
    : Object.assign({}, newSt, oldSt);

  newer.seenIds = Object.assign({}, oldSt.seenIds || {}, newSt.seenIds || {});
  newer.completedUnits = Object.assign({}, oldSt.completedUnits || {}, newSt.completedUnits || {});
  newer.flaggedUnits = Object.assign({}, oldSt.flaggedUnits || {}, newSt.flaggedUnits || {});
  newer.duaDone = Object.assign({}, oldSt.duaDone || {}, newSt.duaDone || {});
  newer.currentTerm = Math.max(Number(oldSt.currentTerm || 1), Number(newSt.currentTerm || 1));

  var vb = Object.assign({}, oldSt.vocabBoxes || {});
  Object.keys(newSt.vocabBoxes || {}).forEach(function(k) {
    vb[k] = Math.max(Number(vb[k] || 1), Number(newSt.vocabBoxes[k] || 1));
  });
  newer.vocabBoxes = vb;

  var seenGd = {};
  newer.goodDeeds = (oldSt.goodDeeds || []).concat(newSt.goodDeeds || []).filter(function(g) {
    if (!g || !g.id || seenGd[g.id]) return false;
    seenGd[g.id] = true;
    return true;
  }).slice(-120);

  var swMap = {};
  (oldSt.savedWords || []).concat(newSt.savedWords || []).forEach(function(raw) {
    var item = normalizeSavedWord_(raw);
    if (!item) return;
    if (!swMap[item.w] || (item.en && !swMap[item.w].en)) {
      swMap[item.w] = item;
    }
  });
  newer.savedWords = Object.keys(swMap).map(function(k) { return swMap[k]; }).slice(-300);

  var seenM = {};
  newer.mistakes = (oldSt.mistakes || []).concat(newSt.mistakes || []).filter(function(m) {
    var key = (typeof m === 'string') ? m : (m && (m.id || m.q) ? (m.id || m.q) : '');
    if (!key || seenM[key]) return false;
    seenM[key] = true;
    return true;
  }).slice(-200);

  newer.badges = Array.from(new Set((oldSt.badges || []).concat(newSt.badges || [])));
  newer.dailyDates = Array.from(new Set((oldSt.dailyDates || []).concat(newSt.dailyDates || [])));
  delete newer.pin; // Never persist plaintext PIN in cloud
  return newer;
}

function fitStudentPayload_(st) {
  var copy = Object.assign({}, st);
  delete copy.pin;
  var payloadStr = JSON.stringify(copy);
  if (payloadStr.length <= MAX_CELL_CHARS) return payloadStr;

  // Trim oldest seenIds, mistakes, goodDeeds progressively if approaching Sheets 50k char limit
  var keys = Object.keys(copy.seenIds || {});
  if (keys.length > 1000) {
    var trimmed = {};
    keys.slice(-1000).forEach(function(k) { trimmed[k] = copy.seenIds[k]; });
    copy.seenIds = trimmed;
    payloadStr = JSON.stringify(copy);
  }
  if (payloadStr.length > MAX_CELL_CHARS && Array.isArray(copy.mistakes)) {
    copy.mistakes = copy.mistakes.slice(-100);
    payloadStr = JSON.stringify(copy);
  }
  if (payloadStr.length > MAX_CELL_CHARS && Array.isArray(copy.goodDeeds)) {
    copy.goodDeeds = copy.goodDeeds.slice(-60);
    payloadStr = JSON.stringify(copy);
  }
  return payloadStr.length <= MAX_CELL_CHARS ? payloadStr : payloadStr.slice(0, MAX_CELL_CHARS);
}

function writePerStudentRows_(ss, students, meta) {
  var stSheet = getOrCreateSheet_(ss, STUDENTS_SHEET, ['studentId', 'updatedAt', 'jsonPayload']);
  var metaSheet = getOrCreateSheet_(ss, META_SHEET, ['metaKey', 'updatedAt', 'jsonPayload']);
  var nowIso = new Date().toISOString();

  var existingIds = {};
  if (stSheet.getLastRow() > 1) {
    var colA = stSheet.getRange(2, 1, stSheet.getLastRow() - 1, 1).getValues();
    for (var i = 0; i < colA.length; i++) {
      if (colA[i][0]) existingIds[String(colA[i][0])] = i + 2;
    }
  }
  students.forEach(function(st) {
    var sid = String(st.id || 'UNKNOWN');
    var payloadStr = fitStudentPayload_(st);
    var rowNum = existingIds[sid];
    if (rowNum) {
      stSheet.getRange(rowNum, 1, 1, 3).setValues([[sid, nowIso, payloadStr]]);
    } else {
      stSheet.appendRow([sid, nowIso, payloadStr]);
    }
  });

  var existingMeta = {};
  if (metaSheet.getLastRow() > 1) {
    var mColA = metaSheet.getRange(2, 1, metaSheet.getLastRow() - 1, 1).getValues();
    for (var j = 0; j < mColA.length; j++) {
      if (mColA[j][0]) existingMeta[String(mColA[j][0])] = j + 2;
    }
  }
  Object.keys(meta).forEach(function(k) {
    var val = meta[k];
    var mStr = JSON.stringify(val);
    if (mStr.length > MAX_CELL_CHARS && Array.isArray(val)) {
      var shrunk = val.slice();
      while (shrunk.length > 0 && JSON.stringify(shrunk).length > MAX_CELL_CHARS) {
        shrunk.shift();
      }
      mStr = JSON.stringify(shrunk);
    }
    var r = existingMeta[k];
    if (r) {
      metaSheet.getRange(r, 1, 1, 3).setValues([[k, nowIso, mStr]]);
    } else {
      metaSheet.appendRow([k, nowIso, mStr]);
    }
  });
}

// GET is intentionally restricted so sync tokens are never sent in URL query strings.
function doGet() {
  return jsonOut_({
    ok: false,
    error: 'Use POST with action:"pull" and token in request body (GET query-string tokens are disabled for security).'
  });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    if (!e || !e.postData || !e.postData.contents) {
      return jsonOut_({ ok: false, error: 'Empty POST body' });
    }
    var payload = JSON.parse(e.postData.contents);
    var auth = checkAuth_(payload.token);
    if (!auth.ok) {
      return jsonOut_(auth);
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();

    // Secure POST-based pull
    if (payload.action === 'pull') {
      return jsonOut_(readAllState_(ss));
    }

    var logSheet = getOrCreateSheet_(ss, LOG_SHEET, ['Timestamp', 'Device', 'User', 'Event', 'Summary']);
    var current = readAllState_(ss);
    var incoming = payload.state || {};

    // Preserve ALL students by ID (never drop a Sheet student absent from incoming payload)
    var mergedMap = {};
    (current.students || []).forEach(function(s) {
      if (s && s.id) mergedMap[s.id] = s;
    });
    (incoming.students || []).forEach(function(st) {
      if (st && st.id) mergedMap[st.id] = mergeStudent_(mergedMap[st.id], st);
    });
    var mergedStudents = Object.keys(mergedMap).map(function(id) { return mergedMap[id]; });

    // Merge customQs by id
    var qMap = {};
    (current.customQs || []).concat(incoming.customQs || []).forEach(function(q) {
      if (q && q.id) qMap[q.id] = q;
    });
    var mergedCustomQs = Object.keys(qMap).map(function(k) { return qMap[k]; }).slice(-200);

    // Merge hostSessions by id
    var hsMap = {};
    (current.hostSessions || []).concat(incoming.hostSessions || []).forEach(function(h) {
      if (h && h.id) hsMap[h.id] = h;
    });
    var mergedHostSessions = Object.keys(hsMap).map(function(k) { return hsMap[k]; }).slice(-100);

    var nowIso = new Date().toISOString();
    var cleanSettings = Object.assign({}, current.settings || {}, incoming.settings || {});
    delete cleanSettings.syncToken; // Never persist secret token into Sheet

    var metaToSave = {
      settings: cleanSettings,
      customQs: mergedCustomQs,
      adminPinHash: incoming.adminPinHash || current.adminPinHash || '',
      tripleStars: Math.max(Number(current.tripleStars || 0), Number(incoming.tripleStars || 0)),
      tasbihCount: Math.max(Number(current.tasbihCount || 0), Number(incoming.tasbihCount || 0)),
      hostSessions: mergedHostSessions,
      cloudSavedAt: nowIso
    };

    writePerStudentRows_(ss, mergedStudents, metaToSave);

    if (Array.isArray(payload.batch) && payload.batch.length) {
      var rowsToAdd = payload.batch.slice(-200).map(function(item) {
        return [
          sanitizeCell_(item.ts || nowIso),
          sanitizeCell_(payload.device || 'Web'),
          sanitizeCell_(item.user || ''),
          sanitizeCell_(item.type || ''),
          sanitizeCell_(JSON.stringify(item.payload || {}))
        ];
      });
      logSheet.getRange(logSheet.getLastRow() + 1, 1, rowsToAdd.length, 5).setValues(rowsToAdd);
    }

    return jsonOut_({
      ok: true,
      state: {
        version: APP_VERSION,
        students: mergedStudents,
        settings: cleanSettings,
        customQs: mergedCustomQs,
        adminPinHash: metaToSave.adminPinHash,
        tripleStars: metaToSave.tripleStars,
        tasbihCount: metaToSave.tasbihCount,
        hostSessions: mergedHostSessions,
        cloudSavedAt: nowIso
      }
    });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}
