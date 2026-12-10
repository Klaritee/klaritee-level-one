import type { ContractFinding, ContractModel } from "../types";

const WARRANTY_OVERREACH = /\b(as[-\s]?is|without warranty|no warranties? of any kind|disclaims? all warranties?|merchantability|fitness for a particular purpose|no guarantee(?:s)? any specific level)\b/i;
const PERFORMANCE_LINK = /\b(uptime|availability|performance|service level|sla|software|services?)\b/i;

export function detectWarrantyDisclaimerOverreach(model: ContractModel): ContractFinding[] {
  for (const section of model.sections) {
    const text = section.bodyText;
    if (!WARRANTY_OVERREACH.test(text)) continue;
    const idx = text.search(WARRANTY_OVERREACH);
    const headingLen = section.sourceSpan.text.length - section.bodyText.length;
    const absStart = section.sourceSpan.start + headingLen + Math.max(0, idx);
    return [{
      code: "CONTRACT_WARRANTY_DISCLAIMER_OVERREACH",
      severity: PERFORMANCE_LINK.test(text) ? "CRITICAL" : "HIGH",
      severity_raw: PERFORMANCE_LINK.test(text) ? 9 : 7,
      why: "Broad warranty disclaimer overreach detected, including as-is or no-warranty language that may erase baseline performance commitments.",
      evidence: [text.slice(Math.max(0, idx - 40), Math.min(text.length, idx + 140)).trim()],
      tags: ["liability", "warranty"],
      occurrences: [{
        id: `warranty-overreach-${section.id}`,
        start: absStart,
        end: absStart + 80,
        text: text.slice(idx, Math.min(text.length, idx + 100)).trim(),
      }],
      contractCategory: "liability",
    }];
  }
  return [];
}
