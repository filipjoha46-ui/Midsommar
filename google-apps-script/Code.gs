/**
 * Midsommar på Rostorp – baksida för anmälan (Google Apps Script).
 *
 * Skriptet hör till ett Google Kalkylark. Det
 *   - kontrollerar gäst- och arrangörskoden,
 *   - sparar varje anmälan som en rad i fliken "Anmälningar",
 *   - skickar ett bekräftelsemejl till den som anmält sig.
 *
 * Installation: se README.md i GitHub-repot.
 */

// ====== ÄNDRA DESSA TVÅ INNAN DU DRIFTSÄTTER (skriv dem bara här i Google, inte på GitHub) ======
const GUEST_CODE = "BYT-MIG"; // koden gästerna får i inbjudan
const ADMIN_CODE = "BYT-MIG-ADMIN"; // koden till arrangörsvyn
// =================================================================================================

// Var sidans inställningar ligger (samma fil som sidan använder).
const CONFIG_URL = "https://filipjoha46-ui.github.io/Midsommar/config.json";

const SHEET_NAME = "Anmälningar";
const HEADERS = ["Ref", "Anmäld", "Namn", "Antal", "Kopplad till", "Paket", "Aktiviteter", "Pris per person (kr)", "Summa (kr)", "Betalt", "E-post", "Telefon", "Kommentar"];
const COL = Object.fromEntries(HEADERS.map((h, i) => [h, i + 1]));
const TOKEN_DAYS = 120;

// ---------- webbappens ingångar ----------
function doGet() {
  return json({ ok: true, message: "Midsommar-anmälan är igång." });
}

function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return json({ error: "Ogiltig förfrågan.", status: 400 });
  }
  const say = (m) => (body.lang === "en" ? ERRORS_EN[m] || m.replace(/^Svara ja eller nej på (.*)\.$/, "Please answer yes or no for $1.") : m);
  try {
    return json(handle(body));
  } catch (err) {
    if (err && err.userMessage) return json({ error: say(err.userMessage), status: err.status || 400 });
    console.error(err && err.stack ? err.stack : err);
    return json({ error: say("Något gick fel. Försök igen om en stund."), status: 500 });
  }
}

const ERRORS_EN = {
  "Anmälan är inte öppnad än (koderna är inte inställda).": "Registration is not open yet.",
  "Ange koden först.": "Please enter the code first.",
  "Endast för arrangörer.": "Organisers only.",
  "Okänd åtgärd.": "Unknown action.",
  "För många försök. Vänta tio minuter och försök igen.": "Too many attempts. Wait ten minutes and try again.",
  "Fel kod.": "Wrong code.",
  "Välj vem du är kopplad till.": "Please choose who you are connected to.",
  "Skriv ett namn för varje person.": "Please enter a name for each person.",
  "Skriv en giltig e-postadress.": "Please enter a valid email address.",
  "Anmälan finns inte.": "Registration not found.",
  "Något gick fel. Försök igen om en stund.": "Something went wrong. Please try again shortly.",
};

function handle(body) {
  if (GUEST_CODE === "BYT-MIG" || ADMIN_CODE === "BYT-MIG-ADMIN") fail("Anmälan är inte öppnad än (koderna är inte inställda).", 503);

  if (body.action === "login") return login(body.code);

  const role = verifyToken(body.token);
  if (!role) fail("Ange koden först.", 401);

  if (body.action === "me") return { role };
  if (body.action === "register") return register(body, getConfig());

  if (role !== "admin") fail("Endast för arrangörer.", 403);
  if (body.action === "list") return list(getConfig());
  if (body.action === "setPaid") return setPaid(body.ref, body.paid === true);
  if (body.action === "delete") return remove(body.ref);
  fail("Okänd åtgärd.");
}

// ---------- koder och inloggning ----------
function normalize(code) {
  return String(code || "").trim().toLowerCase();
}

function login(code) {
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get("loginFails") || 0);
  if (fails >= 30) fail("För många försök. Vänta tio minuter och försök igen.", 429);

  const given = normalize(code);
  let role = null;
  if (given && given === normalize(ADMIN_CODE)) role = "admin";
  else if (given && given === normalize(GUEST_CODE)) role = "guest";

  if (!role) {
    cache.put("loginFails", String(fails + 1), 600);
    fail("Fel kod.", 401);
  }
  return { role, token: makeToken(role) };
}

