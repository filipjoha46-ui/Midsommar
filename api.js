"use strict";
// Shared by the guest page and the organiser page: settings and calls to the Google Apps Script.

const TOKEN_KEY = "midsommar-token";
const msg = (key, sv) => (typeof t === "function" ? t(key) : sv);
let config = null;

async function loadConfig() {
  const res = await fetch("config.json", { cache: "no-store" });
  if (!res.ok) throw new Error(msg("err.config", "Kunde inte läsa inställningarna."));
  config = await res.json();
  return config;
}

function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}
function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* private browsing: the visitor just has to enter the code again next time */
  }
}

// Sent as text/plain so the browser does not need a CORS preflight, which Apps Script cannot answer.
async function api(action, data = {}) {
  if (!config || !config.apiUrl) throw Object.assign(new Error(msg("err.notOpen", "Anmälan är inte öppnad än.")), { status: 503 });
  let res;
  try {
    res = await fetch(config.apiUrl, {
      method: "POST",
      body: JSON.stringify({ lang: typeof LANG === "string" ? LANG : "sv", ...data, action, token: getToken() }),
    });
  } catch {
    throw Object.assign(new Error(msg("err.network", "Ingen kontakt med servern. Kontrollera internetanslutningen och försök igen.")), { status: 0 });
  }
  const out = await res.json().catch(() => ({ error: msg("err.generic", "Något gick fel."), status: 500 }));
  if (out.error) {
    if (out.status === 401) setToken("");
    throw Object.assign(new Error(out.error), { status: out.status || 400 });
  }
  return out;
}

async function login(code) {
  const out = await api("login", { code });
  setToken(out.token);
  return out.role;
}

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
