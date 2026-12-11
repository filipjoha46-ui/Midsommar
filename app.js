"use strict";

const $ = (id) => document.getElementById(id);

function show(id) {
  for (const s of ["login", "register", "done"]) $(s).classList.toggle("hidden", s !== id);
  $("about").classList.toggle("hidden", id === "login" || !config);
  renderProgram(id === "login" ? "" : $("connection").value);
}

function renderDescription() {
  $("description").innerHTML = (config.description || []).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
  $("about").classList.toggle("hidden", !(config.description || []).length);
}

// The program depends on who the guest is connected to
function programFor(connection) {
  return (config.programs || []).find((p) => p.connections === "*" || p.connections.includes(connection));
}

function renderProgram(connection) {
  const program = connection && config ? programFor(connection) : null;
  $("program").classList.toggle("hidden", !program);
  if (!program) return;
  $("program-intro").textContent = config.programIntro || "";
  $("program-days").innerHTML = program.days
    .map(
      (d) => `<h3 class="day">${escapeHtml(d.day)}</h3>
      <ol class="schedule">${d.events
        .map(
          (e) => `<li><span class="time">${escapeHtml(e.time)}</span><span class="what">${escapeHtml(e.what)}<span class="where">${escapeHtml(e.where)}</span></span></li>`
        )
        .join("")}</ol>`
    )
    .join("");
}

async function start() {
  try {
    await loadConfig();
  } catch (e) {
    $("login-error").textContent = e.message;
    return show("login");
  }
  if (!config.apiUrl) $("login-error").textContent = "Anmälan är inte öppnad än.";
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

function showForm() {
  buildForm();
  renderDescription();
  show("register");
}

$("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("login-error").textContent = "";
  try {
    $("login-form").querySelector("button").disabled = true;
    const role = await login($("code").value);
    if (role === "admin") return (location.href = "admin.html");
    showForm();
  } catch (err) {
    $("login-error").textContent = err.message;
  } finally {
    $("login-form").querySelector("button").disabled = false;
  }
});

// ---------- form ----------
function yesNo(name) {
  return `<div class="choice">
    <label><input type="radio" name="${name}" value="yes"><span>Ja</span></label>
    <label><input type="radio" name="${name}" value="no"><span>Nej</span></label>
  </div>`;
}
function radioValue(name) {
  const el = document.querySelector(`input[name="${name}"]:checked`);
  return el ? el.value === "yes" : null;
}

function buildForm() {
  const count = $("count");
  count.length = 0;
  for (let n = 1; n <= (config.maxPeople || 15); n++) count.add(new Option(n === 1 ? "1 person" : `${n} personer`, n));
  renderNames();

  const sel = $("connection");
  sel.length = 1;
  for (const c of config.connections) sel.add(new Option(c, c));

  $("package-price").textContent = `${config.package.price} kr per person`;
  $("package-includes").innerHTML = config.package.includes.map((i) => `<li>${escapeHtml(i.label)}</li>`).join("");

  $("items").innerHTML = config.items
    .map(
      (i) => `<div class="question item-q hidden">
        <div class="q">${escapeHtml(i.question || i.label)} <span class="price">${i.price} kr</span></div>
        ${i.when ? `<div class="when">${escapeHtml(i.when)}</div>` : ""}
        ${yesNo("item-" + i.id)}
      </div>`
    )
    .join("");

  if (!buildForm.bound) {
    $("reg-form").addEventListener("change", update);
    $("count").addEventListener("change", renderNames);
    buildForm.bound = true;
  }
  update();
}

