// app/lib/verify/lenses/contract/model/extractEconomics.ts
// Deterministic economics extractor — no LLM calls.

import type { Section, EconomicTerm } from "../types";

type EconType = EconomicTerm["type"];

// Payment / fee amounts: $X, X dollars, etc.
const AMOUNT_PATTERN =
  /\$[\d,]+(?:\.\d{2})?|\b\d[\d,]*(?:\.\d{2})?\s*(?:dollars|USD|EUR|GBP)\b/gi;

const PAYMENT_TRIGGER =
  /\b(?:due\s+(?:upon|within|on|by)|payable\s+(?:upon|within|on|by)|upon\s+(?:delivery|completion|acceptance|receipt|execution|signing))\b/gi;

const PENALTY_PATTERN =
  /\b(?:late\s+(?:fee|charge|payment\s+fee)|penalty|liquidated\s+damages|interest\s+(?:at|of)\s+\d)/gi;

const LIABILITY_CAP_PATTERN =
  /\b(?:(?:total|aggregate|maximum|cumulative)\s+liability\b[^.]*?\b(?:shall\s+not\s+exceed|is\s+limited\s+to|will\s+not\s+exceed|not\s+exceed)|liability\s+cap|(?:unlimited|uncapped)\s+liability)\b/gi;

const ESCALATION_PATTERN =
  /\b(?:price\s+(?:increase|escalation|adjustment)|(?:increase|adjust)\s+(?:by|annually)|CPI|consumer\s+price\s+index|cost\s+of\s+living)\b/gi;

const CREDIT_PATTERN =
  /\b(?:refund|credit|reimburs(?:e|ement)|clawback|rebate)\b/gi;

function extractPartyFromContext(sentence: string): string | null {
  const partyMatch = sentence.match(
    /\b(Vendor|Supplier|Customer|Client|Buyer|Seller|Company|Contractor|Licensor|Licensee|Party\s+[A-Z])\b/i
  );
  return partyMatch ? partyMatch[1] : null;
}

function getSentenceAround(
  text: string,
  index: number
): { sentence: string; offset: number } {
  const sentStart = text.lastIndexOf(".", index - 1) + 1;
  const sentEnd = text.indexOf(".", index);
  const sentence = text
    .slice(sentStart, sentEnd > 0 ? sentEnd + 1 : text.length)
    .trim();
  return { sentence, offset: sentStart };
}

export function extractEconomics(sections: Section[]): EconomicTerm[] {
  const terms: EconomicTerm[] = [];
  let counter = 0;

  for (const section of sections) {
    const text = section.bodyText;
    if (!text) continue;

    const headingLen =
      section.sourceSpan.text.length - section.bodyText.length;

    // Scan for payment amounts
    AMOUNT_PATTERN.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = AMOUNT_PATTERN.exec(text)) !== null) {
      const { sentence, offset } = getSentenceAround(text, m.index);
      const absStart = section.sourceSpan.start + headingLen + offset;

      // Classify
      let type: EconType = "payment";
      if (PENALTY_PATTERN.test(sentence)) type = "penalty";

      const triggerMatch = sentence.match(PAYMENT_TRIGGER);
      const beneficiary = extractPartyFromContext(sentence);
      // Extract currency
      const currencyMatch = m[0].match(/\b(USD|EUR|GBP|dollars)\b/i);
      const currency = currencyMatch
        ? currencyMatch[1]
        : m[0].startsWith("$")
          ? "USD"
          : null;

      counter++;
      terms.push({
        id: `econ-${counter}`,
        type,
        amount: m[0],
        currency,
        schedule: null,
        escalation: null,
        trigger: triggerMatch ? triggerMatch[0].trim() : null,
        beneficiary,
        sourceSpan: {
          start: absStart,
          end: absStart + sentence.length,
          text: sentence,
        },
      });

      // Reset stateful regex
      PENALTY_PATTERN.lastIndex = 0;
    }

    // Liability caps
    LIABILITY_CAP_PATTERN.lastIndex = 0;
    while ((m = LIABILITY_CAP_PATTERN.exec(text)) !== null) {
      const { sentence, offset } = getSentenceAround(text, m.index);
      const absStart = section.sourceSpan.start + headingLen + offset;
      const beneficiary = extractPartyFromContext(sentence);

      // Extract amount from the sentence
      const amtMatch = sentence.match(
        /\$[\d,]+(?:\.\d{2})?|\b\d[\d,]*(?:\.\d{2})?\s*(?:dollars|USD|EUR|GBP)\b/i
      );
      const isUnlimited =
        /unlimited|uncapped/i.test(sentence) || !amtMatch;

      counter++;
      terms.push({
        id: `econ-${counter}`,
        type: "cap",
        amount: isUnlimited && !amtMatch ? "unlimited" : amtMatch ? amtMatch[0] : null,
        currency: null,
        schedule: null,
        escalation: null,
        trigger: null,
        beneficiary,
        sourceSpan: {
          start: absStart,
          end: absStart + sentence.length,
          text: sentence,
        },
      });
    }

    // Penalties without amounts (caught separately)
    PENALTY_PATTERN.lastIndex = 0;
    while ((m = PENALTY_PATTERN.exec(text)) !== null) {
      const { sentence, offset } = getSentenceAround(text, m.index);
      const absStart = section.sourceSpan.start + headingLen + offset;

      // Skip if already captured via amount pattern
      if (
        terms.some(
          (t) =>
            t.sourceSpan.start === absStart && t.type === "penalty"
        )
      )
        continue;

      const beneficiary = extractPartyFromContext(sentence);
      counter++;
      terms.push({
        id: `econ-${counter}`,
        type: "penalty",
        amount: null,
        currency: null,
        schedule: null,
        escalation: null,
        trigger: null,
        beneficiary,
        sourceSpan: {
          start: absStart,
          end: absStart + sentence.length,
          text: sentence,
        },
      });
    }

    // Escalation clauses
    ESCALATION_PATTERN.lastIndex = 0;
    while ((m = ESCALATION_PATTERN.exec(text)) !== null) {
      const { sentence, offset } = getSentenceAround(text, m.index);
      const absStart = section.sourceSpan.start + headingLen + offset;

      counter++;
      terms.push({
        id: `econ-${counter}`,
        type: "escalation",
        amount: null,
        currency: null,
        schedule: null,
        escalation: m[0].trim(),
        trigger: null,
        beneficiary: null,
        sourceSpan: {
          start: absStart,
          end: absStart + sentence.length,
          text: sentence,
        },
      });
    }

    // Credit/refund language
    CREDIT_PATTERN.lastIndex = 0;
    while ((m = CREDIT_PATTERN.exec(text)) !== null) {
      const { sentence, offset } = getSentenceAround(text, m.index);
      const absStart = section.sourceSpan.start + headingLen + offset;

      const beneficiary = extractPartyFromContext(sentence);
      counter++;
      terms.push({
        id: `econ-${counter}`,
        type: "credit",
        amount: null,
        currency: null,
        schedule: null,
        escalation: null,
        trigger: null,
        beneficiary,
        sourceSpan: {
          start: absStart,
          end: absStart + sentence.length,
          text: sentence,
        },
      });
    }
  }

  return terms;
}