function secret() {
  const props = PropertiesService.getScriptProperties();
  let s = props.getProperty("SECRET");
  if (!s) {
    s = Utilities.getUuid() + Utilities.getUuid();
    props.setProperty("SECRET", s);
  }
  return s;
}

// The code is part of the signature, so changing a code logs everyone out.
function sign(payload, role) {
  const code = role === "admin" ? ADMIN_CODE : GUEST_CODE;
  const bytes = Utilities.computeHmacSha256Signature(payload + "|" + normalize(code), secret());
  return Utilities.base64EncodeWebSafe(bytes).replace(/=+$/, "");
}

function makeToken(role) {
  const payload = role + "." + (Date.now() + TOKEN_DAYS * 864e5);
  return payload + "." + sign(payload, role);
}

function verifyToken(token) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) return null;
  const [role, expires, sig] = parts;
  if (role !== "guest" && role !== "admin") return null;
  if (Number(expires) < Date.now()) return null;
  return sign(role + "." + expires, role) === sig ? role : null;
}

// ---------- inställningar ----------
function getConfig() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get("config");
  if (hit) return JSON.parse(hit);
  const res = UrlFetchApp.fetch(CONFIG_URL + "?t=" + Date.now(), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error("Kunde inte läsa " + CONFIG_URL + " (" + res.getResponseCode() + ")");
  const text = res.getContentText();
  JSON.parse(text); // fail early on a broken file
  cache.put("config", text, 300);
  return JSON.parse(text);
}

function isEligible(cfg, connection) {
  return cfg.package.eligibleConnections.indexOf(connection) >= 0;
}

// Text in config.json is either a plain string or { sv, en }
function tr(value, lang) {
  if (value == null) return "";
  if (typeof value === "string" || Array.isArray(value)) return value;
  return value[lang || "sv"] || value.sv || "";
}

// Labels are Swedish in the sheet and the organiser view; emails use the guest's language
function activityLabels(cfg, lang) {
  const labels = {};
  cfg.package.includes.forEach((i) => (labels[i.id] = tr(i.label, lang)));
  cfg.items.forEach((i) => (labels[i.id] = tr(i.label, lang)));
  return labels;
}

function programFor(cfg, connection) {
  return (cfg.programs || []).find((p) => p.connections === "*" || p.connections.indexOf(connection) >= 0);
}

// ---------- pris ----------
function price(body, cfg) {
  const connection = String(body.connection || "");
  if (cfg.connections.indexOf(connection) < 0) fail("Välj vem du är kopplad till.");
  // Guests connected to these people can only take the package
  if (isEligible(cfg, connection)) {
    return { package: true, activities: cfg.package.includes.map((i) => i.id), perPerson: cfg.package.price };
  }
  const activities = [];
  let perPerson = 0;
  cfg.items.forEach((item) => {
    const answer = body.items ? body.items[item.id] : undefined;
    if (answer !== true && answer !== false) fail('Svara ja eller nej på "' + tr(item.label) + '".');
    if (answer) {
      activities.push(item.id);
      perPerson += item.price;
    }
  });
  return { package: false, activities, perPerson };
}

// ---------- kalkylarket ----------
function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
  }
  return sheet;
}

function readRegs(cfg) {
  const sheet = getSheet();
  const n = sheet.getLastRow() - 1;
  if (n < 1) return [];
  const labelToId = {};
  const labels = activityLabels(cfg);
  Object.keys(labels).forEach((id) => (labelToId[labels[id].toLowerCase()] = id));
  return sheet.getRange(2, 1, n, HEADERS.length).getValues()
    .filter((r) => r[0] !== "")
    .map((r) => {
      const people = String(r[COL["Namn"] - 1]).split("\n").map((s) => s.trim()).filter(Boolean);
      const created = r[COL["Anmäld"] - 1];
      return {
        id: String(r[COL["Ref"] - 1]),
        ref: String(r[COL["Ref"] - 1]),
        createdAt: created instanceof Date ? created.toISOString() : String(created),
        people,
        name: people.join(", "),
        count: Number(r[COL["Antal"] - 1]) || people.length || 1,
        connection: String(r[COL["Kopplad till"] - 1]),
        package: isYes(r[COL["Paket"] - 1]),
        activities: String(r[COL["Aktiviteter"] - 1]).split(",").map((s) => labelToId[s.trim().toLowerCase()]).filter(Boolean),
        perPerson: Number(r[COL["Pris per person (kr)"] - 1]) || 0,
        total: Number(r[COL["Summa (kr)"] - 1]) || 0,
        paid: isYes(r[COL["Betalt"] - 1]),
        email: String(r[COL["E-post"] - 1]),
        contact: [r[COL["E-post"] - 1], r[COL["Telefon"] - 1]].filter(String).join(" · "),
        comment: String(r[COL["Kommentar"] - 1]),
      };
    });
}

