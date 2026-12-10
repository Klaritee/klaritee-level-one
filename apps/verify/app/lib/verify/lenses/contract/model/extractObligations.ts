// app/lib/verify/lenses/contract/model/extractObligations.ts
// Deterministic obligation extractor — no LLM calls.

import type { Section, Definition, Obligation, Party } from "../types";

const MODAL_PATTERN =
  /\b(shall|must|will|agrees?\s+to|is\s+required\s+to|is\s+obligated\s+to)\b/i;

// "may" is a right, not an obligation — intentionally excluded.

const TRIGGER_PATTERN =
  /\b(upon|within\s+\d+\s+(?:days?|months?|years?|business\s+days?)|no\s+later\s+than|prior\s+to|before|after|following|immediately\s+upon)\b/i;

const DEADLINE_PATTERN =
  /\b(within\s+\d+\s+(?:days?|months?|years?|business\s+days?)|no\s+later\s+than\s+[^,.]+|by\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}|by\s+\d{4}-\d{2}-\d{2})\b/i;

const ACTOR_PATTERNS = [
  /\b(the\s+(?:Vendor|Supplier|Provider|Contractor|Consultant|Licensor|Seller|Lessor|Lender|Employer|Company|Corporation|Firm))\b/i,
  /\b(the\s+(?:Customer|Client|Buyer|Purchaser|Licensee|Lessee|Borrower|Employee|Recipient))\b/i,
  /\b(Party\s+[A-Z])\b/i,
  /\b((?:Vendor|Supplier|Provider|Contractor|Consultant|Licensor|Seller|Customer|Client|Buyer|Purchaser|Licensee))\b/i,
];

/** Build dynamic patterns from extracted party names/aliases */
function buildPartyPatterns(parties: Party[]): RegExp[] {
  const patterns: RegExp[] = [];
  for (const p of parties) {
    const allNames = [...new Set([p.name, ...p.aliases])].filter(n => n.length > 1);
    for (const name of allNames) {
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      patterns.push(new RegExp(`\\b(${escaped})\\b`, "i"));
    }
  }
  return patterns;
}

function extractActor(sentence: string, modalIndex: number, partyPatterns: RegExp[]): string {
  // Look at the subject before the modal
  const before = sentence.slice(0, modalIndex).trim();

  // Try party-specific patterns first (from extractParties)
  for (const pattern of partyPatterns) {
    const m = before.match(pattern);
    if (m) return m[1].trim();
  }

  for (const pattern of ACTOR_PATTERNS) {
    const m = before.match(pattern);
    if (m) return m[1].trim();
  }

  // Try to find actor in the full sentence
  for (const pattern of partyPatterns) {
    const m = sentence.match(pattern);
    if (m) return m[1].trim();
  }

  for (const pattern of ACTOR_PATTERNS) {
    const m = sentence.match(pattern);
    if (m) return m[1].trim();
  }

  return "unknown";
}

/** Given an obligor, infer the obligee from the other party */
function inferObligee(obligor: string, parties: Party[]): string {
  if (parties.length < 2) return "";
  const obligorLower = obligor.toLowerCase();
  // Find which party the obligor matches
  for (const p of parties) {
    const isMatch = p.aliases.some(a => obligorLower.includes(a.toLowerCase())) ||
      obligorLower.includes(p.name.toLowerCase());
    if (isMatch) {
      // Return the other party
      const other = parties.find(q => q.role !== p.role);
      return other ? other.aliases[0] || other.name : "";
    }
  }
  return "";
}

function extractActionAndObject(
  sentence: string,
  modalEnd: number
): { action: string; object: string } {
  const after = sentence.slice(modalEnd).trim();
  // Split on first preposition-like boundary or comma for object extraction
  const verbMatch = after.match(/^(\w+(?:\s+\w+)?)\s+(.*)/);
  if (verbMatch) {
    return {
      action: verbMatch[1].trim(),
      object: verbMatch[2].replace(/\.$/, "").trim(),
    };
  }
  return { action: after.replace(/\.$/, "").trim(), object: "" };
}

export function extractObligations(
  sections: Section[],
  _definitions: Definition[],
  parties: Party[] = []
): Obligation[] {
  const obligations: Obligation[] = [];
  let counter = 0;
  const partyPatterns = buildPartyPatterns(parties);

  for (const section of sections) {
    const text = section.bodyText;
    if (!text) continue;

    // Split into sentences
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];

    let sentenceOffset = 0;
    for (const sentence of sentences) {
      const trimmed = sentence.trim();
      const modalMatch = MODAL_PATTERN.exec(trimmed);

      if (modalMatch) {
        const actor = extractActor(trimmed, modalMatch.index, partyPatterns);
        const modalEnd = modalMatch.index + modalMatch[0].length;
        const { action, object } = extractActionAndObject(trimmed, modalEnd);
        const obligee = inferObligee(actor, parties);

        const triggerMatch = trimmed.match(TRIGGER_PATTERN);
        const deadlineMatch = trimmed.match(DEADLINE_PATTERN);

        const idx = text.indexOf(trimmed, sentenceOffset);
        const headingLen =
          section.sourceSpan.text.length - section.bodyText.length;
        const absStart =
          section.sourceSpan.start + headingLen + (idx >= 0 ? idx : 0);
        const absEnd = absStart + trimmed.length;

        counter++;
        obligations.push({
          id: `obl-${counter}`,
          obligor: actor,
          obligee,
          action,
          object,
          description: trimmed,
          conditionPrecedent: null,
          performanceStandard: null,
          trigger: triggerMatch ? triggerMatch[0].trim() : null,
          deadline: deadlineMatch ? deadlineMatch[0].trim() : null,
          sourceSpan: { start: absStart, end: absEnd, text: trimmed },
        });
      }

      sentenceOffset = text.indexOf(trimmed, sentenceOffset) + trimmed.length;
    }
  }

  return obligations;
}
