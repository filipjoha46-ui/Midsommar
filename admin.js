"use strict";

const $ = (id) => document.getElementById(id);
let data = null;
let sortKey = "ref";
let sortDir = 1;

const esc = escapeHtml;

async function load() {
  try {
    if (!config) await loadConfig();
    if (!getToken()) throw Object.assign(new Error(""), { status: 401 });
    data = await api("list");
  } catch (e) {
    $("dash").classList.add("hidden");
    $("login").classList.remove("hidden");
    $("login-error").textContent = e.status === 403 ? "Du är inloggad som gäst. Ange arrangörskoden." : e.status === 401 ? "" : e.message;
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
    const role = await login($("code").value);
    if (role !== "admin") return ($("login-error").textContent = "Det där är gästkoden, inte arrangörskoden.");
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
    [s.people, "Anmälda personer"],
    [s.groups, "Anmälningar"],
    [s.packages, "Paket"],
    [`${s.total} kr`, "Totalt att få in"],
    [`${s.paid} kr`, "Betalt"],
    [`${s.unpaid} kr`, "Ej betalt"],
  ]
    .map(([n, l]) => `<div class="stat"><div class="n">${esc(n)}</div><div class="l">${esc(l)}</div></div>`)
    .join("");

  renderBudget();

  $("per-activity").innerHTML = bars(Object.entries(s.perActivity).map(([id, n]) => [s.activityLabels[id], n]));
  $("per-connection").innerHTML = bars(Object.entries(s.perConnection));

  fillSelect($("filter-connection"), Object.keys(s.perConnection).map((c) => [c, c]));
  fillSelect($("filter-activity"), Object.entries(s.activityLabels));
  renderRows();
}

// Money per activity: the package is its own line (it is one price for several activities)
function renderBudget() {
  const sv = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v.sv : v) || "";
  const pkg = config.package;
  const lines = [{ id: pkg.id, label: sv(pkg.label), price: pkg.price, isPackage: true }].concat(
    config.items.map((i) => ({ id: i.id, label: sv(i.label), price: i.price }))
  );
  lines.forEach((l) => Object.assign(l, { people: 0, paid: 0 }));
  for (const r of data.registrations) {
    const n = r.count || 1;
    for (const l of lines) {
      const takes = l.isPackage ? r.package : !r.package && r.activities.includes(l.id);
      if (!takes) continue;
      l.people += n;
      if (r.paid) l.paid += n;
    }
  }
  const kr = (x) => `${x.toLocaleString("sv-SE")} kr`;
  let sum = 0, paid = 0, people = 0;
  $("budget").innerHTML =
    lines
      .map((l) => {
        const total = l.people * l.price, got = l.paid * l.price;
        sum += total; paid += got; people += l.people;
        return `<tr><td>${esc(l.label)}</td><td class="num">${l.people}</td><td class="num">${kr(l.price)}</td><td class="num"><strong>${kr(total)}</strong></td><td class="num">${kr(got)}</td><td class="num">${kr(total - got)}</td></tr>`;
      })
      .join("") +
    `<tr class="sum"><td>Totalt</td><td class="num"></td><td class="num"></td><td class="num"><strong>${kr(sum)}</strong></td><td class="num">${kr(paid)}</td><td class="num">${kr(sum - paid)}</td></tr>`;
  const inc = pkg.includes.map((i) => sv(i.label).toLowerCase()).join(", ");
  $("budget-note").textContent = `${sv(pkg.label)} (${kr(pkg.price)}) täcker ${inc}. Logdans och grillkväll räknas här bara för dem som köpt dem separat.`;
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
    .filter((r) => !q || r.name.toLowerCase().includes(q) || r.ref.toLowerCase().includes(q))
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
      <td>${(r.people || [r.name]).map(esc).join("<br>")}${(r.count || 1) > 1 ? `<div class="hint">${r.count} personer · ${r.perPerson} kr/person</div>` : ""}</td>
      <td>${esc(r.connection)}</td>
      <td>${r.package ? '<span class="tag pkg">Paket</span>' : ""}${r.activities.map((a) => `<span class="tag">${esc(labels[a] || a)}</span>`).join("") || '<span class="hint">—</span>'}</td>
      <td class="num">${r.total} kr</td>
      <td><button class="small secondary" data-paid="${r.id}">${r.paid ? '<span class="paid-yes">✓ Betalt</span>' : '<span class="paid-no">Ej betalt</span>'}</button></td>
      <td>${esc(r.contact)}${r.contact && r.comment ? "<br>" : ""}<span class="hint">${esc(r.comment)}</span></td>
      <td><button class="small danger" data-delete="${r.id}" title="Ta bort">✕</button></td>
    </tr>`
      )
      .join("") || `<tr><td colspan="8" class="hint">${data.registrations.length ? "Inga anmälningar matchar filtret" : "Inga anmälningar än"}.</td></tr>`;
}

$("rows").addEventListener("click", async (e) => {
  const paidBtn = e.target.closest("[data-paid]");
  const delBtn = e.target.closest("[data-delete]");
  try {
    if (paidBtn) {
      const r = data.registrations.find((x) => x.id === paidBtn.dataset.paid);
      paidBtn.disabled = true;
      await api("setPaid", { ref: r.ref, paid: !r.paid });
      await load();
    } else if (delBtn) {
      const r = data.registrations.find((x) => x.id === delBtn.dataset.delete);
      if (!confirm(`Ta bort anmälan ${r.ref} (${r.name})?`)) return;
      await api("delete", { ref: r.ref });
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

// Excel-friendly CSV, one row per person
$("export").addEventListener("click", () => {
  if (!data) return;
  const labels = data.summary.activityLabels;
  const ids = Object.keys(labels);
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [["Ref", "Namn", "Kopplad till", "Paket", ...ids.map((i) => labels[i]), "Pris per person (kr)", "Gruppens summa (kr)", "Betalt", "Kontakt", "Kommentar", "Anmäld"]];
  for (const r of data.registrations) {
    for (const person of r.people || [r.name]) {
      rows.push([r.ref, person, r.connection, r.package ? "Ja" : "Nej", ...ids.map((i) => (r.activities.includes(i) ? "Ja" : "")), r.perPerson, r.total, r.paid ? "Ja" : "Nej", r.contact, r.comment, r.createdAt]);
    }
  }
  const csv = "\uFEFF" + rows.map((row) => row.map(cell).join(";")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = "midsommar-anmalningar.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

load();
