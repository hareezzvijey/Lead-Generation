import { Router, type IRouter } from "express";
import { db, leadsTable, interactionsTable } from "@workspace/db";
import { eq, like, or, desc, asc, and } from "drizzle-orm";
import { analyzeSentiment, calculateLeadScore, detectSpam } from "../lib/aiScoring.js";
import multer from "multer";
import * as XLSX from "xlsx";

const router: IRouter = Router();

router.get("/", async (req, res) => {
  const { status, search, sortBy, sortOrder } = req.query as Record<string, string>;

  let query = db.select().from(leadsTable).$dynamic();

  const conditions = [];
  if (status && status !== "all") {
    conditions.push(eq(leadsTable.status, status));
  }
  if (search) {
    conditions.push(
      or(
        like(leadsTable.name, `%${search}%`),
        like(leadsTable.email, `%${search}%`),
        like(leadsTable.company, `%${search}%`)
      )!
    );
  }
  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  const orderDir = sortOrder === "asc" ? asc : desc;
  if (sortBy === "name") {
    query = query.orderBy(orderDir(leadsTable.name));
  } else if (sortBy === "createdAt") {
    query = query.orderBy(orderDir(leadsTable.createdAt));
  } else if (sortBy === "lastInteraction") {
    query = query.orderBy(orderDir(leadsTable.lastInteraction));
  } else {
    query = query.orderBy(desc(leadsTable.leadScore));
  }

  const leads = await query;
  res.json(leads);
});

router.post("/", async (req, res) => {
  const { name, email, company, industry, source, phone } = req.body;

  if (!name || !email || !company || !industry || !source) {
    res.status(400).json({ error: "Name, email, company, industry, and source are required" });
    return;
  }

  const [lead] = await db.insert(leadsTable).values({
    name, email, company, industry, source,
    phone: phone || null,
    leadScore: 10,
    sentimentScore: 0,
    sentimentLabel: "neutral",
    status: "low",
    isSpam: false,
    adminVerified: false,
    interactionCount: 0,
    nextAction: "Initial outreach - schedule a discovery call"
  }).returning();

  res.status(201).json(lead);
});

router.get("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const leads = await db.select().from(leadsTable).where(eq(leadsTable.id, id));

  if (!leads[0]) {
    res.status(404).json({ error: "Lead not found" });
    return;
  }
  res.json(leads[0]);
});

router.put("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { name, email, company, industry, source, phone } = req.body;

  const [lead] = await db.update(leadsTable)
    .set({ name, email, company, industry, source, phone })
    .where(eq(leadsTable.id, id))
    .returning();

  if (!lead) {
    res.status(404).json({ error: "Lead not found" });
    return;
  }
  res.json(lead);
});

router.get("/:id/interactions", async (req, res) => {
  const id = parseInt(req.params.id);
  const interactions = await db.select().from(interactionsTable)
    .where(eq(interactionsTable.leadId, id))
    .orderBy(desc(interactionsTable.createdAt));

  res.json(interactions);
});

router.post("/:id/interactions", async (req, res) => {
  const leadId = parseInt(req.params.id);
  const { notes, interactionType } = req.body;

  if (!notes || !interactionType) {
    res.status(400).json({ error: "Notes and interaction type are required" });
    return;
  }

  const leads = await db.select().from(leadsTable).where(eq(leadsTable.id, leadId));
  if (!leads[0]) {
    res.status(404).json({ error: "Lead not found" });
    return;
  }
  const existingLead = leads[0];

  const sentiment = analyzeSentiment(notes);
  const keyPhrases = sentiment.keyPhrases.join(", ");

  const [interaction] = await db.insert(interactionsTable).values({
    leadId,
    notes,
    interactionType,
    sentimentScore: sentiment.score,
    sentimentLabel: sentiment.label,
    keyPhrases
  }).returning();

  const allInteractions = await db.select().from(interactionsTable).where(eq(interactionsTable.leadId, leadId));

  const scoreResult = calculateLeadScore({
    interactions: allInteractions.map(i => ({
      sentimentScore: i.sentimentScore,
      interactionType: i.interactionType,
      notes: i.notes
    })),
    email: existingLead.email
  });

  const isSpam = detectSpam(notes, existingLead.email) || scoreResult.status === "spam";

  const avgSentiment = allInteractions.reduce((acc, i) => acc + i.sentimentScore, 0) / allInteractions.length;
  const sentimentLabel: "positive" | "neutral" | "negative" =
    avgSentiment > 0.1 ? "positive" : avgSentiment < -0.1 ? "negative" : "neutral";

  const [updatedLead] = await db.update(leadsTable)
    .set({
      leadScore: scoreResult.score,
      sentimentScore: parseFloat(avgSentiment.toFixed(3)),
      sentimentLabel,
      status: scoreResult.status,
      isSpam,
      nextAction: scoreResult.nextAction,
      interactionCount: allInteractions.length,
      lastInteraction: new Date(),
      adminVerified: false
    })
    .where(eq(leadsTable.id, leadId))
    .returning();

  res.status(201).json({ interaction, lead: updatedLead });
});

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

