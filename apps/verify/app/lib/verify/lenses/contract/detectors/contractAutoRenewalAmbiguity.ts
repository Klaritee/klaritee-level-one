// CONTRACT_AUTO_RENEWAL_AMBIGUITY
// If auto-renewal language exists in timeline events but no corresponding
// notice window is found in obligations, flag as HIGH.

import type { ContractModel, ContractFinding } from "../types";

const NOTICE_PATTERN = /\b(notice|notify|written\s+notice)\b/i;
const RENEWAL_PATTERN = /\b(renew|auto-?renew|automatically\s+renew)\b/i;

export function detectAutoRenewalAmbiguity(
  model: ContractModel
): ContractFinding[] {
  const renewalEvents = model.timelineEvents.filter(
    (e) => e.type === "renewal" || RENEWAL_PATTERN.test(e.description)
  );

  if (renewalEvents.length === 0) return [];

  // Check if any obligation mentions notice in the context of renewal
  const hasNoticeObligation = model.obligations.some(
    (o) =>
      NOTICE_PATTERN.test(o.description) &&
      (RENEWAL_PATTERN.test(o.description) ||
        /\b(cancel|terminat|opt.?out)\b/i.test(o.description))
  );

  if (hasNoticeObligation) return [];

  const anchor = renewalEvents[0];

  return [
    {
      code: "CONTRACT_AUTO_RENEWAL_AMBIGUITY",
      severity: "HIGH",
      severity_raw: 7,
      why: "Auto-renewal language found but no corresponding notice window obligation exists. Parties may be locked into unintended renewals.",
      evidence: [anchor.description],
      tags: ["temporal", "renewal"],
      occurrences: [
        {
          id: `auto-renewal-${anchor.id}`,
          start: anchor.sourceSpan.start,
          end: anchor.sourceSpan.end,
          text: anchor.sourceSpan.text,
        },
      ],
      contractCategory: "temporal",
    },
  ];
}
