import { pgTable, text, serial, integer, timestamp, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const interactionsTable = pgTable("interactions", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").notNull(),
  notes: text("notes").notNull(),
  interactionType: text("interaction_type").notNull(),
  sentimentScore: real("sentiment_score").notNull().default(0),
  sentimentLabel: text("sentiment_label").notNull().default("neutral"),
  keyPhrases: text("key_phrases"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertInteractionSchema = createInsertSchema(interactionsTable).omit({ id: true, createdAt: true });
export type InsertInteraction = z.infer<typeof insertInteractionSchema>;
export type Interaction = typeof interactionsTable.$inferSelect;
