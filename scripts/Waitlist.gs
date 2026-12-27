function waitlistSheet_() {
  const book = SpreadsheetApp.openById("1JhDv77re6xb7tODONJ3W-AaMgtunzyZ8xwUgUfWTbt0");
  const sheet = book.getSheetByName("Waitlist");
  if (!sheet || sheet.getRange("A1").getValue() !== "Email") throw Error("Check Waitlist and A1.");
  return sheet;
}

function installWaitlist() {
  waitlistSheet_();
  for (const trigger of ScriptApp.getProjectTriggers()) {
    if (trigger.getHandlerFunction() === "syncWaitlist") ScriptApp.deleteTrigger(trigger);
  }
  console.log("Ready for web app deployment.");
}

function reply_(ok) {
  return ContentService.createTextOutput(JSON.stringify({ok})).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    if (!e || !e.postData || e.postData.contents.length > 2048) return reply_(false);
    const data = JSON.parse(e.postData.contents);
    if (typeof data.key !== "string" || data.consent !== true || typeof data.email !== "string") return reply_(false);
    const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, data.key)
      .map(b => (b & 255).toString(16).padStart(2, "0")).join("");
    if (digest !== "b6e1aa5c37eb324a91c48ca1c1d80bf380a45f098328574aa4a37735625f3055") return reply_(false);
    const email = data.email.trim().toLowerCase();
    if (email.length > 254 || !/^[^=\s@][^\s@]*@[^\s@]+\.[^\s@]+$/.test(email)) return reply_(false);
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(8000)) return reply_(false);
    try {
      const sheet = waitlistSheet_();
      const last = sheet.getLastRow();
      const exists = sheet.getRange(1, 1, last, 1).getValues()
        .some(row => String(row[0]).trim().toLowerCase() === email);
      if (!exists) {
        if (last === sheet.getMaxRows()) sheet.insertRowsAfter(last, 1);
        sheet.getRange(last + 1, 1, 1, 3).setNumberFormat("@").setValues([
          [email, "Launch email consent granted — v1", new Date().toISOString()]
        ]);
        SpreadsheetApp.flush();
      }
      return reply_(true);
    } finally {
      lock.releaseLock();
    }
  } catch {
    return reply_(false);
  }
}
