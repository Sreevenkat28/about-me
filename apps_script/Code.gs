/**
 * Contact form backend for the About Me site.
 * Each message is added to a Google Sheet and emailed to NOTIFY_EMAIL.
 *
 * Setup (once):
 * 1. Go to https://script.google.com and click New project.
 * 2. Delete the sample code, paste this whole file in, and save.
 * 3. Pick "setup" in the function menu at the top, click Run, and allow access.
 *    The log shows the link to your new spreadsheet.
 * 4. Deploy > New deployment > Web app.
 *    Execute as: Me.   Who has access: Anyone.
 * 5. Copy the web app URL (it ends in /exec) into CONTACT_URL in script.js.
 */
const NOTIFY_EMAIL = "simisetty.sreevenkat@gmail.com";
const MAX_PER_HOUR = 30; // stops spam from using up the daily email limit

function setup() {
  Logger.log("Messages will be saved here: " + getSpreadsheet_().getUrl());
  Logger.log("Emails left today: " + MailApp.getRemainingDailyQuota());
}

function getSpreadsheet_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty("SHEET_ID");
  if (id) return SpreadsheetApp.openById(id);
  const book = SpreadsheetApp.create("About Me site messages");
  book.getSheets()[0].appendRow(["Date", "Name", "Email", "Message"]);
  book.getSheets()[0].setFrozenRows(1);
  props.setProperty("SHEET_ID", book.getId());
  return book;
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.website) return reply_({ ok: true }); // hidden field: only bots fill it in

    const name = String(data.name || "").replace(/\s+/g, " ").trim().slice(0, 100);
    const email = String(data.email || "").trim().slice(0, 200);
    const message = String(data.message || "").trim().slice(0, 4000);
    if (!name || !message || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) {
      return reply_({ ok: false, error: "invalid" });
    }

    lock.waitLock(10000);
    const cache = CacheService.getScriptCache();
    const key = "count-" + Math.floor(Date.now() / 3600000);
    const count = Number(cache.get(key) || 0);
    if (count >= MAX_PER_HOUR) return reply_({ ok: false, error: "busy" });
    cache.put(key, String(count + 1), 3600);

    getSpreadsheet_().getSheets()[0]
      .appendRow([new Date(), asText_(name), asText_(email), asText_(message)]);

    // The message is already saved, so a mail problem shouldn't fail the form
    try {
      MailApp.sendEmail({
        to: NOTIFY_EMAIL,
        replyTo: email,
        subject: "Website message from " + name,
        body: "Name: " + name + "\nEmail: " + email + "\n\n" + message,
      });
    } catch (mailError) {
      console.error(mailError);
    }
    return reply_({ ok: true });
  } catch (error) {
    console.error(error);
    return reply_({ ok: false, error: "server" });
  } finally {
    lock.releaseLock();
  }
}

// Stop a message like "=IMPORTXML(...)" from running as a spreadsheet formula
function asText_(value) {
  return /^[=+\-@]/.test(value) ? "'" + value : value;
}

function reply_(result) {
  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}
