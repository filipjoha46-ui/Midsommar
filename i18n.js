"use strict";
// Swedish / English texts for the guest page. Content from config.json is translated with tr().

const STRINGS = {
  sv: {
    "page.title": "Midsommar på Rostorp – anmälan",
    "lang.switch": "English",
    "lang.switchLabel": "Switch to English",
    "hero.welcome": "Varmt välkommen till",
    "hero.title": "Midsommar på Rostorp",
    "login.title": "Det här är ett privat firande",
    "login.hint": "Skriv in koden du fått i inbjudan.",
    "login.code": "Kod",
    "login.submit": "Fortsätt",
    "about.title": "Om firandet",
    "facts.hosts": "Värdar",
    "facts.when": "När",
    "facts.where": "Plats",
    "facts.map": "Visa på karta",
    "facts.payBy": "Sista anmälningsdag",
    "facts.private": "Inbjudan",
    "reg.title": "Din anmälan",
    "reg.count": "Hur många personer vill du anmäla?",
    "reg.countOne": "1 person",
    "reg.countMany": "{n} personer",
    "reg.nameOne": "För- och efternamn",
    "reg.nameMany": "Person {i} – för- och efternamn",
    "reg.connection": "Vem är du kopplad till?",
    "reg.choose": "Välj…",
    "reg.groupNote": "Svaren nedan gäller alla {n} personer. Ska ni välja olika? Gör då en anmälan per grupp med samma val.",
    "reg.packagePrice": "{price} kr per person",
    "reg.packageWho": "Ni som är kopplade till {who} anmäls till hela paketet. I paketet ingår:",
    "reg.yes": "Ja",
    "reg.no": "Nej",
    "reg.email": "E-post",
    "reg.emailHint": "(dit skickar vi bekräftelsen)",
    "reg.phone": "Telefon",
    "reg.optional": "(valfritt)",
    "reg.comment": "Allergier eller övrigt",
    "reg.toPay": "Att betala",
    "reg.submit": "Skicka anmälan",
    "reg.sending": "Skickar…",
    "err.nameOne": "Skriv ditt namn.",
    "err.nameMany": "Skriv ett namn för varje person.",
    "err.fullName": "Skriv både för- och efternamn för varje person.",
    "err.connection": "Välj vem du är kopplad till.",
    "err.email": "Skriv en giltig e-postadress så att vi kan skicka en bekräftelse.",
    "err.answer": "Svara ja eller nej på {item}.",
    "err.notOpen": "Anmälan är inte öppnad än.",
    "err.network": "Ingen kontakt med servern. Kontrollera internetanslutningen och försök igen.",
    "err.config": "Kunde inte läsa inställningarna.",
    "err.generic": "Något gick fel.",
    "done.titleOne": "Tack – du är anmäld! 🌼",
    "done.titleMany": "Tack – ni är anmälda! 🌼",
    "done.name": "Namn",
    "done.people": "Anmälda ({n} personer)",
    "done.connection": "Kopplad till",
    "done.whatOne": "Du är anmäld till",
    "done.whatMany": "Ni är anmälda till",
    "done.noPaid": "Inga betalda aktiviteter",
    "done.toPay": "Att betala",
    "done.ref": "Referens",
    "tabs.reg": "Anmälan",
    "tabs.info": "Info",
    "done.emailSent": "Vi har skickat en bekräftelse med ditt program till {email}. Hittar du den inte? Titta i skräpposten.",
    "done.emailFailed": "Anmälan är sparad, men bekräftelsemejlet till {email} gick inte att skicka. Spara referensen ovan.",
    "done.another": "Gör en till anmälan",
    "swish.title": "Betala med Swish",
    "swish.later": "Betala gärna direkt i samband med anmälan.",
    "swish.payBy": "Betala direkt i samband med anmälan, senast {date}.",
    "swish.button": "Öppna Swish och betala",
    "swish.manualHint": "Knappen öppnar Swish-appen med belopp och meddelande ifyllt. Fungerar det inte, eller sitter du vid en dator, swisha manuellt:",
    "swish.number": "Nummer",
    "swish.amount": "Belopp",
    "swish.message": "Meddelande",
    "copy": "Kopiera",
    "copied": "Kopierat!",
    "copyFail": "Markera och kopiera",
    "program.title": "Ditt program",
    "gallery.title": "Från tidigare år",
    "gallery.stangen": "Midsommarstången bärs fram",
    "gallery.dans": "Dans kring stången",
    "gallery.langbord": "Långbordet under träden",
    "gallery.picknick": "Picknick i skogsbrynet",
    "gallery.traktor": "Traktorfärd till dansen",
    "gallery.grill": "Grillkväll vid gården",
    "gallery.ladan": "VM-kväll som är svår att glömma",
    "gallery.logdans": "Logdans i ladan",
    "gallery.close": "Stäng",
    "gallery.prev": "Föregående bild",
    "gallery.next": "Nästa bild",
    "contact.text": "Frågor? Hör av dig till",
  },
  en: {
    "page.title": "Midsummer at Rostorp – sign up",
    "lang.switch": "Svenska",
    "lang.switchLabel": "Byt till svenska",
    "hero.welcome": "A warm welcome to",
    "hero.title": "Midsummer at Rostorp",
    "login.title": "This is a private celebration",
    "login.hint": "Enter the code from your invitation.",
    "login.code": "Code",
    "login.submit": "Continue",
    "about.title": "About the celebration",
    "facts.hosts": "Hosts",
    "facts.when": "When",
    "facts.where": "Where",
    "facts.map": "Show on map",
    "facts.payBy": "Last day to register",
    "facts.private": "Invitation",
    "reg.title": "Your registration",
    "reg.count": "How many people are you registering?",
    "reg.countOne": "1 person",
    "reg.countMany": "{n} people",
    "reg.nameOne": "Full name",
    "reg.nameMany": "Person {i} – full name",
    "reg.connection": "Who are you connected to?",
    "reg.choose": "Choose…",
    "reg.groupNote": "The answers below apply to all {n} people. Want different choices? Make one registration per group with the same choices.",
    "reg.packagePrice": "{price} SEK per person",
    "reg.packageWho": "Guests connected to {who} are registered for the whole package. It includes:",
    "reg.yes": "Yes",
    "reg.no": "No",
    "reg.email": "Email",
    "reg.emailHint": "(we send the confirmation here)",
    "reg.phone": "Phone",
    "reg.optional": "(optional)",
    "reg.comment": "Allergies or other notes",
    "reg.toPay": "To pay",
    "reg.submit": "Send registration",
    "reg.sending": "Sending…",
    "err.nameOne": "Please enter your name.",
    "err.nameMany": "Please enter a name for each person.",
    "err.fullName": "Please enter both first and last name for each person.",
    "err.connection": "Please choose who you are connected to.",
    "err.email": "Please enter a valid email address so we can send you a confirmation.",
    "err.answer": "Please answer yes or no for {item}.",
    "err.notOpen": "Registration is not open yet.",
    "err.network": "Could not reach the server. Check your internet connection and try again.",
    "err.config": "Could not load the settings.",
    "err.generic": "Something went wrong.",
    "done.titleOne": "Thank you – you're registered! 🌼",
    "done.titleMany": "Thank you – you're all registered! 🌼",
    "done.name": "Name",
    "done.people": "Registered ({n} people)",
    "done.connection": "Connected to",
    "done.whatOne": "You're registered for",
    "done.whatMany": "You're registered for",
    "done.noPaid": "No paid activities",
    "done.toPay": "To pay",
    "done.ref": "Reference",
    "tabs.reg": "Sign up",
    "tabs.info": "Info",
    "done.emailSent": "We've sent a confirmation with your programme to {email}. Can't find it? Check your spam folder.",
    "done.emailFailed": "Your registration is saved, but the confirmation email to {email} could not be sent. Please note the reference above.",
    "done.another": "Make another registration",
    "swish.title": "Pay with Swish",
    "swish.later": "Please pay right away when you register.",
    "swish.payBy": "Please pay right away when you register, by {date} at the latest.",
    "swish.button": "Open Swish and pay",
    "swish.manualHint": "The button opens the Swish app with the amount and message filled in. If it doesn't work, or you're on a computer, pay manually:",
    "swish.number": "Number",
    "swish.amount": "Amount",
    "swish.message": "Message",
    "copy": "Copy",
    "copied": "Copied!",
    "copyFail": "Select and copy",
    "program.title": "Your programme",
    "gallery.title": "From earlier years",
    "gallery.stangen": "Carrying the maypole",
    "gallery.dans": "Dancing around the maypole",
    "gallery.langbord": "The long table under the trees",
    "gallery.picknick": "Picnic at the edge of the woods",
    "gallery.traktor": "Tractor ride to the dancing",
    "gallery.grill": "Barbecue evening at the farm",
    "gallery.ladan": "A World Cup night that’s hard to forget",
    "gallery.logdans": "Barn dance in the barn",
    "gallery.close": "Close",
    "gallery.prev": "Previous photo",
    "gallery.next": "Next photo",
    "contact.text": "Questions? Get in touch at",
  },
};

const LANG_KEY = "midsommar-lang";
let LANG = (() => {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === "sv" || saved === "en") return saved;
  } catch {}
  return "sv";
})();

function t(key, vars = {}) {
  const s = (STRINGS[LANG] && STRINGS[LANG][key]) ?? STRINGS.sv[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : `{${k}}`));
}

// Text in config.json is either a plain string or { sv, en }
function tr(value) {
  if (value == null) return "";
  if (typeof value === "string" || Array.isArray(value)) return value;
  return value[LANG] ?? value.sv ?? "";
}

function setLang(lang) {
  LANG = lang;
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {}
  applyStatic();
  document.dispatchEvent(new Event("langchange"));
}

// Fixed texts in the HTML are marked with data-i18n="key" (or data-i18n-aria / data-i18n-title)
function applyStatic() {
  document.documentElement.lang = LANG;
  document.title = t("page.title");
  document.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => el.setAttribute("aria-label", t(el.dataset.i18nAria)));
  document.querySelectorAll("[data-i18n-alt]").forEach((el) => el.setAttribute("alt", t(el.dataset.i18nAlt)));
}
