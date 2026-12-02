// Paste into Google Sheet -> Extensions -> Apps Script -> Deploy as Web App (Anyone)
function doGet(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var qSheet = ss.getSheetByName("Questions");
  var rows = qSheet ? qSheet.getDataRange().getValues() : [];
  var list = [];
  for (var i = 1; i < rows.length; i++) {
    if (!rows[i][1]) continue;
    list.push({
      t: String(rows[i][0] || "Custom"),
      q: String(rows[i][1]),
      o: [String(rows[i][2]), String(rows[i][3]), String(rows[i][4]), String(rows[i][5])],
      a: 0,
      tip: String(rows[i][6] || "")
    });
  }
  return ContentService.createTextOutput(JSON.stringify({ ok: true, questions: list }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var lb = ss.getSheetByName("Leaderboard") || ss.insertSheet("Leaderboard");
  if (lb.getLastRow() === 0) {
    lb.appendRow(["Updated", "Student", "Grade", "TotalXP", "HighScore", "Wins", "BestStreak"]);
  }
  var data = JSON.parse(e.postData.contents);
  (data.students || []).forEach(function(s) {
    lb.appendRow([new Date(), s.name, s.gradeLabel, s.xp, s.highScore, s.wins, s.bestStreak]);
  });
  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}
