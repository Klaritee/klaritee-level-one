// CONTRACT_OBLIGATION_TRIGGER_MISSING
// Flag obligations where trigger and deadline are both null
// and the action is not a one-time event.

import type { ContractModel, ContractFinding } from "../types";

// One-time verbs that don't require a trigger
const ONE_TIME_VERBS =
  /\b(execute|sign|acknowledge|agree|accept|consent|approve|ratify)\b/i;

export function detectObligationTriggerMissing(
  model: ContractModel
): ContractFinding[] {
  const findings: ContractFinding[] = [];

  for (const obl of model.obligations) {
    if (obl.trigger !== null || obl.deadline !== null) continue;

    // Skip one-time actions
    if (ONE_TIME_VERBS.test(obl.action)) continue;

    findings.push({
      code: "CONTRACT_OBLIGATION_TRIGGER_MISSING",
      severity: "MED",
      severity_raw: 5,
      why: `Obligation "${obl.action}" has no trigger or deadline — unclear when performance is required.`,
      evidence: [obl.description],
      tags: ["obligation", "trigger"],
      occurrences: [
        {
          id: `obl-trigger-${obl.id}`,
          start: obl.sourceSpan.start,
          end: obl.sourceSpan.end,
          text: obl.sourceSpan.text,
        },
      ],
      contractCategory: "obligation",
    });
  }

  return findings;
}
