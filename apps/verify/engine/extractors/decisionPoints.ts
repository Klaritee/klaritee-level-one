// engine/extractors/decisionPoints.ts
// Detect decision points: approval requests, budget authorizations, execution directives
// Returns structured array for decision-support mapping

import { DocumentSection, sectionForOffset } from "../utils/segmenter";

export type DecisionPoint = {
  sectionId: number;
  actionText: string; // the sentence or clause containing the decision
  triggerVerb: string; // which verb triggered detection
  amount: string | null; // dollar amount if present
  deadline: string | null; // deadline if present
  context: string; // surrounding text
};

// ============================================
// TRIGGER VERBS
// ============================================

const DECISION_TRIGGER_VERBS = [
  "approve",
  "approves",
  "approved",
  "approving",
  "authorize",
  "authorizes",
  "authorized",
  "authorizing",
  "execute",
  "executes",
  "executed",
  "executing",
  "allocate",
  "allocates",
  "allocated",
  "allocating",
  "adopt",
  "adopts",
  "adopted",
  "adopting",
  "retain",
  "retains",
  "retained",
  "retaining",
  "procure",
  "procures",
  "procured",
  "procuring",
  "engage",
  "engages",
  "engaged",
  "engaging",
  "commit",
  "commits",
  "committed",
  "committing",
  "sign",
  "signs",
  "signed",
  "signing",
];

const BUDGET_CAP_PATTERNS = [
  /not\s+to\s+exceed/gi,
  /budget\s+(?:cap|limit|ceiling|allocation)\s+of/gi,
  /total\s+(?:cost|investment|spend|expenditure)\s+(?:of|not)/gi,
  /(?:annual|monthly|quarterly)\s+(?:license|subscription|fee|cost)\s+of/gi,
];

const DEADLINE_PATTERNS = [
  /\bby\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}(?:,?\s+\d{4})?\b/gi,
  /\bby\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?\s+\d{1,2}(?:,?\s+\d{4})?\b/gi,
  /\bno\s+later\s+than\b/gi,
  /\bby\s+(?:end\s+of\s+)?Q[1-4]\s+\d{4}\b/gi,
  /\bby\s+(?:end\s+of\s+)?(?:this\s+)?(?:month|quarter|year)\b/gi,
  /\bdeadline\s*(?::|of|is)\s*/gi,
  /\bwithin\s+\d+\s+(?:business\s+)?days\b/gi,
  /\beffective\s+(?:immediately|upon\s+approval)\b/gi,
];

const MONEY_PATTERN =
  /\$[\d,]+(?:\.\d{1,2})?(?:\s*(?:million|billion|M|B|K|k))?/gi;

// ============================================
// SENTENCE SPLITTER
// ============================================

function splitSentences(text: string): Array<{ text: string; start: number }> {
  const sentences: Array<{ text: string; start: number }> = [];
  // Split on sentence boundaries but keep offsets
  const regex = /[^.!?]*[.!?]+(?:\s|$)|[^.!?]+$/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const trimmed = match[0].trim();
    if (trimmed.length > 0) {
      sentences.push({ text: trimmed, start: match.index });
    }
  }
  return sentences;
}

// ============================================
// MAIN EXTRACTOR
// ============================================

export function extractDecisionPoints(
  text: string,
  sections: DocumentSection[]
): DecisionPoint[] {
  const decisions: DecisionPoint[] = [];
  const lowerText = text.toLowerCase();
  const sentences = splitSentences(text);

  for (const sentence of sentences) {
    const lowerSentence = sentence.text.toLowerCase();
    let triggered = false;
    let triggerVerb = "";

    // Check trigger verbs
    for (const verb of DECISION_TRIGGER_VERBS) {
      if (lowerSentence.includes(verb)) {
        triggered = true;
        triggerVerb = verb;
        break;
      }
    }

    // Check budget cap patterns
    if (!triggered) {
      for (const pattern of BUDGET_CAP_PATTERNS) {
        const regex = new RegExp(pattern.source, pattern.flags);
        if (regex.test(sentence.text)) {
          triggered = true;
          triggerVerb = "budget_cap";
          break;
        }
      }
    }

    if (!triggered) continue;

    // Extract amount from sentence or ±1 sentence context
    const contextStart = Math.max(0, sentence.start - 200);
    const contextEnd = Math.min(
      text.length,
      sentence.start + sentence.text.length + 200
    );
    const context = text.slice(contextStart, contextEnd);

    let amount: string | null = null;
    const moneyRegex = new RegExp(MONEY_PATTERN.source, "gi");
    const moneyMatch = moneyRegex.exec(sentence.text);
    if (moneyMatch) {
      amount = moneyMatch[0];
    } else {
      // Check broader context
      const contextMoney = new RegExp(MONEY_PATTERN.source, "gi");
      const ctxMatch = contextMoney.exec(context);
      if (ctxMatch) amount = ctxMatch[0];
    }

    // Extract deadline
    let deadline: string | null = null;
    for (const pattern of DEADLINE_PATTERNS) {
      const dlRegex = new RegExp(pattern.source, pattern.flags);
      const dlMatch = dlRegex.exec(sentence.text);
      if (dlMatch) {
        deadline = dlMatch[0].trim();
        break;
      }
    }
    // Check broader context for deadline
    if (!deadline) {
      for (const pattern of DEADLINE_PATTERNS) {
        const dlRegex = new RegExp(pattern.source, pattern.flags);
        const dlMatch = dlRegex.exec(context);
        if (dlMatch) {
          deadline = dlMatch[0].trim();
          break;
        }
      }
    }

    decisions.push({
      sectionId: sectionForOffset(sections, sentence.start),
      actionText: sentence.text.trim(),
      triggerVerb,
      amount,
      deadline,
      context: context.trim(),
    });
  }

  // Deduplicate by sectionId + triggerVerb (keep first occurrence)
  const seen = new Set<string>();
  return decisions.filter((d) => {
    const key = `${d.sectionId}:${d.triggerVerb}:${d.amount ?? ""}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}