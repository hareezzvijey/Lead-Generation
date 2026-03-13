import { pgTable, text, serial, integer, boolean, timestamp, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const leadsTable = pgTable("leads", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  company: text("company").notNull(),
  industry: text("industry").notNull(),
  source: text("source").notNull(),
  phone: text("phone"),
  leadScore: integer("lead_score").notNull().default(0),
  sentimentScore: real("sentiment_score").notNull().default(0),
  sentimentLabel: text("sentiment_label").notNull().default("neutral"),
  status: text("status").notNull().default("low"),
  isSpam: boolean("is_spam").notNull().default(false),
  nextAction: text("next_action"),
  adminVerified: boolean("admin_verified").notNull().default(false),
  adminNote: text("admin_note"),
  interactionCount: integer("interaction_count").notNull().default(0),
  lastInteraction: timestamp("last_interaction"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertLeadSchema = createInsertSchema(leadsTable).omit({ id: true, createdAt: true });
export type InsertLead = z.infer<typeof insertLeadSchema>;
export type Lead = typeof leadsTable.$inferSelect;
