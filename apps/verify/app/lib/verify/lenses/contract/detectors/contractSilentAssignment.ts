import type { ContractFinding, ContractModel } from "../types";

const SILENT_ASSIGNMENT = /\b(assign|transfer|delegate|admit new partners?)\b[^.]{0,120}\b(without|no)\b[^.]{0,80}\b(consent|approval|notice)\b/i;

export function detectSilentAssignment(model: ContractModel): ContractFinding[] {
  for (const section of model.sections) {
    const text = section.bodyText;
    if (!SILENT_ASSIGNMENT.test(text)) continue;
    const idx = text.search(SILENT_ASSIGNMENT);
    const headingLen = section.sourceSpan.text.length - section.bodyText.length;
    const absStart = section.sourceSpan.start + headingLen + Math.max(0, idx);
    return [{
      code: "CONTRACT_SILENT_ASSIGNMENT",
      severity: "HIGH",
      severity_raw: 7,
      why: "One party may assign, transfer, or restructure the relationship without the other side's consent or meaningful notice.",
      evidence: [text.slice(Math.max(0, idx - 30), Math.min(text.length, idx + 140)).trim()],
      tags: ["structural", "assignment"],
      occurrences: [{
        id: `silent-assignment-${section.id}`,
        start: absStart,
        end: absStart + 80,
        text: text.slice(idx, Math.min(text.length, idx + 100)).trim(),
      }],
      contractCategory: "structural",
    }];
  }
  return [];
}
