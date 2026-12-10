// CONTRACT_PAYMENT_TRIGGER_AMBIGUITY
// Flag economic terms of type "payment" where trigger is null.

import type { ContractModel, ContractFinding } from "../types";

export function detectPaymentTriggerAmbiguity(
  model: ContractModel
): ContractFinding[] {
  const findings: ContractFinding[] = [];

  for (const term of model.economics) {
    if (term.type !== "payment") continue;
    if (term.trigger !== null) continue;

    findings.push({
      code: "CONTRACT_PAYMENT_TRIGGER_AMBIGUITY",
      severity: "MED",
      severity_raw: 5,
      why: `Payment of ${term.amount || "unspecified amount"} has no defined trigger event — unclear when payment is due.`,
      evidence: [term.sourceSpan.text],
      tags: ["economic", "payment"],
      occurrences: [
        {
          id: `pay-trigger-${term.id}`,
          start: term.sourceSpan.start,
          end: term.sourceSpan.end,
          text: term.sourceSpan.text,
        },
      ],
      contractCategory: "economic",
    });
  }

  return findings;
}
