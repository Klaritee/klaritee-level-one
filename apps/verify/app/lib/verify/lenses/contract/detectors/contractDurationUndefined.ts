// CONTRACT_DURATION_UNDEFINED
// If no timeline event resolves to a contract end date or term length, flag as HIGH.

import type { ContractModel, ContractFinding } from "../types";

const DURATION_INDICATORS =
  /\b(term|duration|expir|terminat|end\s+date|period\s+of|years?\s+from|months?\s+from)\b/i;

export function detectDurationUndefined(
  model: ContractModel
): ContractFinding[] {
  // Check if any timeline event indicates a duration or end date
  const hasDuration = model.timelineEvents.some(
    (e) =>
      e.type === "expiration" ||
      e.type === "termination_window" ||
      DURATION_INDICATORS.test(e.description)
  );

  if (hasDuration) return [];

  // Use the first section as anchor (document-level finding)
  const anchor = model.sections[0];
  if (!anchor) return [];

  return [
    {
      code: "CONTRACT_DURATION_UNDEFINED",
      severity: "HIGH",
      severity_raw: 7,
      why: "No contract duration, term length, or expiration date found. The agreement may be perpetual or ambiguous.",
      evidence: [
        "No timeline events reference expiration, termination, or term duration.",
      ],
      tags: ["temporal", "duration"],
      occurrences: [
        {
          id: "duration-undef-1",
          start: anchor.sourceSpan.start,
          end: anchor.sourceSpan.end,
          text: anchor.sourceSpan.text.slice(0, 200),
        },
      ],
      contractCategory: "temporal",
    },
  ];
}
