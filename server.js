require("dotenv").config();
const express = require("express");
const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");
const nodemailer = require("nodemailer");

const app = express();
app.use(express.json());
app.use(express.static("public"));

const DATA_DIR = path.join(__dirname, "data");
const SAMPLE_DIR = path.join(__dirname, "data-sample");
const STRATEGY_PATH = path.join(__dirname, ".claude", "outbound-strategy.md");

// --- Seed data directory from samples if empty ---
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR);
  if (fs.existsSync(SAMPLE_DIR)) {
    for (const file of fs.readdirSync(SAMPLE_DIR)) {
      fs.copyFileSync(path.join(SAMPLE_DIR, file), path.join(DATA_DIR, file));
    }
    console.log("Seeded data/ from data-sample/");
  }
}

// --- JSON helpers ---

function readJSON(file) {
  const filePath = path.join(DATA_DIR, file);
  if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, "[]");
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function writeJSON(file, data) {
  fs.writeFileSync(path.join(DATA_DIR, file), JSON.stringify(data, null, 2));
}

// --- Template merge ---

function mergeTemplate(text, contact) {
  if (!text) return "";
  return text.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    if (contact[key] !== undefined) return contact[key];
    if (contact.customFields && contact.customFields[key] !== undefined)
      return contact.customFields[key];
    return match; // leave unresolved placeholders as-is
  });
}

// --- SMTP transporter (lazy, only if configured) ---

let transporter = null;
function getTransporter() {
  if (transporter) return transporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  return transporter;
}

// --- CRUD helper ---

function crudRoutes(routePath, file, prefix) {
  // GET all
  app.get(`/api/${routePath}`, (_req, res) => {
    res.json(readJSON(file));
  });

  // GET one
  app.get(`/api/${routePath}/:id`, (req, res) => {
    const items = readJSON(file);
    const item = items.find((i) => i.id === req.params.id);
    if (!item) return res.status(404).json({ error: "Not found" });
    res.json(item);
  });

  // POST create
  app.post(`/api/${routePath}`, (req, res) => {
    const items = readJSON(file);
    const now = new Date().toISOString();
    const item = {
      id: `${prefix}_${Date.now()}`,
      ...req.body,
      createdAt: now,
      updatedAt: now,
    };
    items.push(item);
    writeJSON(file, items);
    res.status(201).json(item);
  });

  // PUT update
  app.put(`/api/${routePath}/:id`, (req, res) => {
    const items = readJSON(file);
    const idx = items.findIndex((i) => i.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: "Not found" });
    items[idx] = {
      ...items[idx],
      ...req.body,
      id: items[idx].id,
      createdAt: items[idx].createdAt,
      updatedAt: new Date().toISOString(),
    };
    writeJSON(file, items);
    res.json(items[idx]);
  });

  // DELETE
  app.delete(`/api/${routePath}/:id`, (req, res) => {
    let items = readJSON(file);
    const len = items.length;
    items = items.filter((i) => i.id !== req.params.id);
    if (items.length === len)
      return res.status(404).json({ error: "Not found" });
    writeJSON(file, items);
    res.json({ ok: true });
  });
}

crudRoutes("templates", "templates.json", "t");
crudRoutes("contacts", "contacts.json", "c");

// --- History (read-only) ---

app.get("/api/history", (_req, res) => {
  res.json(readJSON("history.json"));
});

// --- Preview ---

app.post("/api/preview", (req, res) => {
  const { templateId, contactId } = req.body;
  const templates = readJSON("templates.json");
  const contacts = readJSON("contacts.json");
  const template = templates.find((t) => t.id === templateId);
  const contact = contacts.find((c) => c.id === contactId);
  if (!template) return res.status(404).json({ error: "Template not found" });
  if (!contact) return res.status(404).json({ error: "Contact not found" });
  res.json({
    subject: mergeTemplate(template.subject, contact),
    body: mergeTemplate(template.body, contact),
    to: contact.email,
    contactName: contact.name,
  });
});

// --- Generate (Claude Code CLI) ---

function readStrategy() {
  try {
    return fs.readFileSync(STRATEGY_PATH, "utf8");
  } catch {
    return "";
  }
}

