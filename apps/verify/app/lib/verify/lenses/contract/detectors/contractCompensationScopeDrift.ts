// CONTRACT_COMPENSATION_SCOPE_DRIFT
// If scope-expansion language exists but no corresponding fee adjustment
// or change order mechanism exists, flag as HIGH.

import type { ContractModel, ContractFinding } from "../types";

const SCOPE_EXPANSION =
  /\b(including\s+but\s+not\s+limited\s+to|additional\s+(?:services|work|deliverables)|expanded|extended\s+scope|and\s+any\s+other|all\s+related)\b/i;

const FEE_ADJUSTMENT =
  /\b(change\s+order|fee\s+adjustment|price\s+adjustment|pricing\s+amendment|additional\s+(?:fee|charge|compensation|payment)|equitable\s+adjustment|renegotiat)\b/i;

export function detectCompensationScopeDrift(
  model: ContractModel
): ContractFinding[] {
  const allText = model.sections.map((s) => s.bodyText).join(" ");

  if (!SCOPE_EXPANSION.test(allText)) return [];
  if (FEE_ADJUSTMENT.test(allText)) return [];

  // Find the section with scope expansion language
  const section = model.sections.find((s) =>
    SCOPE_EXPANSION.test(s.bodyText)
  );
  if (!section) return [];

  const idx = section.bodyText.search(SCOPE_EXPANSION);
  const headingLen =
    section.sourceSpan.text.length - section.bodyText.length;
  const absStart = section.sourceSpan.start + headingLen + Math.max(0, idx);

  return [
    {
      code: "CONTRACT_COMPENSATION_SCOPE_DRIFT",
      severity: "HIGH",
      severity_raw: 7,
      why: `Scope expansion language found without a corresponding fee adjustment, change order, or pricing amendment mechanism.`,
      evidence: [
        section.bodyText.slice(
          Math.max(0, idx - 40),
          Math.min(section.bodyText.length, idx + 100)
        ),
      ],
      tags: ["economic", "scope"],
      occurrences: [
        {
          id: `comp-scope-drift-${section.id}`,
          start: absStart,
          end: absStart + 40,
          text: section.bodyText.slice(idx, idx + 60).trim(),
        },
      ],
      contractCategory: "economic",
    },
  ];
}
