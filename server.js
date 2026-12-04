require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const session = require("express-session");
const SQLiteStore = require("better-sqlite3-session-store")(session);
const Database = require("better-sqlite3");
const ExcelJS = require("exceljs");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const SESSION_SECRET = process.env.SESSION_SECRET;

if (!ADMIN_PASSWORD || !SESSION_SECRET) {
  console.error("Missing ADMIN_PASSWORD or SESSION_SECRET. Copy .env.example to .env and set both values.");
  process.exit(1);
}

const dataDir = path.join(__dirname, "data");
fs.mkdirSync(dataDir, { recursive: true });
const db = new Database(path.join(dataDir, "barakah-leads.sqlite"));
db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    mobile TEXT NOT NULL,
    purpose TEXT NOT NULL,
    property_type TEXT NOT NULL,
    budget TEXT NOT NULL,
    location TEXT NOT NULL,
    requirements TEXT DEFAULT '',
    created_at TEXT NOT NULL
  );
`);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: false, limit: "20kb" }));
app.use(session({
  store: new SQLiteStore({ client: db, expired: { clear: true, intervalMs: 15 * 60 * 1000 } }),
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", maxAge: 8 *  60 * 60 * 1000 }
}));
app.use(express.static(path.join(__dirname, "public")));

const leadLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: "draft-7", legacyHeaders: false });
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: "draft-7", legacyHeaders: false });

function clean(value, max = 500) {
  return String(value ?? "").trim().replace(/[<>]/g, "").slice(0, max);
}
function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  return res.status(401).json({ error: "Please log in to access the admin area." });
}

app.post("/api/leads", leadLimiter, (req, res) => {
  const name = clean(req.body.name, 100);
  const mobile = clean(req.body.mobile, 10);
  const purpose = clean(req.body.purpose, 30);
  const propertyType = clean(req.body.propertyType, 50);
  const budget = clean(req.body.budget, 50);
  const location = clean(req.body.location, 120);
  const requirements = clean(req.body.requirements, 1500);

  if (!name || !/^[6-9]\d{9}$/.test(mobile) || !["Buy", "Sell", "Rent"].includes(purpose) ||
      !propertyType || !budget || !location) {
    return res.status(400).json({ error: "Please complete all required fields and enter a valid 10-digit Indian mobile number." });
  }

  const createdAt = new Date().toISOString();
  const result = db.prepare(`
    INSERT INTO leads (name, mobile, purpose, property_type, budget, location, requirements, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(name, mobile, purpose, propertyType, budget, location, requirements, createdAt);

  res.status(201).json({ ok: true, id: result.lastInsertRowid, message: "Your enquiry has been received. Barakah Estates will contact you soon." });
});

app.post("/api/admin/login", loginLimiter, (req, res) => {
  const password = String(req.body.password || "");
  if (password !== ADMIN_PASSWORD) return res.status(401).json({ error: "Incorrect password." });
  req.session.regenerate(err => {
    if (err) return res.status(500).json({ error: "Could not start admin session." });
    req.session.isAdmin = true;
    res.json({ ok: true });
  });
});

app.post("/api/admin/logout", (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get("/api/admin/me", (req, res) => res.json({ authenticated: !!(req.session && req.session.isAdmin) }));

app.get("/api/admin/leads", requireAdmin, (req, res) => {
  const rows = db.prepare("SELECT * FROM leads ORDER BY id DESC LIMIT 1000").all();
  res.json(rows);
});

app.get("/api/admin/export.xlsx", requireAdmin, async (req, res) => {
  const rows = db.prepare("SELECT id, name, mobile, purpose, property_type, budget, location, requirements, created_at FROM leads ORDER BY id DESC").all();
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "BARAKAH ESTATES";
  workbook.created = new Date();
  const sheet = workbook.addWorksheet("Customer Enquiries");
  sheet.columns = [
    { header: "Lead ID", key: "id", width: 10 },
    { header: "Name", key: "name", width: 24 },
    { header: "Mobile", key: "mobile", width: 16 },
    { header: "Requirement", key: "purpose", width: 16 },
    { header: "Property Type", key: "property_type", width: 22 },
    { header: "Budget", key: "budget", width: 20 },
    { header: "Preferred Location", key: "location", width: 24 },
    { header: "Other Requirements", key: "requirements", width: 45 },
    { header: "Submitted At (UTC)", key: "created_at", width: 26 }
  ];
  sheet.addRows(rows);
  sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF142B3B" } };
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.autoFilter = { from: "A1", to: "I1" };
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", 'attachment; filename="barakah-estates-enquiries.xlsx"');
  await workbook.xlsx.write(res);
  res.end();
});

app.get("/admin", (req, res) => res.sendFile(path.join(__dirname, "public", "admin.html")));

app.listen(PORT, () => console.log(`BARAKAH ESTATES website running at http://localhost:${PORT}`));
