// CONTRACT_REFERENCE_BREAK — Flag every CrossReference where isResolved: false.

import type { ContractModel, ContractFinding } from "../types";

export function detectReferenceBroken(model: ContractModel): ContractFinding[] {
  const findings: ContractFinding[] = [];

  for (const ref of model.crossReferences) {
    if (!ref.isResolved) {
      findings.push({
        code: "CONTRACT_REFERENCE_BREAK",
        severity: "MED",
        severity_raw: 5,
        why: `Broken cross-reference to "${ref.toTarget}" — target section not found in document.`,
        evidence: [ref.referenceText],
        tags: ["structural", "cross-reference"],
        occurrences: [
          {
            id: `ref-break-${ref.sourceSpan.start}`,
            start: ref.sourceSpan.start,
            end: ref.sourceSpan.end,
            text: ref.sourceSpan.text,
          },
        ],
        contractCategory: "structural",
      });
    }
  }

  return findings;
}
