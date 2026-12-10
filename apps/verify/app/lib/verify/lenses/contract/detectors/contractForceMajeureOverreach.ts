// CONTRACT_FORCE_MAJEURE_OVERREACH (Super)
// Force majeure includes economic conditions, staffing shortages,
// supply chain issues, or general business difficulty.

import type { ContractModel, ContractFinding } from "../types";

const FORCE_MAJEURE = /\bforce\s+majeure\b/i;

const OVERREACH_TERMS = [
  { label: "economic conditions", pattern: /\b(economic\s+(?:conditions?|downturn|hardship)|market\s+(?:conditions?|fluctuation))\b/i },
  { label: "staffing shortages", pattern: /\b(staffing|labor\s+shortage|personnel|workforce|inability\s+to\s+(?:hire|retain))\b/i },
  { label: "supply chain", pattern: /\b(supply\s+chain|sourcing\s+difficult|shortage\s+of\s+(?:materials?|supplies?))\b/i },
  { label: "business difficulty", pattern: /\b(business\s+difficult|commercial\s+(?:impracticab|impossib)|financial\s+(?:difficult|hardship))\b/i },
];

export function detectForceMajeureOverreach(model: ContractModel): ContractFinding[] {
  // Find section with force majeure
  const fmSection = model.sections.find((s) =>
    FORCE_MAJEURE.test(s.bodyText) || FORCE_MAJEURE.test(s.title)
  );
  if (!fmSection) return [];

  const text = fmSection.bodyText;
  const found: string[] = [];

  for (const term of OVERREACH_TERMS) {
    if (term.pattern.test(text)) found.push(term.label);
  }

  if (found.length === 0) return [];

  const idx = text.search(FORCE_MAJEURE);
  const headingLen = fmSection.sourceSpan.text.length - fmSection.bodyText.length;
  const absStart = fmSection.sourceSpan.start + headingLen + Math.max(0, idx);

  return [{
    code: "CONTRACT_FORCE_MAJEURE_OVERREACH",
    severity: found.length >= 2 ? "HIGH" : "MED",
    severity_raw: found.length >= 2 ? 7 : 5,
    why: `Force majeure clause includes non-traditional triggers: ${found.join(", ")}.`,
    evidence: [text.slice(Math.max(0, idx - 20), Math.min(text.length, idx + 200))],
    tags: ["super", "structural", "force-majeure"],
    occurrences: [{
      id: `fm-overreach-${fmSection.id}`,
      start: absStart,
      end: absStart + 40,
      text: text.slice(idx, Math.min(text.length, idx + 80)).trim(),
    }],
    contractCategory: "super",
  }];
}