function parseCSV(text: string): Record<string, string>[] {
  const lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim().split("\n");
  if (lines.length < 2) return [];

  const headers = lines[0].split(",").map(h => h.trim().toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, ""));

  return lines.slice(1)
    .filter(line => line.trim().length > 0)
    .map(line => {
      const values: string[] = [];
      let current = "";
      let inQuotes = false;
      for (const ch of line) {
        if (ch === '"') { inQuotes = !inQuotes; }
        else if (ch === "," && !inQuotes) { values.push(current.trim()); current = ""; }
        else { current += ch; }
      }
      values.push(current.trim());
      const row: Record<string, string> = {};
      headers.forEach((h, i) => { row[h] = (values[i] || "").replace(/^"|"$/g, "").trim(); });
      return row;
    });
}

function parseExcel(buffer: Buffer): Record<string, string>[] {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return [];
  const sheet = workbook.Sheets[sheetName];
  const jsonRows: any[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });
  return jsonRows.map(row => {
    const normalized: Record<string, string> = {};
    for (const key of Object.keys(row)) {
      const normKey = String(key).trim().toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
      normalized[normKey] = String(row[key]).trim();
    }
    return normalized;
  });
}

router.post("/import", upload.single("file"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "No file uploaded. Please upload a CSV or Excel (.xlsx) file." });
    return;
  }

  const name = req.file.originalname.toLowerCase();
  const isCSV = name.endsWith(".csv") || req.file.mimetype === "text/csv";
  const isExcel = name.endsWith(".xlsx") || name.endsWith(".xls") ||
    req.file.mimetype === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
    req.file.mimetype === "application/vnd.ms-excel";

  if (!isCSV && !isExcel) {
    res.status(400).json({ error: "Only CSV or Excel (.xlsx / .xls) files are supported." });
    return;
  }

  let rows: Record<string, string>[];
  try {
    rows = isExcel ? parseExcel(req.file.buffer) : parseCSV(req.file.buffer.toString("utf-8"));
  } catch {
    res.status(400).json({ error: "Failed to parse the file. Make sure it is a valid CSV or Excel file." });
    return;
  }

  if (rows.length === 0) {
    res.status(400).json({ error: "CSV file is empty or has no data rows." });
    return;
  }

  const FIELD_ALIASES: Record<string, string[]> = {
    name:     ["name", "full_name", "fullname", "lead_name", "contact_name", "contact"],
    email:    ["email", "email_address", "e_mail", "mail"],
    company:  ["company", "company_name", "organization", "org", "business"],
    industry: ["industry", "sector", "vertical", "industry_type"],
    source:   ["source", "lead_source", "origin", "channel", "how_found"],
    phone:    ["phone", "phone_number", "telephone", "mobile", "cell"],
  };

  function findField(row: Record<string, string>, field: string): string {
    for (const alias of FIELD_ALIASES[field] || [field]) {
      if (row[alias] !== undefined && row[alias] !== "") return row[alias];
    }
    return "";
  }

  const imported: any[] = [];
  const skipped: { row: number; reason: string }[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const name = findField(row, "name");
    const email = findField(row, "email");
    const company = findField(row, "company");
    const industry = findField(row, "industry") || "Other";
    const source = findField(row, "source") || "Import";
    const phone = findField(row, "phone") || null;

    if (!name || !email) {
      skipped.push({ row: i + 2, reason: `Missing required fields: ${!name ? "name" : ""}${!name && !email ? ", " : ""}${!email ? "email" : ""}` });
      continue;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      skipped.push({ row: i + 2, reason: `Invalid email: "${email}"` });
      continue;
    }

    try {
      const [lead] = await db.insert(leadsTable).values({
        name,
        email,
        company: company || "Unknown",
        industry,
        source,
        phone,
        leadScore: 10,
        sentimentScore: 0,
        sentimentLabel: "neutral",
        status: "low",
        isSpam: detectSpam("", email),
        adminVerified: false,
        interactionCount: 0,
        nextAction: "Initial outreach - schedule a discovery call",
      }).returning();
      imported.push(lead);
    } catch (err: any) {
      const msg = err?.message || "Database error";
      skipped.push({ row: i + 2, reason: msg.includes("unique") ? `Duplicate email: "${email}"` : msg });
    }
  }

  res.json({
    imported: imported.length,
    skipped: skipped.length,
    total: rows.length,
    skippedDetails: skipped,
    leads: imported,
  });
});

export default router;
