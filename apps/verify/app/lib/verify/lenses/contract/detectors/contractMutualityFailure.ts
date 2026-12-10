// CONTRACT_MUTUALITY_FAILURE
// Find clauses conferring suspension, change, audit, or approval rights.
// If only one party has them, flag.

import type { ContractModel, ContractFinding } from "../types";

const RIGHT_TYPES = [
  { label: "suspension", pattern: /\b(suspend|suspension)\b/i, severity: "HIGH" as const },
  { label: "change", pattern: /\b(modify|change|alter|amend)\b/i, severity: "MED" as const },
  { label: "audit", pattern: /\b(audit|inspect|review\s+(?:books|records))\b/i, severity: "MED" as const },
  { label: "approval", pattern: /\b(approv|consent|veto)\b/i, severity: "MED" as const },
];

export function detectMutualityFailure(
  model: ContractModel
): ContractFinding[] {
  const findings: ContractFinding[] = [];

  for (const rightType of RIGHT_TYPES) {
    const matching = model.obligations.filter((o) =>
      rightType.pattern.test(o.description)
    );
    if (matching.length === 0) continue;

    const parties = new Set(
      matching
        .map((o) => o.obligor.toLowerCase())
        .filter((p) => p !== "unknown")
    );

    if (parties.size === 1) {
      const party = [...parties][0];
      const anchor = matching[0];

      findings.push({
        code: "CONTRACT_MUTUALITY_FAILURE",
        severity: rightType.severity,
        severity_raw: rightType.severity === "HIGH" ? 7 : 5,
        why: `${rightType.label.charAt(0).toUpperCase() + rightType.label.slice(1)} rights exist only for "${party}" with no reciprocal provision.`,
        evidence: matching.map((o) => o.description).slice(0, 3),
        tags: ["obligation", "mutuality"],
        occurrences: [
          {
            id: `mutual-${rightType.label}-${anchor.id}`,
            start: anchor.sourceSpan.start,
            end: anchor.sourceSpan.end,
            text: anchor.sourceSpan.text,
          },
        ],
        contractCategory: "obligation",
      });
    }
  }

  return findings;
}
