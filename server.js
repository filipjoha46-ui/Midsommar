"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const config = require("./config");

const PORT = Number(process.env.PORT) || 3000;
const EVENT_CODE = process.env.EVENT_CODE || "midsommar";
const ADMIN_CODE = process.env.ADMIN_CODE || "admin-change-me";
const SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");
const PAYMENT_INFO = process.env.PAYMENT_INFO || "";
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "registrations.json");
const PUBLIC_DIR = path.join(__dirname, "public");

if (!process.env.EVENT_CODE || !process.env.ADMIN_CODE) {
  console.warn("WARNING: EVENT_CODE and/or ADMIN_CODE not set; using defaults. Set them before going live.");
}

// ---------- storage ----------
fs.mkdirSync(DATA_DIR, { recursive: true });
let registrations = [];
try {
  registrations = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
} catch (e) {
  if (e.code !== "ENOENT") throw e;
}
function save() {
  const tmp = DATA_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(registrations, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}

// ---------- auth (signed cookies) ----------
function sign(value) {
  const mac = crypto.createHmac("sha256", SECRET).update(value).digest("base64url");
  return `${value}.${mac}`;
}
function verify(signed) {
  if (!signed) return null;
  const i = signed.lastIndexOf(".");
  if (i < 0) return null;
  const value = signed.slice(0, i);
  const expected = Buffer.from(sign(value));
  const got = Buffer.from(signed);
  return expected.length === got.length && crypto.timingSafeEqual(expected, got) ? value : null;
}
function codeMatches(input, code) {
  const a = crypto.createHash("sha256").update(String(input || "").trim().toLowerCase()).digest();
  const b = crypto.createHash("sha256").update(code.trim().toLowerCase()).digest();
  return crypto.timingSafeEqual(a, b);
}
function cookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
function role(req) {
  const c = cookies(req);
  if (verify(c.mid_admin) === "admin") return "admin";
  if (verify(c.mid_guest) === "guest") return "guest";
  return null;
}
function setCookie(res, name, value, req) {
  const secure = req.headers["x-forwarded-proto"] === "https" || req.socket.encrypted ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 120}${secure}`
  );
}

// Simple brute-force protection for code attempts
const attempts = new Map();
function tooManyAttempts(req) {
  const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
  const now = Date.now();
  const list = (attempts.get(ip) || []).filter((t) => now - t < 15 * 60 * 1000);
  list.push(now);
  attempts.set(ip, list);
  return list.length > 20;
}

// ---------- pricing ----------
function isEligible(connection) {
  return config.package.eligibleConnections.includes(connection);
}
// Returns { choices: [ids], total } or throws a user-facing error string
function priceRegistration(body) {
  const connection = String(body.connection || "");
  if (!config.connections.includes(connection)) throw "Please choose who you are connected to.";
  const eligible = isEligible(connection);
  const takesPackage = eligible && body.package === true;
  if (takesPackage) {
    return {
      package: true,
      activities: config.package.includes.map((i) => i.id),
      total: config.package.price,
    };
  }
  const activities = [];
  let total = 0;
  for (const item of config.items) {
    const answer = body.items ? body.items[item.id] : undefined;
    if (answer !== true && answer !== false) throw `Please answer yes or no for "${item.label}".`;
    if (answer) {
      activities.push(item.id);
      total += item.price;
    }
  }
  return { package: false, activities, total };
}

function clean(s, max) {
  return String(s || "").trim().replace(/\s+/g, " ").slice(0, max);
}

// ---------- http helpers ----------
function send(res, status, data, headers = {}) {
  const body = typeof data === "string" ? data : JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": typeof data === "string" ? "text/plain; charset=utf-8" : "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...headers,
  });
  res.end(body);
}
function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 20000) {
        reject("Request too large");
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject("Invalid JSON");
      }
    });
  });
}
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon" };
function serveStatic(req, res, pathname) {
  if (pathname === "/") pathname = "/index.html";
  if (pathname === "/admin") pathname = "/admin.html";
  const file = path.normalize(path.join(PUBLIC_DIR, pathname));
  if (!file.startsWith(PUBLIC_DIR + path.sep)) return send(res, 404, "Not found");
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, "Not found");
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
}

function summary() {
  const activityLabels = {};
  for (const i of config.package.includes) activityLabels[i.id] = i.label;
  for (const i of config.items) activityLabels[i.id] = i.label;
  const perActivity = Object.fromEntries(Object.keys(activityLabels).map((id) => [id, 0]));
  const perConnection = Object.fromEntries(config.connections.map((c) => [c, 0]));
  let total = 0, paid = 0, packages = 0;
  for (const r of registrations) {
    for (const a of r.activities) perActivity[a] = (perActivity[a] || 0) + 1;
    perConnection[r.connection] = (perConnection[r.connection] || 0) + 1;
    total += r.total;
    if (r.paid) paid += r.total;
    if (r.package) packages++;
  }
  return { people: registrations.length, packages, perActivity, activityLabels, perConnection, total, paid, unpaid: total - paid };
}

function csv() {
  const labels = summary().activityLabels;
  const ids = Object.keys(labels);
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [["Name", "Connected to", "Package", ...ids.map((i) => labels[i]), "Total (kr)", "Paid", "Contact", "Comment", "Registered"]];
  for (const r of registrations) {
    rows.push([r.name, r.connection, r.package ? "Yes" : "No", ...ids.map((i) => (r.activities.includes(i) ? "Yes" : "")), r.total, r.paid ? "Yes" : "No", r.contact, r.comment, r.createdAt]);
  }
  return "﻿" + rows.map((row) => row.map(esc).join(";")).join("\r\n");
}

// ---------- routes ----------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const p = url.pathname;
  try {
    if (p === "/api/login" && req.method === "POST") {
      if (tooManyAttempts(req)) return send(res, 429, { error: "Too many attempts. Try again later." });
      const { code } = await readJson(req);
      if (codeMatches(code, ADMIN_CODE)) {
        setCookie(res, "mid_admin", sign("admin"), req);
        return send(res, 200, { role: "admin" });
      }
      if (codeMatches(code, EVENT_CODE)) {
        setCookie(res, "mid_guest", sign("guest"), req);
        return send(res, 200, { role: "guest" });
      }
      return send(res, 401, { error: "Wrong code." });
    }

    if (p.startsWith("/api/")) {
      const who = role(req);
      if (!who) return send(res, 401, { error: "Enter the event code first." });

      if (p === "/api/config" && req.method === "GET") {
        return send(res, 200, { ...config, paymentInfo: PAYMENT_INFO, role: who });
      }

      if (p === "/api/registrations" && req.method === "POST") {
        const body = await readJson(req);
        const name = clean(body.name, 100);
        if (!name) return send(res, 400, { error: "Please enter your name." });
        let priced;
        try {
          priced = priceRegistration(body);
        } catch (msg) {
          return send(res, 400, { error: msg });
        }
        const reg = {
          id: crypto.randomBytes(6).toString("hex"),
          ref: "M" + (Math.max(1000, ...registrations.map((r) => Number(r.ref.slice(1)) || 0)) + 1),
          name,
          connection: body.connection,
          contact: clean(body.contact, 120),
          comment: clean(body.comment, 500),
          ...priced,
          paid: false,
          createdAt: new Date().toISOString(),
        };
        registrations.push(reg);
        save();
        return send(res, 201, reg);
      }

      if (who !== "admin") return send(res, 403, { error: "Admin only." });

      if (p === "/api/admin/registrations" && req.method === "GET") {
        return send(res, 200, { registrations, summary: summary() });
      }
      if (p === "/api/admin/export.csv" && req.method === "GET") {
        res.writeHead(200, {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="midsummer-registrations.csv"',
        });
        return res.end(csv());
      }
      const m = p.match(/^\/api\/admin\/registrations\/([a-f0-9]+)$/);
      if (m) {
        const idx = registrations.findIndex((r) => r.id === m[1]);
        if (idx < 0) return send(res, 404, { error: "Not found" });
        if (req.method === "PATCH") {
          const body = await readJson(req);
          if (typeof body.paid === "boolean") registrations[idx].paid = body.paid;
          save();
          return send(res, 200, registrations[idx]);
        }
        if (req.method === "DELETE") {
          registrations.splice(idx, 1);
          save();
          return send(res, 200, { ok: true });
        }
      }
      return send(res, 404, { error: "Not found" });
    }

    if (req.method === "GET") return serveStatic(req, res, p);
    send(res, 405, "Method not allowed");
  } catch (err) {
    console.error(err);
    send(res, 400, { error: typeof err === "string" ? err : "Something went wrong." });
  }
});

server.listen(PORT, () => console.log(`Midsummer sign-up running on http://localhost:${PORT}`));
