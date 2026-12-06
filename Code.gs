// AIIA FORCE v8.6 — Two-Way Live Cloud Sync (PUSH + PULL + Full Multi-Device Union Merge)
// Deploy as Web App: Execute as "Me", Who has access: "Anyone"
function doGet(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('AIIA_STATE_V8') || ss.insertSheet('AIIA_STATE_V8');
  var raw = sheet.getRange('A1').getValue();
  var out = raw ? raw : JSON.stringify({ ok: true, empty: true });
  return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var stateSheet = ss.getSheetByName('AIIA_STATE_V8') || ss.insertSheet('AIIA_STATE_V8');
    var logSheet = ss.getSheetByName('AIIA_LOG_V8') || ss.insertSheet('AIIA_LOG_V8');
    if (logSheet.getLastRow() === 0) {
      logSheet.appendRow(['Timestamp', 'Device', 'User', 'Event', 'Summary']);
    }
    var existingRaw = stateSheet.getRange('A1').getValue();
    var merged = payload.state || {};
    if (existingRaw) {
      try {
        var prev = JSON.parse(existingRaw);
        if (prev.students && merged.students) {
          merged.students = merged.students.map(function(st, i) {
            var old = prev.students[i];
            if (!old) return st;
            var newer = (st.updatedAt || 0) >= (old.updatedAt || 0) ? st : old;
            newer.seenIds = Object.assign({}, old.seenIds || {}, st.seenIds || {});
            newer.completedUnits = Object.assign({}, old.completedUnits || {}, st.completedUnits || {});
            newer.duaDone = Object.assign({}, old.duaDone || {}, st.duaDone || {});
            var vb = Object.assign({}, old.vocabBoxes || {});
            Object.keys(st.vocabBoxes || {}).forEach(function(k) { vb[k] = Math.max(vb[k] || 1, st.vocabBoxes[k] || 1); });
            newer.vocabBoxes = vb;
            var seenGd = {};
            newer.goodDeeds = (old.goodDeeds || []).concat(st.goodDeeds || []).filter(function(g) {
              if (!g || !g.id || seenGd[g.id]) return false;
              seenGd[g.id] = true; return true;
            }).slice(-120);
            newer.badges = Array.from(new Set((old.badges || []).concat(st.badges || [])));
            newer.dailyDates = Array.from(new Set((old.dailyDates || []).concat(st.dailyDates || [])));
            newer.savedWords = Array.from(new Set((old.savedWords || []).concat(st.savedWords || [])));
            return newer;
          });
        }
      } catch (err) {}
    }
    merged.cloudSavedAt = new Date().toISOString();
    stateSheet.getRange('A1').setValue(JSON.stringify(merged));
    if (payload.batch && payload.batch.length) {
      payload.batch.forEach(function(item) {
        logSheet.appendRow([item.ts || new Date().toISOString(), payload.device || 'Web', item.user || '', item.type || '', JSON.stringify(item.payload || {})]);
      });
    }
    return ContentService.createTextOutput(JSON.stringify({ ok: true, state: merged })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) })).setMimeType(ContentService.MimeType.JSON);
  }
}
