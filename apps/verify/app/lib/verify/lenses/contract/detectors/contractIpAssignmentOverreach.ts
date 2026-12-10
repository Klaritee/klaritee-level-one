import type { ContractFinding, ContractModel } from "../types";

const IP_ASSIGNMENT = /\b(intellectual property|ip|inventions?|works? of authorship|improvements?|modifications?|derivative works?)\b[^.]{0,180}\b(sole|exclusive|automatically becomes?|assigned|property of|owned by|work for hire)\b/i;
const OUTSIDE_SCOPE = /\b(whether or not during working hours|outside the scope|outside the engagement|using employer resources|not using employer resources|during discussions)\b/i;

export function detectIpAssignmentOverreach(model: ContractModel): ContractFinding[] {
  for (const section of model.sections) {
    const text = section.bodyText;
    if (!IP_ASSIGNMENT.test(text)) continue;
    const idx = text.search(IP_ASSIGNMENT);
    const headingLen = section.sourceSpan.text.length - section.bodyText.length;
    const absStart = section.sourceSpan.start + headingLen + Math.max(0, idx);
    return [{
      code: "CONTRACT_IP_ASSIGNMENT_OVERREACH",
      severity: OUTSIDE_SCOPE.test(text) ? "CRITICAL" : "HIGH",
      severity_raw: OUTSIDE_SCOPE.test(text) ? 9 : 7,
      why: "Overbroad IP assignment language transfers inventions, improvements, or discussion-related work too broadly to one party.",
      evidence: [text.slice(Math.max(0, idx - 30), Math.min(text.length, idx + 170)).trim()],
      tags: ["liability", "ip"],
      occurrences: [{
        id: `ip-assignment-${section.id}`,
        start: absStart,
        end: absStart + 100,
        text: text.slice(idx, Math.min(text.length, idx + 120)).trim(),
      }],
      contractCategory: "liability",
    }];
  }
  return [];
}
