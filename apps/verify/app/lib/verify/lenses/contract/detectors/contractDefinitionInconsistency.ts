// CONTRACT_DEFINITION_INCONSISTENCY
// For each defined term, check whether it appears later in a context
// that contradicts or expands its original meaning.

import type { ContractModel, ContractFinding } from "../types";

const REDEF_INDICATORS =
  /\b(shall\s+(?:also\s+)?(?:mean|include|refer\s+to)|is\s+(?:also\s+)?(?:defined|understood)\s+(?:as|to\s+include)|for\s+purposes\s+of\s+this\s+(?:section|article)|hereinafter\s+referred\s+to\s+as)\b/i;

export function detectDefinitionInconsistency(
  model: ContractModel
): ContractFinding[] {
  const findings: ContractFinding[] = [];

  for (const def of model.definitions) {
    const term = def.term;
    const termLower = term.toLowerCase();

    for (const section of model.sections) {
      if (section.id === def.sectionRef) continue;

      const text = section.bodyText;
      const idx = text.toLowerCase().indexOf(termLower);
      if (idx < 0) continue;

      // Get surrounding context
      const context = text.slice(
        Math.max(0, idx - 10),
        Math.min(text.length, idx + term.length + 100)
      );

      if (REDEF_INDICATORS.test(context)) {
        const headingLen =
          section.sourceSpan.text.length - section.bodyText.length;
        const absStart = section.sourceSpan.start + headingLen + idx;

        findings.push({
          code: "CONTRACT_DEFINITION_INCONSISTENCY",
          severity: "MED",
          severity_raw: 5,
          why: `Term "${term}" appears to be redefined or expanded in section "${section.title}" beyond its original definition.`,
          evidence: [
            `Original: ${def.meaning.slice(0, 120)}`,
            `Usage: ${context.trim()}`,
          ],
          tags: ["structural", "definition"],
          occurrences: [
            {
              id: `def-incon-${section.id}-${termLower.replace(/\s+/g, "-")}`,
              start: absStart,
              end: absStart + term.length,
              text: context.trim(),
            },
          ],
          contractCategory: "structural",
        });
      }
    }
  }

  return findings;
}
