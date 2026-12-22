"use strict";

const $ = (id) => document.getElementById(id);
let tab = "reg"; // "reg" (sign-up) or "info"
let lastReg = null; // the registration shown on the thank-you page, so it can be re-rendered in another language

let step = "login"; // which step of the sign-up is showing: login, register or done

function show(id) {
  step = id;
  const loggedIn = id !== "login";
  const onReg = loggedIn && tab === "reg";
  for (const s of ["login", "register", "done"]) $(s).classList.toggle("hidden", !(s === id && (!loggedIn || onReg)));
  $("tabs").classList.toggle("hidden", !loggedIn);
  $("about").classList.toggle("hidden", !(loggedIn && tab === "info" && config));
  $("booklet").classList.toggle("hidden", !(loggedIn && tab === "info" && config && config.booklet));
  $("gallery-wrap").classList.toggle("hidden", onReg);
  document.querySelectorAll("#tabs [data-tab]").forEach((b) => {
    const on = b.dataset.tab === tab;
    b.classList.toggle("active", on);
    b.setAttribute("aria-selected", on);
  });
}

$("tabs").addEventListener("click", (e) => {
  const b = e.target.closest("[data-tab]");
  if (!b || b.dataset.tab === tab) return;
  tab = b.dataset.tab;
  show(step);
});

// ---------- about / facts ----------
function renderAbout() {
  const d = config.details || {};
  const facts = [
    d.hosts && [t("facts.hosts"), escapeHtml(d.hosts)],
    d.when && [t("facts.when"), escapeHtml(tr(d.when))],
    d.place && [
      t("facts.where"),
      escapeHtml(tr(d.place)) + (d.mapUrl ? ` <a href="${escapeHtml(d.mapUrl)}" target="_blank" rel="noopener">${t("facts.map")}</a>` : ""),
    ],
    d.payBy && [t("facts.payBy"), escapeHtml(tr(d.payBy))],
    d.private && [t("facts.private"), escapeHtml(tr(d.private))],
  ].filter(Boolean);
  $("facts").innerHTML = facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
  $("description").innerHTML = tr(config.description || []).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
  renderBooklet();
}

// ---------- invitation booklet (Info tab) ----------
const sprig = `<svg class="sprig" viewBox="0 0 120 20" aria-hidden="true"><path d="M4 10h112" stroke="currentColor" stroke-width="1"/><g fill="currentColor"><ellipse cx="38" cy="6" rx="6" ry="2.4" transform="rotate(-25 38 6)"/><ellipse cx="38" cy="14" rx="6" ry="2.4" transform="rotate(25 38 14)"/><ellipse cx="82" cy="6" rx="6" ry="2.4" transform="rotate(25 82 6)"/><ellipse cx="82" cy="14" rx="6" ry="2.4" transform="rotate(-25 82 14)"/></g><circle cx="60" cy="10" r="4.5" fill="#f2c94c" stroke="currentColor" stroke-width="1"/></svg>`;

function renderBooklet() {
  const b = config.booklet;
  if (!b) return;
  const L = b.left, R = b.right;
  const left = `<div class="page page-left">
      <img class="page-logo" src="images/logo-badge.png" alt="" width="64" height="64">
      <p class="kicker">${escapeHtml(tr(L.kicker))}</p>
      <h3 class="page-title">${escapeHtml(tr(L.title))}</h3>
      <p class="page-date">${escapeHtml(tr(L.date))}</p>
      ${sprig}
      <ol class="book-events">${L.events
        .map(
          (e) => `<li><span class="bt">${escapeHtml(tr(e.time))}</span><span class="bw"><strong>${escapeHtml(tr(e.what))}</strong>${
            e.where ? `<em>${escapeHtml(tr(e.where))}</em>` : ""
          }</span></li>`
        )
        .join("")}</ol>
      ${L.footer ? `<p class="page-foot">${escapeHtml(tr(L.footer))}</p>` : ""}
    </div>`;
  const right = `<div class="page page-right">
      <p class="kicker">${escapeHtml(tr(R.kicker))}</p>
      <h3 class="page-title">${escapeHtml(tr(R.title))}</h3>
      ${sprig}
      ${R.sections
        .map(
          (s) => `<div class="menu-sec"><h4>${escapeHtml(tr(s.heading))}</h4><ul>${s.items
            .map((i) => `<li>${escapeHtml(tr(i))}</li>`)
            .join("")}</ul>${s.note ? `<p class="menu-note">${escapeHtml(tr(s.note))}</p>` : ""}</div>`
        )
        .join("")}
    </div>`;
  $("booklet").innerHTML = `<div class="book">${left}${right}</div>`;
}

