"use strict";

const $ = (id) => document.getElementById(id);
let data = null;
let sortKey = "ref";
let sortDir = 1;

async function api(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json" },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(out.error || "Something went wrong."), { status: res.status });
  return out;
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

async function load() {
  try {
    data = await api("/api/admin/registrations");
  } catch (e) {
    $("dash").classList.add("hidden");
    $("login").classList.remove("hidden");
    if (e.status === 403) $("login-error").textContent = "You are logged in as a guest. Enter the admin code.";
    return;
  }
  $("login").classList.add("hidden");
  $("dash").classList.remove("hidden");
  render();
}

$("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("login-error").textContent = "";
  try {
    const { role } = await api("/api/login", { method: "POST", body: { code: $("code").value } });
    if (role !== "admin") return ($("login-error").textContent = "That is the guest code, not the admin code.");
    load();
  } catch (err) {
    $("login-error").textContent = err.message;
  }
});

function bars(entries) {
  const max = Math.max(1, ...entries.map((e) => e[1]));
  return entries
    .map(([label, n]) => `<div class="bar-row"><span>${esc(label)}</span><div class="bar" style="width:${(n / max) * 100}%"></div><span class="num">${n}</span></div>`)
    .join("");
}

function render() {
  const s = data.summary;
  $("stats").innerHTML = [
    [s.people, "People signed up"],
    [s.packages, "Packages"],
    [`${s.total} kr`, "Total to collect"],
    [`${s.paid} kr`, "Paid"],
    [`${s.unpaid} kr`, "Not yet paid"],
  ]
    .map(([n, l]) => `<div class="stat"><div class="n">${esc(n)}</div><div class="l">${esc(l)}</div></div>`)
    .join("");

  $("per-activity").innerHTML = bars(Object.entries(s.perActivity).map(([id, n]) => [s.activityLabels[id], n]));
  $("per-connection").innerHTML = bars(Object.entries(s.perConnection));

  fillSelect($("filter-connection"), Object.keys(s.perConnection).map((c) => [c, c]));
  fillSelect($("filter-activity"), Object.entries(s.activityLabels));
  renderRows();
}

function fillSelect(sel, options) {
  if (sel.length > 1) return;
  for (const [value, label] of options) sel.add(new Option(label, value));
}

function renderRows() {
  const labels = data.summary.activityLabels;
  const q = $("search").value.trim().toLowerCase();
  const fc = $("filter-connection").value;
  const fa = $("filter-activity").value;
  const fp = $("filter-paid").value;

  const rows = data.registrations
    .filter((r) => !q || r.name.toLowerCase().includes(q))
    .filter((r) => !fc || r.connection === fc)
    .filter((r) => !fa || r.activities.includes(fa))
    .filter((r) => !fp || (fp === "yes") === r.paid)
    .sort((a, b) => {
      const x = a[sortKey], y = b[sortKey];
      return (typeof x === "string" ? x.localeCompare(y, "sv") : x - y) * sortDir;
    });

  $("rows").innerHTML =
    rows
      .map(
        (r) => `<tr>
      <td>${esc(r.ref)}</td>
      <td>${esc(r.name)}</td>
      <td>${esc(r.connection)}</td>
      <td>${r.package ? '<span class="tag pkg">Package</span>' : ""}${r.activities.map((a) => `<span class="tag">${esc(labels[a] || a)}</span>`).join("") || '<span class="hint">—</span>'}</td>
      <td class="num">${r.total} kr</td>
      <td><button class="small secondary" data-paid="${r.id}">${r.paid ? '<span class="paid-yes">✓ Paid</span>' : '<span class="paid-no">Unpaid</span>'}</button></td>
      <td>${esc(r.contact)}${r.contact && r.comment ? "<br>" : ""}<span class="hint">${esc(r.comment)}</span></td>
      <td><button class="small danger" data-delete="${r.id}" title="Delete">✕</button></td>
    </tr>`
      )
      .join("") || `<tr><td colspan="8" class="hint">No registrations${data.registrations.length ? " match the filter" : " yet"}.</td></tr>`;
}

$("rows").addEventListener("click", async (e) => {
  const paidBtn = e.target.closest("[data-paid]");
  const delBtn = e.target.closest("[data-delete]");
  try {
    if (paidBtn) {
      const r = data.registrations.find((x) => x.id === paidBtn.dataset.paid);
      await api(`/api/admin/registrations/${r.id}`, { method: "PATCH", body: { paid: !r.paid } });
      await load();
    } else if (delBtn) {
      const r = data.registrations.find((x) => x.id === delBtn.dataset.delete);
      if (!confirm(`Delete the registration for ${r.name}?`)) return;
      await api(`/api/admin/registrations/${r.id}`, { method: "DELETE" });
      await load();
    }
  } catch (err) {
    alert(err.message);
  }
});

for (const id of ["search", "filter-connection", "filter-activity", "filter-paid"]) {
  $(id).addEventListener("input", renderRows);
}
document.querySelectorAll("th[data-sort]").forEach((th) =>
  th.addEventListener("click", () => {
    sortDir = sortKey === th.dataset.sort ? -sortDir : 1;
    sortKey = th.dataset.sort;
    renderRows();
  })
);

load();
