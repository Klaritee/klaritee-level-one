// CONTRACT_PERFORMANCE_WITHOUT_COUNTERPART
// Find obligations requiring one party to perform where the counterparty
// has no corresponding enabling obligation.

import type { ContractModel, ContractFinding } from "../types";

const PERFORMANCE_VERBS =
  /\b(deliver|provide\s+access|submit\s+data|furnish|produce|grant\s+access|make\s+available|transfer)\b/i;

const ENABLING_VERBS =
  /\b(provide|furnish|grant|supply|make\s+available|cooperate|facilitate|assist)\b/i;

export function detectPerformanceWithoutCounterpart(
  model: ContractModel
): ContractFinding[] {
  const findings: ContractFinding[] = [];

  const performanceObls = model.obligations.filter((o) =>
    PERFORMANCE_VERBS.test(o.description)
  );

  for (const obl of performanceObls) {
    const performer = obl.obligor.toLowerCase();
    if (performer === "unknown") continue;

    // Check if the other party has an enabling obligation
    const hasEnabling = model.obligations.some(
      (o) =>
        o.obligor.toLowerCase() !== performer &&
        o.obligor.toLowerCase() !== "unknown" &&
        ENABLING_VERBS.test(o.description)
    );

    if (!hasEnabling) {
      findings.push({
        code: "CONTRACT_PERFORMANCE_WITHOUT_COUNTERPART",
        severity: "MED",
        severity_raw: 5,
        why: `"${obl.obligor}" is required to perform ("${obl.action}") but no corresponding enabling obligation exists for the counterparty.`,
        evidence: [obl.description],
        tags: ["obligation", "counterpart"],
        occurrences: [
          {
            id: `perf-no-counter-${obl.id}`,
            start: obl.sourceSpan.start,
            end: obl.sourceSpan.end,
            text: obl.sourceSpan.text,
          },
        ],
        contractCategory: "obligation",
      });
    }
  }

  return findings;
}
