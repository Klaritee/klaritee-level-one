// CONTRACT_UNLIMITED_LIABILITY
// If no economic term of type "cap" exists, flag as HIGH.
// If a cap exists but its amount contains "unlimited" or "uncapped", flag as CRITICAL.

import type { ContractModel, ContractFinding } from "../types";

export function detectUnlimitedLiability(
  model: ContractModel
): ContractFinding[] {
  const caps = model.economics.filter((e) => e.type === "cap");

  // Check for explicit unlimited/uncapped language
  const unlimitedCap = caps.find(
    (c) => c.amount && /unlimited|uncapped/i.test(c.amount)
  );

  if (unlimitedCap) {
    return [
      {
        code: "CONTRACT_UNLIMITED_LIABILITY",
        severity: "CRITICAL",
        severity_raw: 9,
        why: "Liability cap exists but explicitly states unlimited or uncapped liability — maximum exposure is unbounded.",
        evidence: [unlimitedCap.sourceSpan.text],
        tags: ["liability", "cap"],
        occurrences: [
          {
            id: `unl-liab-${unlimitedCap.id}`,
            start: unlimitedCap.sourceSpan.start,
            end: unlimitedCap.sourceSpan.end,
            text: unlimitedCap.sourceSpan.text,
          },
        ],
        contractCategory: "liability",
      },
    ];
  }

  // No cap at all
  if (caps.length === 0) {
    const anchor = model.sections[0];
    if (!anchor) return [];

    return [
      {
        code: "CONTRACT_UNLIMITED_LIABILITY",
        severity: "HIGH",
        severity_raw: 7,
        why: "No liability cap found in the document — parties face potentially unlimited financial exposure.",
        evidence: ["No economic terms of type 'cap' detected."],
        tags: ["liability", "cap"],
        occurrences: [
          {
            id: "unl-liab-none",
            start: anchor.sourceSpan.start,
            end: anchor.sourceSpan.end,
            text: anchor.sourceSpan.text.slice(0, 200),
          },
        ],
        contractCategory: "liability",
      },
    ];
  }

  return [];
}
