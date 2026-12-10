// CONTRACT_PRICE_ESCALATION_UNDEFINED
// Find escalation language without a formula, index, or numeric ceiling.

import type { ContractModel, ContractFinding } from "../types";

const ESCALATION_LANGUAGE =
  /\b(may\s+increase|subject\s+to\s+adjustment|annual\s+increase|price\s+increase|rate\s+increase|fee\s+increase|cost\s+increase|adjust\s+(?:the\s+)?(?:price|fee|rate))\b/i;

const FORMULA_LANGUAGE =
  /\b(CPI|consumer\s+price\s+index|percentage|percent|\d+%|formula|index|ceiling|cap(?:ped)?(?:\s+at))\b/i;

export function detectPriceEscalationUndefined(
  model: ContractModel
): ContractFinding[] {
  const findings: ContractFinding[] = [];

  for (const section of model.sections) {
    const text = section.bodyText;
    if (!text) continue;

    if (!ESCALATION_LANGUAGE.test(text)) continue;
    if (FORMULA_LANGUAGE.test(text)) continue;

    const idx = text.search(ESCALATION_LANGUAGE);
    const headingLen =
      section.sourceSpan.text.length - section.bodyText.length;
    const absStart = section.sourceSpan.start + headingLen + Math.max(0, idx);

    findings.push({
      code: "CONTRACT_PRICE_ESCALATION_UNDEFINED",
      severity: "MED",
      severity_raw: 5,
      why: `Price escalation language in section "${section.title}" without a formula, index, or numeric ceiling.`,
      evidence: [
        text.slice(Math.max(0, idx - 20), Math.min(text.length, idx + 80)),
      ],
      tags: ["economic", "escalation"],
      occurrences: [
        {
          id: `price-esc-${section.id}`,
          start: absStart,
          end: absStart + 40,
          text: text.slice(idx, Math.min(text.length, idx + 60)).trim(),
        },
      ],
      contractCategory: "economic",
    });
  }

  return findings;
}
