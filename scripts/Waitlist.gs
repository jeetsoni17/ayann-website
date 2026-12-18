/** @OnlyCurrentDoc */
const SOURCE = "https://ayann-website.netlify.app/api/waitlist-sync";

function installWaitlist() {
  const sheet = waitlistSheet_();
  const properties = PropertiesService.getUserProperties();
  let key = properties.getProperty("AYANN_KEY");
  if (!key) {
    key = Utilities.getUuid() + Utilities.getUuid();
    properties.setProperty("AYANN_KEY", key);
  }
  const fingerprint = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, key)
    .map(b => (b & 255).toString(16).padStart(2, "0")).join("");
  // A saved schedule survives code changes. Replace it only after creation succeeds.
  const previous = ScriptApp.getProjectTriggers().filter(t =>
    t.getHandlerFunction() === "syncWaitlist" && t.getEventType() === ScriptApp.EventType.CLOCK
  );
  ScriptApp.newTrigger("syncWaitlist").timeBased().everyMinutes(1).create();
  previous.forEach(trigger => ScriptApp.deleteTrigger(trigger));
  console.log("AYANN pairing code: " + fingerprint);
  SpreadsheetApp.getUi().alert("AYANN pairing code (safe to share with Codex):\n" + fingerprint);
}

function waitlistSheet_() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  if (book.getId() !== "1JhDv77re6xb7tODONJ3W-AaMgtunzyZ8xwUgUfWTbt0") throw Error("Open AYANN Launch Waitlist.");
  const sheet = book.getSheetByName("Waitlist");
  if (!sheet || sheet.getRange("A1").getValue() !== "Email") throw Error("Check the Waitlist tab and email header.");
  return sheet;
}

function syncWaitlist() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const sheet = waitlistSheet_();
    const key = PropertiesService.getUserProperties().getProperty("AYANN_KEY");
    if (!key) throw Error("Run installWaitlist first.");
    const seen = new Set(sheet.getRange(1, 1, sheet.getLastRow(), 1).getValues()
      .map(row => String(row[0]).trim().toLowerCase()));
    // Reconcile from the beginning to pick up late commits and retry missed writes.
    let after = "0";
    while (true) {
      const result = UrlFetchApp.fetch(SOURCE, {
        method: "post", contentType: "application/json", payload: JSON.stringify({after}),
        headers: {Authorization: "Bearer " + key}, followRedirects: false, muteHttpExceptions: true
      });
      if (result.getResponseCode() !== 200) throw Error("Waitlist sync unavailable: " + result.getResponseCode());
      const {rows, next} = JSON.parse(result.getContentText());
      const additions = [];
      for (const row of rows) {
        const email = row.email.trim().toLowerCase();
        if (seen.has(email)) continue;
        seen.add(email);
        additions.push([email, "Launch email consent granted — v1", new Date(row.registered_at).toISOString()]);
      }
      if (additions.length) {
        const last = sheet.getLastRow();
        const extra = last + additions.length - sheet.getMaxRows();
        if (extra > 0) sheet.insertRowsAfter(sheet.getMaxRows(), extra);
        sheet.getRange(last + 1, 1, additions.length, 3).setNumberFormat("@").setValues(additions);
        SpreadsheetApp.flush();
      }
      if (!next) break;
      after = next;
    }
  } finally {
    lock.releaseLock();
  }
}