function isYes(v) {
  return v === true || ["ja", "yes", "x", "true", "1"].indexOf(String(v).trim().toLowerCase()) >= 0;
}

// Text starting with = + - @ would be read as a formula by the sheet
function safe(v) {
  const s = String(v == null ? "" : v);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function clean(s, max) {
  return String(s || "").trim().replace(/\s+/g, " ").slice(0, max);
}

function nextRef(sheet) {
  const n = sheet.getLastRow() - 1;
  let max = 1000;
  if (n > 0) {
    sheet.getRange(2, 1, n, 1).getValues().forEach((r) => {
      const num = Number(String(r[0]).replace(/\D/g, ""));
      if (num > max) max = num;
    });
  }
  return "M" + (max + 1);
}

function findRow(sheet, ref) {
  const n = sheet.getLastRow() - 1;
  if (n < 1) return -1;
  const refs = sheet.getRange(2, 1, n, 1).getValues();
  for (let i = 0; i < refs.length; i++) if (String(refs[i][0]) === String(ref)) return i + 2;
  return -1;
}

// ---------- åtgärder ----------
function register(body, cfg) {
  const max = cfg.maxPeople || 15;
  const people = (Array.isArray(body.people) ? body.people : []).map((n) => clean(n, 100));
  if (people.length < 1 || people.length > max) fail("Du kan anmäla 1–" + max + " personer åt gången.");
  if (people.some((n) => !n)) fail("Skriv ett namn för varje person.");
  const email = clean(body.email, 200).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("Skriv en giltig e-postadress.");
  const priced = price(body, cfg);
  const labels = activityLabels(cfg);

  const reg = {
    people,
    name: people.join(", "),
    count: people.length,
    connection: String(body.connection),
    email,
    phone: clean(body.phone, 40),
    comment: clean(body.comment, 500),
    lang: body.lang === "en" ? "en" : "sv",
    package: priced.package,
    activities: priced.activities,
    perPerson: priced.perPerson,
    total: priced.perPerson * people.length,
    paid: false,
    createdAt: new Date(),
  };

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = getSheet();
    reg.ref = nextRef(sheet);
    reg.id = reg.ref;
    sheet.appendRow([
      reg.ref,
      reg.createdAt,
      safe(people.join("\n")),
      reg.count,
      safe(reg.connection),
      reg.package ? "Ja" : "Nej",
      reg.activities.map((a) => labels[a]).join(", "),
      reg.perPerson,
      reg.total,
      "Nej",
      safe(email),
      reg.phone ? "'" + reg.phone : "", // as text, so a leading 0 is kept
      safe(reg.comment),
    ]);
  } finally {
    lock.releaseLock();
  }

  let emailSent = true;
  try {
    sendConfirmation(reg, cfg);
  } catch (err) {
    console.error("Mejlet kunde inte skickas: " + err);
    emailSent = false;
  }
  return Object.assign({}, reg, { createdAt: reg.createdAt.toISOString(), emailSent });
}

function list(cfg) {
  const registrations = readRegs(cfg);
  return { registrations, summary: summary(registrations, cfg) };
}

function summary(regs, cfg) {
  const labels = activityLabels(cfg);
  const perActivity = {};
  Object.keys(labels).forEach((id) => (perActivity[id] = 0));
  const perConnection = {};
  cfg.connections.forEach((c) => (perConnection[c] = 0));
  let people = 0, total = 0, paid = 0, packages = 0;
  regs.forEach((r) => {
    const n = r.count || 1;
    people += n;
    r.activities.forEach((a) => (perActivity[a] = (perActivity[a] || 0) + n));
    perConnection[r.connection] = (perConnection[r.connection] || 0) + n;
    total += r.total;
    if (r.paid) paid += r.total;
    if (r.package) packages += n;
  });
  return { people, groups: regs.length, packages, perActivity, activityLabels: labels, perConnection, total, paid, unpaid: total - paid };
}

