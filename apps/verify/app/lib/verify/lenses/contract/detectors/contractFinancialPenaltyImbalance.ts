// CONTRACT_FINANCIAL_PENALTY_IMBALANCE
// Find penalty, late fee, and service credit terms. If penalties apply
// to only one party, flag as HIGH.

import type { ContractModel, ContractFinding } from "../types";

export function detectFinancialPenaltyImbalance(
  model: ContractModel
): ContractFinding[] {
  const penaltyTerms = model.economics.filter(
    (e) => e.type === "penalty" || e.type === "credit"
  );

  if (penaltyTerms.length === 0) return [];

  const parties = new Set(
    penaltyTerms
      .map((t) => t.beneficiary?.toLowerCase())
      .filter((p): p is string => !!p && p !== "unknown")
  );

  if (parties.size <= 1 && penaltyTerms.length > 0) {
    const anchor = penaltyTerms[0];
    const affectedParty = [...parties][0] || "one party";

    return [
      {
        code: "CONTRACT_FINANCIAL_PENALTY_IMBALANCE",
        severity: "HIGH",
        severity_raw: 7,
        why: `Financial penalties and service credits apply to ${affectedParty} with no equivalent on the other side.`,
        evidence: penaltyTerms.map((t) => t.sourceSpan.text).slice(0, 3),
        tags: ["economic", "penalty"],
        occurrences: [
          {
            id: `pen-imbal-${anchor.id}`,
            start: anchor.sourceSpan.start,
            end: anchor.sourceSpan.end,
            text: anchor.sourceSpan.text,
          },
        ],
        contractCategory: "economic",
      },
    ];
  }

  return [];
}
