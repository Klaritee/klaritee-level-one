// CONTRACT_DATA_LIABILITY_VOID (Super)
// Vendor has operational control over data but disclaims all liability
// for loss, corruption, or breach.

import type { ContractModel, ContractFinding } from "../types";

const DATA_CONTROL =
  /\b(host|transmit|process|store|maintain|manage)\s+(?:the\s+)?(?:data|information|records|customer\s+data)\b/i;

const DISCLAIM_DATA_LIABILITY =
  /\b(disclaim|not\s+(?:be\s+)?(?:liable|responsible)\s+(?:for\s+)?(?:any\s+)?(?:loss|corruption|breach|damage\s+to\s+data)|as.?is|without\s+warranty)\b/i;

const DATA_PORTABILITY_VOID =
  /\b(no\s+obligation\s+to\s+(?:return|migrate|make\s+available)\s+(?:client|customer)?\s*data|commercially\s+reasonable\s+timeframe)\b/i;

export function detectDataLiabilityVoid(model: ContractModel): ContractFinding[] {
  const allText = model.sections.map((s) => s.bodyText).join(" ");

  if (!DATA_CONTROL.test(allText)) return [];
  if (!DISCLAIM_DATA_LIABILITY.test(allText) && !DATA_PORTABILITY_VOID.test(allText)) return [];

  const section = model.sections.find((s) =>
    (DISCLAIM_DATA_LIABILITY.test(s.bodyText) || DATA_PORTABILITY_VOID.test(s.bodyText)) && DATA_CONTROL.test(s.bodyText)
  ) || model.sections.find((s) => DISCLAIM_DATA_LIABILITY.test(s.bodyText) || DATA_PORTABILITY_VOID.test(s.bodyText));

  if (!section) return [];

  const idx = section.bodyText.search(DISCLAIM_DATA_LIABILITY);
  const headingLen = section.sourceSpan.text.length - section.bodyText.length;
  const absStart = section.sourceSpan.start + headingLen + Math.max(0, idx);

  return [{
    code: "CONTRACT_DATA_LIABILITY_VOID",
    severity: "CRITICAL",
    severity_raw: 9,
    why: "Vendor has operational control over data but disclaims liability for data loss, corruption, or breach.",
    evidence: [section.bodyText.slice(Math.max(0, idx - 40), Math.min(section.bodyText.length, idx + 120))],
    tags: ["super", "liability", "data"],
    occurrences: [{
      id: `data-void-${section.id}`,
      start: absStart,
      end: absStart + 60,
      text: section.bodyText.slice(idx, Math.min(section.bodyText.length, idx + 80)).trim(),
    }],
    contractCategory: "super",
  }];
}
