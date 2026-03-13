import { Router, type IRouter } from "express";
import { db, leadsTable, interactionsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/leads", async (_req, res) => {
  const leads = await db.select().from(leadsTable).orderBy(leadsTable.leadScore);
  res.json(leads.reverse());
});

router.put("/leads/:id/score", async (req, res) => {
  const id = parseInt(req.params.id);
  const { leadScore, sentimentScore, sentimentLabel, adminNote, isSpam } = req.body;

  if (leadScore === undefined || sentimentScore === undefined || !sentimentLabel) {
    res.status(400).json({ error: "leadScore, sentimentScore, and sentimentLabel are required" });
    return;
  }

  let status: "high" | "medium" | "low" | "spam" = "low";
  if (isSpam) {
    status = "spam";
  } else if (leadScore >= 80) {
    status = "high";
  } else if (leadScore >= 50) {
    status = "medium";
  } else {
    status = "low";
  }

  const [lead] = await db.update(leadsTable)
    .set({
      leadScore,
      sentimentScore,
      sentimentLabel,
      adminNote: adminNote || null,
      isSpam: isSpam ?? false,
      status,
      adminVerified: true
    })
    .where(eq(leadsTable.id, id))
    .returning();

  if (!lead) {
    res.status(404).json({ error: "Lead not found" });
    return;
  }
  res.json(lead);
});

router.get("/stats", async (_req, res) => {
  const leads = await db.select().from(leadsTable);
  const interactions = await db.select().from(interactionsTable);

  const totalLeads = leads.length;
  const highPotential = leads.filter(l => l.status === "high").length;
  const mediumPotential = leads.filter(l => l.status === "medium").length;
  const lowPotential = leads.filter(l => l.status === "low").length;
  const spamLeads = leads.filter(l => l.status === "spam").length;
  const avgLeadScore = totalLeads > 0 ? leads.reduce((acc, l) => acc + l.leadScore, 0) / totalLeads : 0;
  const avgSentimentScore = totalLeads > 0 ? leads.reduce((acc, l) => acc + l.sentimentScore, 0) / totalLeads : 0;
  const adminVerifiedCount = leads.filter(l => l.adminVerified).length;

  const scoreDistribution = [
    { range: "0-20", count: leads.filter(l => l.leadScore >= 0 && l.leadScore <= 20).length },
    { range: "21-40", count: leads.filter(l => l.leadScore >= 21 && l.leadScore <= 40).length },
    { range: "41-60", count: leads.filter(l => l.leadScore >= 41 && l.leadScore <= 60).length },
    { range: "61-80", count: leads.filter(l => l.leadScore >= 61 && l.leadScore <= 80).length },
    { range: "81-100", count: leads.filter(l => l.leadScore >= 81 && l.leadScore <= 100).length }
  ];

  const industryMap = new Map<string, { count: number; totalScore: number }>();
  for (const lead of leads) {
    const existing = industryMap.get(lead.industry) || { count: 0, totalScore: 0 };
    industryMap.set(lead.industry, { count: existing.count + 1, totalScore: existing.totalScore + lead.leadScore });
  }
  const industryBreakdown = Array.from(industryMap.entries()).map(([industry, data]) => ({
    industry,
    count: data.count,
    avgScore: parseFloat((data.totalScore / data.count).toFixed(1))
  }));

  const now = new Date();
  const recentActivity = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now);
    date.setDate(date.getDate() - (6 - i));
    const dateStr = date.toISOString().split("T")[0];

    const dayInteractions = interactions.filter(inter => {
      const d = new Date(inter.createdAt);
      return d.toISOString().split("T")[0] === dateStr;
    }).length;

    const dayLeads = leads.filter(lead => {
      const d = new Date(lead.createdAt);
      return d.toISOString().split("T")[0] === dateStr;
    }).length;

    return { date: dateStr, interactions: dayInteractions, newLeads: dayLeads };
  });

  res.json({
    totalLeads,
    highPotential,
    mediumPotential,
    lowPotential,
    spamLeads,
    avgLeadScore: parseFloat(avgLeadScore.toFixed(1)),
    avgSentimentScore: parseFloat(avgSentimentScore.toFixed(3)),
    totalInteractions: interactions.length,
    adminVerifiedCount,
    scoreDistribution,
    industryBreakdown,
    recentActivity
  });
});

export default router;