// ---------- start / login ----------
async function start() {
  applyStatic();
  try {
    await loadConfig();
  } catch (e) {
    $("login-error").textContent = t("err.config");
    return show("login");
  }
  setContact();
  if (!config.apiUrl) $("login-error").textContent = t("err.notOpen");
  let role = null;
  if (getToken()) {
    try {
      role = (await api("me")).role;
    } catch {
      role = null;
    }
  }
  if (!role) {
    show("login");
    return $("code").focus();
  }
  showForm();
}

function setContact() {
  if (!config.contactEmail) return;
  $("contact-email").textContent = config.contactEmail;
  $("contact-email").href = "mailto:" + config.contactEmail;
}

function showForm() {
  buildForm();
  renderAbout();
  show("register");
}

$("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("login-error").textContent = "";
  const btn = $("login-form").querySelector("button");
  try {
    btn.disabled = true;
    const role = await login($("code").value);
    if (role === "admin") return (location.href = "admin.html");
    showForm();
  } catch (err) {
    $("login-error").textContent = err.message;
  } finally {
    btn.disabled = false;
  }
});

// ---------- form ----------
function yesNo(name) {
  return `<div class="choice">
    <label><input type="radio" name="${name}" value="yes"><span>${t("reg.yes")}</span></label>
    <label><input type="radio" name="${name}" value="no"><span>${t("reg.no")}</span></label>
  </div>`;
}
function radioValue(name) {
  const el = document.querySelector(`input[name="${name}"]:checked`);
  return el ? el.value === "yes" : null;
}
function connectionLabel(c) {
  return tr((config.connectionLabels || {})[c]) || c;
}

function buildForm() {
  // keep what has been filled in when the form is rebuilt (e.g. after switching language)
  const keep = {
    count: $("count").value,
    connection: $("connection").value,
    answers: Object.fromEntries(config.items.map((i) => [i.id, radioValue("item-" + i.id)])),
  };

  const count = $("count");
  count.length = 0;
  for (let n = 1; n <= (config.maxPeople || 15); n++) count.add(new Option(n === 1 ? t("reg.countOne") : t("reg.countMany", { n }), n));
  if (keep.count) count.value = keep.count;

  const sel = $("connection");
  sel.length = 1;
  sel.options[0].textContent = t("reg.choose");
  for (const c of config.connections) sel.add(new Option(connectionLabel(c), c));
  sel.value = keep.connection || "";

  $("package-label").textContent = tr(config.package.label);
  $("package-price").textContent = t("reg.packagePrice", { price: config.package.price });
  $("package-includes").innerHTML = config.package.includes.map((i) => `<li>${escapeHtml(tr(i.label))}</li>`).join("");

  $("items").innerHTML = config.items
    .map(
      (i) => `<div class="question item-q hidden">
        <div class="q">${escapeHtml(tr(i.question) || tr(i.label))} <span class="price">${i.price} kr</span></div>
        ${i.when ? `<div class="when">${escapeHtml(tr(i.when))}</div>` : ""}
        ${i.note ? `<div class="when">${escapeHtml(tr(i.note))}</div>` : ""}
        ${yesNo("item-" + i.id)}
      </div>`
    )
    .join("");
  for (const [id, v] of Object.entries(keep.answers)) {
    if (v === null) continue;
    const el = document.querySelector(`input[name="item-${id}"][value="${v ? "yes" : "no"}"]`);
    if (el) el.checked = true;
  }

  if (!buildForm.bound) {
    $("reg-form").addEventListener("change", update);
    $("count").addEventListener("change", renderNames);
    buildForm.bound = true;
  }
  renderNames();
}

