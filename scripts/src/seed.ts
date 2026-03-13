import { db, usersTable, leadsTable, interactionsTable } from "@workspace/db";

async function seed() {
  console.log("Seeding database...");

  await db.delete(interactionsTable);
  await db.delete(leadsTable);
  await db.delete(usersTable);

  const [adminUser] = await db.insert(usersTable).values({
    email: "admin@smartlead.ai",
    password: "admin123",
    name: "Admin User",
    role: "admin"
  }).returning();

  const [salesUser] = await db.insert(usersTable).values({
    email: "sales@demo.com",
    password: "demo123",
    name: "Sales Rep",
    role: "user"
  }).returning();

  console.log("Created users:", adminUser.email, salesUser.email);

  const leadsData = [
    { name: "Sarah Johnson", email: "sarah.johnson@techcorp.com", company: "TechCorp Inc", industry: "Technology", source: "Website", phone: "+1-555-0101" },
    { name: "Michael Chen", email: "m.chen@financeplus.com", company: "FinancePlus", industry: "Finance", source: "LinkedIn", phone: "+1-555-0102" },
    { name: "Emily Rodriguez", email: "emily@healthsolutions.com", company: "Health Solutions", industry: "Healthcare", source: "Referral", phone: "+1-555-0103" },
    { name: "David Kim", email: "d.kim@retailchain.com", company: "RetailChain", industry: "Retail", source: "Cold Outreach", phone: "+1-555-0104" },
    { name: "Jessica Williams", email: "jwilliams@edutech.org", company: "EduTech", industry: "Education", source: "Website", phone: "+1-555-0105" },
    { name: "Robert Martinez", email: "r.martinez@manufacturing.com", company: "Global Manufacturing", industry: "Manufacturing", source: "Trade Show", phone: "+1-555-0106" },
    { name: "Amanda Foster", email: "afoster@saasco.io", company: "SaaSco", industry: "Technology", source: "LinkedIn", phone: "+1-555-0107" },
    { name: "James Thompson", email: "james@logistics.net", company: "FastLogistics", industry: "Logistics", source: "Cold Outreach", phone: "+1-555-0108" },
    { name: "Lisa Brown", email: "l.brown@realestate.com", company: "Prime Realty", industry: "Real Estate", source: "Referral", phone: "+1-555-0109" },
    { name: "Kevin Davis", email: "kdavis@energyco.com", company: "EnergyCo", industry: "Energy", source: "Website", phone: "+1-555-0110" },
    { name: "spam.bot@mailinator.com", email: "spam@mailinator.com", company: "Unknown", industry: "Other", source: "Website", phone: null },
    { name: "John Doe", email: "john@startup.io", company: "Startup.io", industry: "Technology", source: "LinkedIn", phone: "+1-555-0112" },
  ];

  const insertedLeads = await db.insert(leadsTable).values(leadsData.map(l => ({
    ...l,
    leadScore: 10,
    sentimentScore: 0,
    sentimentLabel: "neutral" as const,
    status: "low" as const,
    isSpam: false,
    adminVerified: false,
    interactionCount: 0,
    nextAction: "Initial outreach"
  }))).returning();

  console.log(`Created ${insertedLeads.length} leads`);

  const interactionsData = [
    { leadIndex: 0, notes: "Sarah is very interested in our enterprise plan. She requested a demo and mentioned she has budget approved for Q2. Excited about the automation features.", type: "call" },
    { leadIndex: 0, notes: "Completed demo. Sarah loved the reporting dashboard and wants to proceed with pricing discussion. Ready to move forward!", type: "demo" },
    { leadIndex: 0, notes: "Sent pricing proposal. Sarah confirmed budget of $50k and wants to sign contract by end of month. Asking for legal review.", type: "meeting" },

    { leadIndex: 1, notes: "Michael was interested in our compliance features. Asked about pricing and integration with their existing CRM system. Will discuss with team.", type: "call" },
    { leadIndex: 1, notes: "Follow up email sent. Michael confirmed they are evaluating three vendors. Positive response, wants detailed comparison document.", type: "email" },

    { leadIndex: 2, notes: "Emily reached out asking about HIPAA compliance. Very engaged in the conversation and requested to schedule a detailed product walkthrough.", type: "call" },
    { leadIndex: 2, notes: "Product walkthrough completed. Emily is impressed with security features. She mentioned they need this urgently for Q1 implementation.", type: "demo" },
    { leadIndex: 2, notes: "Emily confirmed board approval. Ready to sign contract. Asked for final pricing with implementation support included.", type: "meeting" },

    { leadIndex: 3, notes: "David seemed hesitant during call. Just looking at options right now, comparing multiple vendors. No immediate timeline.", type: "call" },
    { leadIndex: 3, notes: "Sent follow up materials. David acknowledged receipt but no engagement. Researching stage.", type: "email" },

    { leadIndex: 4, notes: "Jessica is enthusiastic about the learning management integration. Great conversation about their student engagement challenges.", type: "call" },
    { leadIndex: 4, notes: "Jessica requested pricing for 500 student licenses. Definitely wants to proceed with a pilot program.", type: "meeting" },

    { leadIndex: 5, notes: "Robert expressed interest but said they won't have budget until next fiscal year. Not ready to move forward anytime soon.", type: "call" },

    { leadIndex: 6, notes: "Amanda is a startup founder looking for scalable CRM solution. Very excited, wants to schedule demo ASAP. This is urgent for their launch.", type: "email" },
    { leadIndex: 6, notes: "Demo completed. Amanda loved it. She wants to sign up for the startup plan immediately. Let's do it!", type: "demo" },

    { leadIndex: 7, notes: "James mentioned they're restructuring and can't make any purchasing decisions right now. Will follow up in 6 months.", type: "call" },

    { leadIndex: 8, notes: "Lisa is interested in our lead tracking for real estate agents. Positive conversation. She wants to evaluate it for her team of 25 agents.", type: "call" },
    { leadIndex: 8, notes: "Lisa had a demo and loved the mobile app. She wants pricing for team plan and is ready to move forward next quarter.", type: "demo" },

    { leadIndex: 9, notes: "Kevin had good questions about our API integrations. Interested in how we handle large data volumes. Positive initial conversation.", type: "meeting" },

    { leadIndex: 10, notes: "free money winner lottery click here get rich scheme guaranteed returns", type: "email" },

    { leadIndex: 11, notes: "John is a tech startup founder, very interested in our developer API. Wants to integrate into their existing product. Budget ready.", type: "call" },
    { leadIndex: 11, notes: "John loved the API documentation. Ready to sign up for developer plan immediately. This is exactly what they needed!", type: "demo" },
  ];

  const { analyzeSentiment, calculateLeadScore, detectSpam } = await import("/home/runner/workspace/artifacts/api-server/src/lib/aiScoring.js" as any);

  for (const item of interactionsData) {
    const lead = insertedLeads[item.leadIndex];
    const sentiment = analyzeSentiment(item.notes);

    await db.insert(interactionsTable).values({
      leadId: lead.id,
      notes: item.notes,
      interactionType: item.type,
      sentimentScore: sentiment.score,
      sentimentLabel: sentiment.label,
      keyPhrases: sentiment.keyPhrases.join(", ")
    });
  }

  for (const lead of insertedLeads) {
    const interactions = await db.select().from(interactionsTable)
      .where((t: any) => t.leadId.eq ? t.leadId.eq(lead.id) : true);

    const allForLead = (await db.select().from(interactionsTable)).filter(i => i.leadId === lead.id);

    if (allForLead.length === 0) continue;

    const scoreResult = calculateLeadScore({
      interactions: allForLead.map((i: any) => ({
        sentimentScore: i.sentimentScore,
        interactionType: i.interactionType,
        notes: i.notes
      })),
      email: lead.email
    });

    const avgSentiment = allForLead.reduce((acc: number, i: any) => acc + i.sentimentScore, 0) / allForLead.length;
    const sentimentLabel = avgSentiment > 0.1 ? "positive" : avgSentiment < -0.1 ? "negative" : "neutral";
    const isSpam = detectSpam(allForLead.map((i: any) => i.notes).join(" "), lead.email) || scoreResult.status === "spam";

    await db.update(leadsTable)
      .set({
        leadScore: scoreResult.score,
        sentimentScore: parseFloat(avgSentiment.toFixed(3)),
        sentimentLabel: sentimentLabel as any,
        status: scoreResult.status,
        isSpam,
        nextAction: scoreResult.nextAction,
        interactionCount: allForLead.length,
        lastInteraction: new Date()
      })
      .where((t: any) => t.id.eq ? t.id.eq(lead.id) : true);
  }

  await db.update(leadsTable).set({ adminVerified: true, leadScore: 92, sentimentScore: 0.7, sentimentLabel: "positive", status: "high" as any }).where((t: any) => t.email.eq ? t.email.eq("sarah.johnson@techcorp.com") : true);
  await db.update(leadsTable).set({ adminVerified: true, leadScore: 88, sentimentScore: 0.65, sentimentLabel: "positive", status: "high" as any }).where((t: any) => t.email.eq ? t.email.eq("emily@healthsolutions.com") : true);

  console.log("Seeding complete!");
}

seed().catch(console.error);
