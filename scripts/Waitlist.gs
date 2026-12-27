function installRecovery() {
  recoverWaitlist();
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === "recoverWaitlist")) {
    ScriptApp.newTrigger("recoverWaitlist").timeBased().everyHours(1).create();
  }
  console.log("Hourly recovery active.");
}

function recoverWaitlist() {
  const token = PropertiesService.getUserProperties().getProperty("AYANN_KEY");
  if (!token) throw Error("Missing pairing key");
  const sheet = waitlistSheet_();
  const consent = "Launch email consent granted — v1";
  const records = new Map();
  for (const [address, status, date] of sheet.getDataRange().getValues().slice(1)) {
    const email = String(address).trim().toLowerCase();
    if (status !== consent || !/^[^=\s@][^\s@]*@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !date || isNaN(Date.parse(date))) continue;
    records.set(email, {email, registered_at: new Date(date).toISOString()});
  }
  const rows = Array.from(records.values());
  let pending;
  for (let i=0; i<Math.max(1,rows.length); i+=500) {
    const result = UrlFetchApp.fetch("https://wifmocdsotewzowsdzuf.supabase.co/rest/v1/rpc/ayann_reconcile", {
      method:"post", headers:{apikey:"sb_publishable_4KLIBPLgm19XALmuoagHig_NuqiLSkh"}, contentType:"application/json",
      payload:JSON.stringify({p_token:token,p_rows:rows.slice(i,i+500)}),
      followRedirects:false, muteHttpExceptions:true
    });
    if (result.getResponseCode() !== 200) throw Error("Recovery failed " + result.getResponseCode());
    pending = JSON.parse(result.getContentText());
    if (!Array.isArray(pending)) throw Error("Invalid confirmation");
  }
  console.log("Compared " + rows.length + " registrations.");
  if (!pending.length) return;
  const lock=LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const last=sheet.getLastRow();
    const seen=new Set(sheet.getRange(1,1,last,1).getValues().map(r=>String(r[0]).trim().toLowerCase()));
    const additions=pending.filter(r=>!seen.has(r.email) && !r.email.startsWith("="))
      .map(r=>[r.email,consent,new Date(r.registered_at).toISOString()]);
    if (!additions.length) return;
    const extra=last+additions.length-sheet.getMaxRows();
    if (extra>0) sheet.insertRowsAfter(sheet.getMaxRows(),extra);
    sheet.getRange(last+1,1,additions.length,3).setNumberFormat("@").setValues(additions);
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
}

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