// One name field per person; keeps what has already been typed
function renderNames() {
  const n = Number($("count").value) || 1;
  const box = $("names");
  const typed = [...box.querySelectorAll("input")].map((i) => i.value);
  box.innerHTML = Array.from({ length: n }, (_, i) => {
    const label = n === 1 ? t("reg.nameOne") : t("reg.nameMany", { i: i + 1 });
    return `<label class="field" for="person-${i}">${escapeHtml(label)}</label>
      <input id="person-${i}" type="text" autocomplete="${i === 0 ? "name" : "off"}" value="${escapeHtml(typed[i] || "")}">`;
  }).join("");
  update();
}

function peopleCount() {
  return Number($("count").value) || 1;
}

function isEligible() {
  return config.package.eligibleConnections.includes($("connection").value);
}

// Which questions are shown depends on earlier answers
function update() {
  const connection = $("connection").value;
  const eligible = connection && isEligible();

  $("package-q").classList.toggle("hidden", !eligible);
  $("package-who").textContent = t("reg.packageWho", { who: connectionLabel(connection) });
  // Package guests get the package only; everyone else chooses activities one by one.
  const showItems = connection && !eligible;
  document.querySelectorAll(".item-q").forEach((el) => el.classList.toggle("hidden", !showItems));
  $("extra").classList.toggle("hidden", !connection);

  const n = peopleCount();
  $("group-note").classList.toggle("hidden", n === 1 || !connection || eligible);
  $("group-note").textContent = t("reg.groupNote", { n });
  const per = perPersonPrice();
  $("calc").textContent = n > 1 ? `${n} × ${per} kr = ` : "";
  $("total").textContent = `${per * n} kr`;
}

function perPersonPrice() {
  if (isEligible()) return config.package.price;
  return config.items.reduce((sum, i) => sum + (radioValue("item-" + i.id) ? i.price : 0), 0);
}

$("reg-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const err = $("reg-error");
  err.textContent = "";

  const body = {
    people: [...$("names").querySelectorAll("input")].map((i) => i.value.trim()),
    connection: $("connection").value,
    email: $("email").value.trim(),
    phone: $("phone").value,
    comment: $("comment").value,
    package: isEligible(),
    items: {},
    lang: LANG,
  };
  if (body.people.some((n) => !n)) return (err.textContent = t(body.people.length > 1 ? "err.nameMany" : "err.nameOne"));
  if (!body.connection) return (err.textContent = t("err.connection"));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) return (err.textContent = t("err.email"));
  if (!body.package) {
    for (const i of config.items) {
      const v = radioValue("item-" + i.id);
      if (v === null) return (err.textContent = t("err.answer", { item: tr(i.label) }));
      body.items[i.id] = v;
    }
  }

  $("submit").disabled = true;
  $("submit").textContent = t("reg.sending");
  try {
    showReceipt(await api("register", body));
  } catch (ex) {
    if (ex.status === 401) return show("login");
    err.textContent = ex.message;
  } finally {
    $("submit").disabled = false;
    $("submit").textContent = t("reg.submit");
  }
});