function setPaid(ref, paid) {
  const sheet = getSheet();
  const row = findRow(sheet, ref);
  if (row < 0) fail("Anmälan finns inte.", 404);
  sheet.getRange(row, COL["Betalt"]).setValue(paid ? "Ja" : "Nej");
  return { ok: true };
}

function remove(ref) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = getSheet();
    const row = findRow(sheet, ref);
    if (row < 0) fail("Anmälan finns inte.", 404);
    sheet.deleteRow(row);
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}

// ---------- bekräftelsemejl ----------
const MAIL = {
  sv: {
    subject: "Bekräftelse: {event} – {ref}",
    hello: "Hej!",
    thanksOne: "Tack för din anmälan. Här är en bekräftelse på vad du har anmält.",
    thanksMany: "Tack för er anmälan. Här är en bekräftelse på vad ni har anmält.",
    name: "Namn", people: "Anmälda ({n})", connection: "Kopplad till", what: "Anmäld till", toPay: "Att betala", ref: "Referens",
    noPaid: "Inga betalda aktiviteter",
    when: "När", where: "Plats", map: "Visa på karta",
    swishTitle: "Betala med Swish nu", payBy: "(senast {date})", number: "Nummer", amount: "Belopp", message: "Meddelande",
    programOne: "Ditt program", programMany: "Ert program",
    questions: "Har du frågor eller vill ändra något? Svara på det här mejlet eller skriv till {email}.",
    welcome: "Varmt välkommen!",
  },
  en: {
    subject: "Confirmation: {event} – {ref}",
    hello: "Hi!",
    thanksOne: "Thank you for registering. Here is a confirmation of what you signed up for.",
    thanksMany: "Thank you for registering. Here is a confirmation of what you signed up for.",
    name: "Name", people: "Registered ({n})", connection: "Connected to", what: "Registered for", toPay: "To pay", ref: "Reference",
    noPaid: "No paid activities",
    when: "When", where: "Where", map: "Show on map",
    swishTitle: "Pay with Swish now", payBy: "(by {date} at the latest)", number: "Number", amount: "Amount", message: "Message",
    programOne: "Your programme", programMany: "Your programme",
    questions: "Questions or changes? Reply to this email or write to {email}.",
    welcome: "We look forward to seeing you!",
  },
};

function fill(s, vars) {
  return s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : ""));
}

