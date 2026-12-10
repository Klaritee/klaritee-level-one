// CONTRACT_CONFIDENTIALITY_ASYMMETRY (Super)
// Confidentiality obligations for only one party, or materially broader
// scope/duration/remedy for one side.

import type { ContractModel, ContractFinding } from "../types";

const CONFIDENTIAL =
  /\b(confidential|non-?disclosure|proprietary\s+information|trade\s+secret)\b/i;

export function detectConfidentialityAsymmetry(model: ContractModel): ContractFinding[] {
  const confObls = model.obligations.filter((o) =>
    CONFIDENTIAL.test(o.description)
  );

  if (confObls.length === 0) return [];

  const parties = new Set(
    confObls
      .map((o) => o.obligor.toLowerCase())
      .filter((p) => p !== "unknown")
  );

  if (parties.size === 1) {
    const party = [...parties][0];
    const anchor = confObls[0];

    return [{
      code: "CONTRACT_CONFIDENTIALITY_ASYMMETRY",
      severity: "HIGH",
      severity_raw: 7,
      why: `Confidentiality obligations exist only for "${party}" with no reciprocal protection for the other party.`,
      evidence: confObls.map((o) => o.description).slice(0, 3),
      tags: ["super", "structural", "confidentiality"],
      occurrences: [{
        id: `conf-asym-${anchor.id}`,
        start: anchor.sourceSpan.start,
        end: anchor.sourceSpan.end,
        text: anchor.sourceSpan.text,
      }],
      contractCategory: "super",
    }];
  }

  return [];
}
