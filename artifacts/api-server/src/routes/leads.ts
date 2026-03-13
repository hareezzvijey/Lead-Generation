import { Router, type IRouter } from "express";
import { db, leadsTable, interactionsTable } from "@workspace/db";
import { eq, like, or, desc, asc, and } from "drizzle-orm";
import { analyzeSentiment, calculateLeadScore, detectSpam } from "../lib/aiScoring.js";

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

export default router;