app.post("/api/generate", async (req, res) => {
  const { templateId, contactId } = req.body;
  const templates = readJSON("templates.json");
  const contacts = readJSON("contacts.json");
  const template = templates.find((t) => t.id === templateId);
  const contact = contacts.find((c) => c.id === contactId);
  if (!template) return res.status(404).json({ error: "Template not found" });
  if (!contact) return res.status(404).json({ error: "Contact not found" });

  const mergedSubject = mergeTemplate(template.subject, contact);
  const mergedBody = mergeTemplate(template.body, contact);
  const strategy = readStrategy();

  const prompt = `You are writing a cold outreach email for a podcast guest invitation.

${strategy ? `STRATEGY & STYLE GUIDE:\n${strategy}\n` : ""}
TEMPLATE NAME: ${template.name}
CONTACT: ${contact.name} (${contact.email})${contact.company ? `, ${contact.company}` : ""}${contact.role ? `, ${contact.role}` : ""}
${contact.notes ? `NOTES: ${contact.notes}` : ""}
${contact.customFields && Object.keys(contact.customFields).length ? `CUSTOM FIELDS: ${JSON.stringify(contact.customFields)}` : ""}

MERGED TEMPLATE (subject + body) to use as your starting base:
Subject: ${mergedSubject}
Body:
${mergedBody}

Personalize this email for the contact. Follow the strategy guide rules exactly (raw, lowercase, no polish, anti-AI aesthetic). Keep placeholder brackets like [Specific Detail] or [Podcast Name] if you don't have the real info — the user will fill those in.

Return ONLY the result in this exact format with no other text:
SUBJECT: <the subject line>
BODY:
<the email body>`;

  try {
    const result = await new Promise((resolve, reject) => {
      execFile("claude", ["-p", prompt], { timeout: 120000, maxBuffer: 1024 * 1024 }, (err, stdout, stderr) => {
        if (err) return reject(new Error(stderr || err.message));
        resolve(stdout);
      });
    });

    // Parse SUBJECT: and BODY: from Claude's output
    const subjectMatch = result.match(/SUBJECT:\s*(.*)/);
    const bodyMatch = result.match(/BODY:\s*\n([\s\S]*)/);
    const generatedSubject = subjectMatch ? subjectMatch[1].trim() : mergedSubject;
    const generatedBody = bodyMatch ? bodyMatch[1].trim() : result.trim();

    // Save to history
    const history = readJSON("history.json");
    const record = {
      id: `h_${Date.now()}`,
      contactId: contact.id,
      templateId: template.id,
      contactEmail: contact.email,
      contactName: contact.name,
      subject: generatedSubject,
      body: generatedBody,
      status: "generated",
      createdAt: new Date().toISOString(),
      error: null,
    };
    history.push(record);
    writeJSON("history.json", history);

    res.json(record);
  } catch (err) {
    // Fallback: return the simple merge if claude CLI isn't available
    const history = readJSON("history.json");
    const record = {
      id: `h_${Date.now()}`,
      contactId: contact.id,
      templateId: template.id,
      contactEmail: contact.email,
      contactName: contact.name,
      subject: mergedSubject,
      body: mergedBody,
      status: "merged",
      createdAt: new Date().toISOString(),
      error: `Claude CLI unavailable — used template merge. (${err.message})`,
    };
    history.push(record);
    writeJSON("history.json", history);

    res.json(record);
  }
});

// --- Save manual draft ---

app.post("/api/drafts", (req, res) => {
  const { contactEmail, contactName, subject, body, contactId, templateId } = req.body;
  const history = readJSON("history.json");
  const record = {
    id: `h_${Date.now()}`,
    contactId: contactId || null,
    templateId: templateId || null,
    contactEmail,
    contactName,
    subject,
    body,
    status: "draft",
    createdAt: new Date().toISOString(),
    error: null,
  };
  history.push(record);
  writeJSON("history.json", history);
  res.status(201).json(record);
});

// --- Delete history entry ---

app.delete("/api/history/:id", (req, res) => {
  let items = readJSON("history.json");
  const len = items.length;
  items = items.filter((i) => i.id !== req.params.id);
  if (items.length === len) return res.status(404).json({ error: "Not found" });
  writeJSON("history.json", items);
  res.json({ ok: true });
});

// --- Start ---

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Outbound engine running at http://localhost:${PORT}`);
});