// ---------- thank-you page ----------
function showReceipt(reg) {
  lastReg = reg;
  renderReceipt();
  show("done");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderReceipt() {
  const reg = lastReg;
  const labels = {};
  for (const i of config.package.includes) labels[i.id] = tr(i.label);
  for (const i of config.items) labels[i.id] = tr(i.label);
  const list = reg.activities.map((a) => labels[a]).join(", ");
  const what = reg.package ? `${tr(config.package.label)}: ${list}` : list || t("done.noPaid");

  const people = reg.people || [reg.name];
  const several = people.length > 1;
  $("done-title").textContent = t(several ? "done.titleMany" : "done.titleOne");
  $("receipt").innerHTML = `
    <dt>${several ? t("done.people", { n: people.length }) : t("done.name")}</dt><dd>${people.map(escapeHtml).join("<br>")}</dd>
    <dt>${t("done.connection")}</dt><dd>${escapeHtml(connectionLabel(reg.connection))}</dd>
    <dt>${t(several ? "done.whatMany" : "done.whatOne")}</dt><dd>${escapeHtml(what)}</dd>
    <dt>${t("done.toPay")}</dt><dd>${several ? `${people.length} × ${reg.perPerson} kr = ` : ""}${reg.total} kr</dd>
    <dt>${t("done.ref")}</dt><dd>${escapeHtml(reg.ref)}</dd>`;
  $("email-note").textContent = t(reg.emailSent ? "done.emailSent" : "done.emailFailed", { email: reg.email });
  $("email-note").classList.toggle("warn", !reg.emailSent);

  const message = swishMessage(reg);
  const swish = config.swish || {};
  const payBy = config.details && config.details.payBy;
  $("payment").classList.toggle("hidden", !swish.number || reg.total === 0);
  $("swish-later").textContent = payBy ? t("swish.payBy", { date: tr(payBy) }) : t("swish.later");
  $("swish-link").href = swishLink(swish.number, reg.total, message);
  $("swish-amount").textContent = `${reg.total} kr`;
  $("swish-number").textContent = swish.display || swish.number || "";
  $("swish-number-raw").textContent = swish.number || "";
  $("swish-sum").textContent = `${reg.total} kr`;
  $("swish-msg").textContent = message;
}

// Swish allows max 50 characters and a limited character set in the message
function swishMessage(reg) {
  const first = (reg.people || [reg.name])[0].split(" ")[0];
  return `${reg.ref} ${first}${(reg.count || 1) > 1 ? ` +${reg.count - 1}` : ""}`
    .replace(/[^0-9A-Za-zÅÄÖåäöÉéÜü :;.,?!()+\-]/g, "")
    .slice(0, 50);
}

// Opens the Swish app with number, amount and message filled in
function swishLink(number, amount, message) {
  const data = {
    version: 1,
    payee: { value: number, editable: false },
    amount: { value: amount, editable: false },
    message: { value: message, editable: true },
  };
  return "swish://payment?data=" + encodeURIComponent(JSON.stringify(data));
}

document.querySelectorAll("[data-copy]").forEach((btn) =>
  btn.addEventListener("click", async () => {
    const text = $(btn.dataset.copy).textContent;
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = t("copied");
    } catch {
      btn.textContent = t("copyFail");
    }
    setTimeout(() => (btn.textContent = t("copy")), 2000);
  })
);

$("another").addEventListener("click", () => {
  const keepConnection = $("connection").value;
  $("reg-form").reset();
  $("names").innerHTML = "";
  $("connection").value = keepConnection;
  renderNames();
  show("register");
  $("count").focus();
});

// ---------- language ----------
$("lang-toggle").addEventListener("click", () => setLang(LANG === "sv" ? "en" : "sv"));

document.addEventListener("langchange", () => {
  if (!config) return;
  const errors = [$("login-error"), $("reg-error")];
  errors.forEach((e) => (e.textContent = ""));
  if (!config.apiUrl) $("login-error").textContent = t("err.notOpen");
  if (step !== "login") {
    buildForm();
    renderAbout();
  }
  if (lastReg && step === "done") renderReceipt();
});

// ---------- gallery ----------
const photos = [...document.querySelectorAll("#gallery button")];
let current = 0;
function openPhoto(i) {
  current = (i + photos.length) % photos.length;
  const btn = photos[current];
  const img = btn.querySelector("img");
  $("lightbox-img").src = btn.dataset.full;
  $("lightbox-img").alt = img.alt;
  $("lightbox-caption").textContent = img.alt;
  if (!$("lightbox").open) $("lightbox").showModal();
}
photos.forEach((btn, i) => btn.addEventListener("click", () => openPhoto(i)));
$("lb-close").addEventListener("click", () => $("lightbox").close());
$("lb-prev").addEventListener("click", () => openPhoto(current - 1));
$("lb-next").addEventListener("click", () => openPhoto(current + 1));
$("lightbox").addEventListener("click", (e) => {
  if (e.target === $("lightbox")) $("lightbox").close();
});
$("lightbox").addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") openPhoto(current - 1);
  if (e.key === "ArrowRight") openPhoto(current + 1);
});

start();