function swishMessage(reg) {
  const first = reg.people[0].split(" ")[0];
  return (reg.ref + " " + first + (reg.count > 1 ? " +" + (reg.count - 1) : ""))
    .replace(/[^0-9A-Za-zÅÄÖåäöÉéÜü :;.,?!()+\-]/g, "")
    .slice(0, 50);
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function sendConfirmation(reg, cfg) {
  const lang = reg.lang === "en" ? "en" : "sv";
  const m = MAIL[lang];
  const labels = activityLabels(cfg, lang);
  const several = reg.count > 1;
  const list = reg.activities.map((a) => labels[a]).join(", ");
  const what = reg.package ? tr(cfg.package.label, lang) + " (" + list + ")" : list || m.noPaid;
  const toPay = (several ? reg.count + " × " + reg.perPerson + " kr = " : "") + reg.total + " kr";
  const swish = cfg.swish || {};
  const details = cfg.details || {};
  const payBy = details.payBy ? " " + fill(m.payBy, { date: tr(details.payBy, lang) }) : "";
  const message = swishMessage(reg);
  const program = programFor(cfg, reg.connection);
  const event = tr(cfg.eventName, lang);
  const contact = cfg.contactEmail || "";
  const connection = tr((cfg.connectionLabels || {})[reg.connection], lang) || reg.connection;
  const green = "#1e7a32";

  const row = (k, v) =>
    '<tr><td style="padding:6px 16px 6px 0;color:#5d6b5d;vertical-align:top;white-space:nowrap">' + esc(k) + '</td><td style="padding:6px 0;font-weight:bold">' + v + "</td></tr>";

  let html =
    '<div style="font-family:Arial,Helvetica,sans-serif;color:#1f2a1f;max-width:560px;margin:0 auto;line-height:1.5">' +
    '<h1 style="font-family:Georgia,\'Times New Roman\',serif;color:' + green + ';font-size:28px;margin:0 0 4px">' + esc(event) + "</h1>" +
    '<p style="margin:0 0 20px;color:#5d6b5d">' + esc(cfg.venue) + "</p>" +
    "<p>" + m.hello + "</p>" +
    "<p>" + (several ? m.thanksMany : m.thanksOne) + "</p>" +
    '<table style="border-collapse:collapse;margin:12px 0 20px">' +
    row(several ? fill(m.people, { n: reg.count }) : m.name, reg.people.map(esc).join("<br>")) +
    row(m.connection, esc(connection)) +
    row(m.what, esc(what)) +
    row(m.toPay, esc(toPay)) +
    row(m.ref, esc(reg.ref)) +
    (details.when ? row(m.when, esc(tr(details.when, lang))) : "") +
    (details.place
      ? row(m.where, esc(tr(details.place, lang)) + (details.mapUrl ? ' – <a href="' + esc(details.mapUrl) + '" style="color:' + green + '">' + m.map + "</a>" : ""))
      : "") +
    "</table>";

  if (reg.total > 0 && swish.number) {
    html +=
      '<div style="background:#f1f7ef;border:1px solid #d3e6cd;border-radius:10px;padding:14px 16px;margin:0 0 20px">' +
      '<p style="margin:0 0 8px;font-weight:bold">' + esc(m.swishTitle + payBy) + "</p>" +
      '<table style="border-collapse:collapse">' +
      row(m.number, esc(swish.display || swish.number)) +
      row(m.amount, esc(reg.total + " kr")) +
      row(m.message, esc(message)) +
      "</table></div>";
  }

  if (program) {
    html += '<h2 style="font-family:Georgia,\'Times New Roman\',serif;color:' + green + ';font-size:22px;margin:0 0 4px">' + (several ? m.programMany : m.programOne) + "</h2>";
    if (cfg.programIntro) html += '<p style="margin:0 0 8px;color:#5d6b5d">' + esc(tr(cfg.programIntro, lang)) + "</p>";
    program.days.forEach((d) => {
      html += '<p style="margin:14px 0 4px;font-weight:bold">' + esc(tr(d.day, lang)) + '</p><table style="border-collapse:collapse">';
      d.events.forEach((e) => {
        html +=
          '<tr><td style="padding:4px 14px 4px 0;color:' + green + ';font-weight:bold;vertical-align:top;white-space:nowrap">' + esc(tr(e.time, lang)) + "</td>" +
          '<td style="padding:4px 0">' + esc(tr(e.what, lang)) + '<br><span style="color:#5d6b5d;font-size:13px">' + esc(tr(e.where, lang)) + "</span></td></tr>";
      });
      html += "</table>";
    });
  }

  html +=
    '<p style="margin-top:24px">' + esc(fill(m.questions, { email: contact })).replace(esc(contact), contact ? '<a href="mailto:' + esc(contact) + '" style="color:' + green + '">' + esc(contact) + "</a>" : "") + "</p>" +
    "<p>" + m.welcome + "</p></div>";

  const text = [
    (several ? m.thanksMany : m.thanksOne),
    "",
    (several ? fill(m.people, { n: reg.count }) : m.name) + ": " + reg.people.join(", "),
    m.connection + ": " + connection,
    m.what + ": " + what,
    m.toPay + ": " + toPay,
    m.ref + ": " + reg.ref,
    details.when ? m.when + ": " + tr(details.when, lang) : "",
    details.place ? m.where + ": " + tr(details.place, lang) + (details.mapUrl ? " (" + details.mapUrl + ")" : "") : "",
    reg.total > 0 && swish.number ? "\n" + m.swishTitle + payBy + ": " + (swish.display || swish.number) + ", " + reg.total + " kr, " + m.message.toLowerCase() + ": " + message : "",
    "",
    fill(m.questions, { email: contact }),
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");

  const mail = {
    to: reg.email,
    subject: fill(m.subject, { event, ref: reg.ref }),
    body: text,
    htmlBody: html,
    name: event,
  };
  if (contact) mail.replyTo = contact;
  MailApp.sendEmail(mail);
}

// ---------- hjälpfunktioner ----------
function fail(message, status) {
  const err = new Error(message);
  err.userMessage = message;
  err.status = status || 400;
  throw err;
}

function json(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

/** Kör den här en gång från redigeraren för att skapa fliken och godkänna behörigheter. */
function setup() {
  getSheet();
  secret();
  getConfig();
  console.log("Klart! Fliken '" + SHEET_NAME + "' finns och inställningarna gick att läsa.");
  console.log("Anmälningarna sparas i: " + SpreadsheetApp.getActiveSpreadsheet().getUrl());
  console.log("Mejl kvar att skicka i dag: " + MailApp.getRemainingDailyQuota());
}
