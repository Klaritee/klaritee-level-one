import type { ContractFinding, ContractModel } from "../types";

const SURVIVAL_OVERREACH = /\b(survive termination|survive regardless|in perpetuity|perpetual(?:ly)?|regardless of the reason for separation)\b/i;

export function detectSurvivalOverreach(model: ContractModel): ContractFinding[] {
  for (const section of model.sections) {
    const text = section.bodyText;
    if (!SURVIVAL_OVERREACH.test(text)) continue;
    const idx = text.search(SURVIVAL_OVERREACH);
    const headingLen = section.sourceSpan.text.length - section.bodyText.length;
    const absStart = section.sourceSpan.start + headingLen + Math.max(0, idx);
    return [{
      code: "CONTRACT_SURVIVAL_OVERREACH",
      severity: /in perpetuity|perpetual/i.test(text) ? "CRITICAL" : "HIGH",
      severity_raw: /in perpetuity|perpetual/i.test(text) ? 9 : 7,
      why: "Post-termination survival language appears overbroad or potentially perpetual beyond the likely purpose of the restriction.",
      evidence: [text.slice(Math.max(0, idx - 30), Math.min(text.length, idx + 140)).trim()],
      tags: ["temporal", "survival"],
      occurrences: [{
        id: `survival-overreach-${section.id}`,
        start: absStart,
        end: absStart + 80,
        text: text.slice(idx, Math.min(text.length, idx + 100)).trim(),
      }],
      contractCategory: "temporal",
    }];
  }
  return [];
}