// One name field per person; keeps what has already been typed
function renderNames() {
  const n = Number($("count").value) || 1;
  const box = $("names");
  const typed = [...box.querySelectorAll("input")].map((i) => i.value);
  box.innerHTML = Array.from({ length: n }, (_, i) => {
    const label = n === 1 ? "För- och efternamn" : `Person ${i + 1} – för- och efternamn`;
    return `<label class="field" for="person-${i}">${label}</label>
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
  $("package-who").textContent = connection;
  renderProgram(connection);
  // Package guests get the package only; everyone else chooses activities one by one.
  const showItems = connection && !eligible;
  document.querySelectorAll(".item-q").forEach((el) => el.classList.toggle("hidden", !showItems));
  $("extra").classList.toggle("hidden", !connection);

  const n = peopleCount();
  $("group-note").classList.toggle("hidden", n === 1 || !connection || eligible);
  $("group-note").textContent = `Svaren nedan gäller alla ${n} personer. Ska ni välja olika? Gör då en anmälan per grupp med samma val.`;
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
  };
  if (body.people.some((n) => !n)) return (err.textContent = body.people.length > 1 ? "Skriv ett namn för varje person." : "Skriv ditt namn.");
  if (!body.connection) return (err.textContent = "Välj vem du är kopplad till.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) return (err.textContent = "Skriv en giltig e-postadress så att vi kan skicka en bekräftelse.");
  if (!body.package) {
    for (const i of config.items) {
      const v = radioValue("item-" + i.id);
      if (v === null) return (err.textContent = `Svara ja eller nej på ${i.label}.`);
      body.items[i.id] = v;
    }
  }

  $("submit").disabled = true;
  try {
    $("submit").textContent = "Skickar…";
    const reg = await api("register", body);
    showReceipt(reg);
  } catch (ex) {
    if (ex.status === 401) return show("login");
    err.textContent = ex.message;
  } finally {
    $("submit").disabled = false;
    $("submit").textContent = "Skicka anmälan";
  }
});

function showReceipt(reg) {
  const labels = {};
  for (const i of config.package.includes) labels[i.id] = i.label;
  for (const i of config.items) labels[i.id] = i.label;
  const what = reg.package
    ? `${config.package.label}: ${reg.activities.map((a) => labels[a]).join(", ")}`
    : reg.activities.map((a) => labels[a]).join(", ") || "Inga betalda aktiviteter";

  const people = reg.people || [reg.name];
  const several = people.length > 1;
  $("done-title").textContent = several ? "Tack – ni är anmälda! 🌼" : "Tack – du är anmäld! 🌼";
  $("receipt").innerHTML = `
    <dt>${several ? `Anmälda (${people.length} personer)` : "Namn"}</dt><dd>${people.map(escapeHtml).join("<br>")}</dd>
    <dt>Kopplad till</dt><dd>${escapeHtml(reg.connection)}</dd>
    <dt>${several ? "Ni är anmälda till" : "Du är anmäld till"}</dt><dd>${escapeHtml(what)}</dd>
    <dt>Att betala</dt><dd>${several ? `${people.length} × ${reg.perPerson} kr = ` : ""}${reg.total} kr</dd>
    <dt>Referens</dt><dd>${escapeHtml(reg.ref)}</dd>`;
  $("email-note").textContent = reg.emailSent
    ? `Vi har skickat en bekräftelse till ${reg.email}. Hittar du den inte? Titta i skräpposten.`
    : `Anmälan är sparad, men bekräftelsemejlet till ${reg.email} gick inte att skicka. Spara referensen ovan.`;
  $("email-note").classList.toggle("warn", !reg.emailSent);

  const message = swishMessage(reg);
  const swish = config.swish || {};
  $("payment").classList.toggle("hidden", !swish.number || reg.total === 0);
  $("swish-link").href = swishLink(swish.number, reg.total, message);
  $("swish-amount").textContent = `${reg.total} kr`;
  $("swish-number").textContent = swish.display || swish.number || "";
  $("swish-number-raw").textContent = swish.number || "";
  $("swish-sum").textContent = `${reg.total} kr`;
  $("swish-msg").textContent = message;
  $("payment-info").textContent = config.paymentInfo || "";
  show("done");
  window.scrollTo({ top: 0, behavior: "smooth" });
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
      btn.textContent = "Kopierat!";
    } catch {
      btn.textContent = "Markera och kopiera";
    }
    setTimeout(() => (btn.textContent = "Kopiera"), 2000);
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


start();
