export type SentimentLabel = "positive" | "neutral" | "negative";

const POSITIVE_KEYWORDS = [
  "interested", "excited", "love", "great", "excellent", "amazing", "perfect",
  "ready", "yes", "absolutely", "definitely", "want", "need", "purchase",
  "buy", "demo", "pricing", "contract", "schedule", "confirmed", "approved",
  "budget", "signed", "agree", "deal", "proceed", "move forward", "urgent",
  "immediately", "asap", "impressed", "fantastic", "wonderful", "brilliant",
  "eager", "committed", "next steps", "let's do it", "sign up", "onboard"
];

const NEGATIVE_KEYWORDS = [
  "not interested", "no", "don't", "won't", "can't", "never", "cancel",
  "unsubscribe", "remove", "stop", "quit", "leave", "bad", "terrible",
  "awful", "horrible", "waste", "useless", "disappointed", "frustrated",
  "angry", "upset", "problem", "issue", "complaint", "refund", "return",
  "unhappy", "wrong", "fail", "broken", "poor", "worst", "hate"
];

const SPAM_KEYWORDS = [
  "free money", "winner", "lottery", "click here", "congratulations",
  "prize", "million dollars", "inheritance", "crypto investment", "guaranteed returns",
  "work from home unlimited", "make money fast", "get rich", "passive income scheme"
];

const INTENT_SIGNALS = {
  demo: ["demo", "demonstration", "show me", "see it in action", "trial", "test"],
  pricing: ["price", "cost", "pricing", "how much", "budget", "afford", "fee", "rate", "quote"],
  contract: ["contract", "agreement", "sign", "legal", "terms", "conditions"],
  urgent: ["urgent", "asap", "immediately", "soon", "quickly", "fast", "right away"],
  research: ["just looking", "researching", "comparing", "evaluating", "thinking about"]
};

export function analyzeSentiment(text: string): { score: number; label: SentimentLabel; keyPhrases: string[] } {
  const lower = text.toLowerCase();
  let score = 0;
  const foundPhrases: string[] = [];

  for (const kw of POSITIVE_KEYWORDS) {
    if (lower.includes(kw)) {
      score += 0.1;
      foundPhrases.push(kw);
    }
  }

  for (const kw of NEGATIVE_KEYWORDS) {
    if (lower.includes(kw)) {
      score -= 0.15;
      foundPhrases.push(kw);
    }
  }

  score = Math.max(-1, Math.min(1, score));

  const label: SentimentLabel = score > 0.1 ? "positive" : score < -0.1 ? "negative" : "neutral";

  return { score: parseFloat(score.toFixed(3)), label, keyPhrases: foundPhrases.slice(0, 5) };
}

export function detectSpam(text: string, email: string): boolean {
  const lower = text.toLowerCase();
  let spamScore = 0;

  for (const kw of SPAM_KEYWORDS) {
    if (lower.includes(kw)) spamScore += 2;
  }

  const emailDomain = email.split("@")[1] || "";
  const disposableDomains = ["mailinator.com", "tempmail.com", "guerrillamail.com", "throwaway.email", "10minutemail.com", "yopmail.com"];
  if (disposableDomains.includes(emailDomain)) spamScore += 3;

  if (text.length < 10) spamScore += 2;
  if (text.replace(/\s/g, "").length < 5) spamScore += 2;

  return spamScore >= 3;
}

export function calculateLeadScore(params: {
  interactions: { sentimentScore: number; interactionType: string; notes: string }[];
  email: string;
}): { score: number; status: "high" | "medium" | "low" | "spam"; nextAction: string } {
  const { interactions, email } = params;

  if (interactions.length === 0) {
    return { score: 10, status: "low", nextAction: "Initial outreach - schedule a discovery call" };
  }

  let score = 20;

  const avgSentiment = interactions.reduce((acc, i) => acc + i.sentimentScore, 0) / interactions.length;
  score += avgSentiment * 30;

  const interactionBonus = Math.min(interactions.length * 5, 25);
  score += interactionBonus;

  let intentBonus = 0;
  for (const interaction of interactions) {
    const lower = interaction.notes.toLowerCase();
    if (INTENT_SIGNALS.demo.some(kw => lower.includes(kw))) intentBonus += 10;
    if (INTENT_SIGNALS.pricing.some(kw => lower.includes(kw))) intentBonus += 12;
    if (INTENT_SIGNALS.contract.some(kw => lower.includes(kw))) intentBonus += 15;
    if (INTENT_SIGNALS.urgent.some(kw => lower.includes(kw))) intentBonus += 8;
    if (INTENT_SIGNALS.research.some(kw => lower.includes(kw))) intentBonus -= 5;

    const isSpam = detectSpam(interaction.notes, email);
    if (isSpam) intentBonus -= 30;
  }
  score += Math.min(intentBonus, 30);

  const typeWeights: Record<string, number> = {
    demo: 10,
    meeting: 7,
    call: 5,
    email: 3,
    follow_up: 4
  };
  for (const i of interactions) {
    score += (typeWeights[i.interactionType] || 0);
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  const lastInteraction = interactions[interactions.length - 1];
  const lastNotes = lastInteraction.notes.toLowerCase();

  let status: "high" | "medium" | "low" | "spam" = "low";
  let nextAction = "Schedule a follow-up call";

  if (score >= 80) {
    status = "high";
    if (INTENT_SIGNALS.contract.some(kw => lastNotes.includes(kw))) {
      nextAction = "Send contract for review and signature";
    } else if (INTENT_SIGNALS.pricing.some(kw => lastNotes.includes(kw))) {
      nextAction = "Send detailed pricing proposal";
    } else {
      nextAction = "Close the deal - schedule final negotiation call";
    }
  } else if (score >= 60) {
    status = "medium";
    if (INTENT_SIGNALS.demo.some(kw => lastNotes.includes(kw))) {
      nextAction = "Schedule product demonstration";
    } else {
      nextAction = "Send product information and case studies";
    }
  } else if (score >= 40) {
    status = "medium";
    nextAction = "Nurture with educational content - send blog posts/webinars";
  } else if (score >= 20) {
    status = "low";
    nextAction = "Low engagement - send re-engagement email";
  } else {
    const isSpamLead = interactions.some(i => detectSpam(i.notes, email));
    if (isSpamLead) {
      status = "spam";
      nextAction = "Mark as spam and remove from pipeline";
    } else {
      status = "low";
      nextAction = "Minimal interest - deprioritize and monitor";
    }
  }

  return { score, status, nextAction };
}
