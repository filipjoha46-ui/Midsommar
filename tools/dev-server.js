"use strict";
// Local test server: serves the site and runs google-apps-script/Code.gs with
// stand-ins for Google's services (sheet in memory, emails saved as files).
//
//   GUEST_CODE=sommar ADMIN_CODE=admin node tools/dev-server.js
//
// Then open http://localhost:3000. Sent emails end up in tools/outbox/.

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");

const ROOT = path.join(__dirname, "..");
const PORT = Number(process.env.PORT) || 3000;
const OUTBOX = process.env.OUTBOX || path.join(__dirname, "outbox");
const GUEST = process.env.GUEST_CODE || "sommar";
const ADMIN = process.env.ADMIN_CODE || "admin";

// ---------- stand-ins for Google services ----------
function makeSheet() {
  const rows = [];
  const fromCell = (v) => (typeof v === "string" && v.startsWith("'") ? v.slice(1) : v);
  return {
    rows,
    getLastRow: () => rows.length,
    appendRow: (r) => rows.push(r.map(fromCell)),
    setFrozenRows() {},
    deleteRow: (n) => rows.splice(n - 1, 1),
    getRange: (row, col, numRows = 1, numCols = 1) => ({
      getValues: () => rows.slice(row - 1, row - 1 + numRows).map((r) => {
        const out = [];
        for (let c = 0; c < numCols; c++) out.push(r[col - 1 + c] ?? "");
        return out;
      }),
      setValue: (v) => (rows[row - 1][col - 1] = fromCell(v)),
      setFontWeight() {},
    }),
  };
}
const sheets = {};
const cache = new Map();
const props = new Map();
let mailCount = 0;

const google = {
  SpreadsheetApp: {
    getActiveSpreadsheet: () => ({
      getSheetByName: (n) => sheets[n] || null,
      insertSheet: (n) => (sheets[n] = makeSheet()),
    }),
  },
  CacheService: { getScriptCache: () => ({ get: (k) => cache.get(k) ?? null, put: (k, v) => cache.set(k, v) }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props.get(k) ?? null, setProperty: (k, v) => props.set(k, v) }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  Utilities: {
    getUuid: () => crypto.randomUUID(),
    computeHmacSha256Signature: (value, key) => [...crypto.createHmac("sha256", key).update(value).digest()],
    base64EncodeWebSafe: (bytes) => Buffer.from(bytes).toString("base64url"),
  },
  UrlFetchApp: {
    fetch: () => {
      const text = fs.readFileSync(path.join(ROOT, "config.json"), "utf8");
      return { getResponseCode: () => 200, getContentText: () => text };
    },
  },
  MailApp: {
    sendEmail: (m) => {
      fs.mkdirSync(OUTBOX, { recursive: true });
      const file = path.join(OUTBOX, `${String(++mailCount).padStart(3, "0")}.html`);
      fs.writeFileSync(file, `<!-- To: ${m.to} | From: ${m.name} | Subject: ${m.subject} -->\n${m.htmlBody}`);
      console.log(`  mejl till ${m.to}: "${m.subject}" -> ${path.relative(ROOT, file)}`);
    },
    getRemainingDailyQuota: () => 100,
  },
  ContentService: {
    MimeType: { JSON: "json" },
    createTextOutput: (text) => ({ text, setMimeType() { return this; } }),
  },
  console,
};

let source = fs.readFileSync(path.join(ROOT, "google-apps-script", "Code.gs"), "utf8");
source = source
  .replace(/const GUEST_CODE = "[^"]*"/, `const GUEST_CODE = ${JSON.stringify(GUEST)}`)
  .replace(/const ADMIN_CODE = "[^"]*"/, `const ADMIN_CODE = ${JSON.stringify(ADMIN)}`);
const context = vm.createContext({ ...google });
vm.runInContext(source + "\n;globalThis.__doPost = doPost;", context);

// ---------- http ----------
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg" };

http
  .createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    if (req.method === "POST" && url.pathname === "/exec") {
      let raw = "";
      req.on("data", (c) => (raw += c));
      req.on("end", () => {
        const out = context.__doPost({ postData: { contents: raw } });
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(out.text);
      });
      return;
    }
    let p = url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname);
    const file = path.normalize(path.join(ROOT, p));
    if (!file.startsWith(ROOT + path.sep)) return res.writeHead(404).end();
    fs.readFile(file, (err, data) => {
      if (err) return res.writeHead(404).end("Not found");
      if (p === "/config.json") {
        const cfg = JSON.parse(data);
        cfg.apiUrl = "/exec"; // point the site at this test server
        data = JSON.stringify(cfg);
      }
      res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
      res.end(data);
    });
  })
  .listen(PORT, () => console.log(`Testserver på http://localhost:${PORT} (gästkod "${GUEST}", arrangörskod "${ADMIN}")`));
