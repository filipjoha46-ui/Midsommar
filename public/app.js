"use strict";

const $ = (id) => document.getElementById(id);
let config = null;

function show(id) {
  for (const s of ["login", "register", "done"]) $(s).classList.toggle("hidden", s !== id);
}

async function api(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json" },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Something went wrong."), { status: res.status });
  return data;
}

async function start() {
  try {
    config = await api("/api/config");
    buildForm();
    show("register");
  } catch (e) {
    show("login");
    $("code").focus();
  }
}

$("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("login-error").textContent = "";
  try {
    const { role } = await api("/api/login", { method: "POST", body: { code: $("code").value } });
    if (role === "admin") return (location.href = "/admin");
    await start();
  } catch (err) {
    $("login-error").textContent = err.message;
  }
});

// ---------- form ----------
function yesNo(name) {
  return `<div class="choice">
    <label><input type="radio" name="${name}" value="yes"><span>Yes</span></label>
    <label><input type="radio" name="${name}" value="no"><span>No</span></label>
  </div>`;
}
function radioValue(name) {
  const el = document.querySelector(`input[name="${name}"]:checked`);
  return el ? el.value === "yes" : null;
}

function buildForm() {
  const sel = $("connection");
  sel.length = 1;
  for (const c of config.connections) sel.add(new Option(c, c));

  $("package-price").textContent = `${config.package.price} kr`;
  $("package-includes").innerHTML = config.package.includes.map((i) => `<li>${escapeHtml(i.label)}</li>`).join("");

  $("items").innerHTML = config.items
    .map(
      (i) => `<div class="question item-q hidden">
        <div class="q">Do you want to attend the ${escapeHtml(i.label)}? <span class="price">${i.price} kr</span></div>
        ${yesNo("item-" + i.id)}
      </div>`
    )
    .join("");

  if (!buildForm.bound) {
    $("reg-form").addEventListener("change", update);
    buildForm.bound = true;
  }
  update();
}

function isEligible() {
  return config.package.eligibleConnections.includes($("connection").value);
}

// Which questions are shown depends on earlier answers
function update() {
  const connection = $("connection").value;
  const eligible = connection && isEligible();
  const pkg = eligible ? radioValue("package") : null;

  $("package-q").classList.toggle("hidden", !eligible);
  // Single activities: shown to everyone not eligible for the package,
  // and to package-eligible guests who said no to the package.
  const showItems = connection && (!eligible || pkg === false);
  document.querySelectorAll(".item-q").forEach((el) => el.classList.toggle("hidden", !showItems));
  $("extra").classList.toggle("hidden", !connection || (eligible && pkg === null));

  $("total").textContent = `${calcTotal()} kr`;
}

function calcTotal() {
  if (isEligible() && radioValue("package") === true) return config.package.price;
  return config.items.reduce((sum, i) => sum + (radioValue("item-" + i.id) ? i.price : 0), 0);
}

$("reg-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const err = $("reg-error");
  err.textContent = "";

  const body = {
    name: $("name").value.trim(),
    connection: $("connection").value,
    contact: $("contact").value,
    comment: $("comment").value,
    package: isEligible() ? radioValue("package") === true : false,
    items: {},
  };
  if (!body.name) return (err.textContent = "Please enter your name.");
  if (!body.connection) return (err.textContent = "Please choose who you are connected to.");
  if (isEligible() && radioValue("package") === null) return (err.textContent = "Please answer whether you want the package.");
  if (!body.package) {
    for (const i of config.items) {
      const v = radioValue("item-" + i.id);
      if (v === null) return (err.textContent = `Please answer yes or no for ${i.label}.`);
      body.items[i.id] = v;
    }
  }

  $("submit").disabled = true;
  try {
    const reg = await api("/api/registrations", { method: "POST", body });
    showReceipt(reg);
  } catch (ex) {
    if (ex.status === 401) return show("login");
    err.textContent = ex.message;
  } finally {
    $("submit").disabled = false;
  }
});

function showReceipt(reg) {
  const labels = {};
  for (const i of config.package.includes) labels[i.id] = i.label;
  for (const i of config.items) labels[i.id] = i.label;
  const what = reg.package
    ? `${config.package.label}: ${reg.activities.map((a) => labels[a]).join(", ")}`
    : reg.activities.map((a) => labels[a]).join(", ") || "No paid activities";

  $("receipt").innerHTML = `
    <dt>Name</dt><dd>${escapeHtml(reg.name)}</dd>
    <dt>Connected to</dt><dd>${escapeHtml(reg.connection)}</dd>
    <dt>Attending</dt><dd>${escapeHtml(what)}</dd>
    <dt>To pay</dt><dd>${reg.total} kr</dd>
    <dt>Payment reference</dt><dd>${escapeHtml(reg.ref)} ${escapeHtml(reg.name)}</dd>`;
  $("payment").classList.toggle("hidden", !config.paymentInfo || reg.total === 0);
  $("payment-info").textContent = config.paymentInfo;
  show("done");
}

$("another").addEventListener("click", () => {
  const keepConnection = $("connection").value;
  $("reg-form").reset();
  $("connection").value = keepConnection;
  update();
  show("register");
  $("name").focus();
});

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

start();
