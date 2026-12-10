// CONTRACT_REMEDY_WITHOUT_TRIGGER
// Find remedy language where no breach definition or triggering condition is nearby.

import type { ContractModel, ContractFinding } from "../types";

const REMEDY_LANGUAGE =
  /\b(may\s+recover|may\s+terminate|entitled\s+to\s+damages|seek\s+(?:damages|injunctive\s+relief)|right\s+to\s+(?:terminate|recover|cure))\b/i;

const TRIGGER_LANGUAGE =
  /\b(breach|default|failure\s+to|violat|non-?compliance|non-?performance|if\s+(?:the|a)\s+party)\b/i;

export function detectRemedyWithoutTrigger(
  model: ContractModel
): ContractFinding[] {
  const findings: ContractFinding[] = [];

  for (const section of model.sections) {
    const text = section.bodyText;
    if (!text) continue;

    let m: RegExpExecArray | null;
    const re = new RegExp(REMEDY_LANGUAGE.source, "gi");

    while ((m = re.exec(text)) !== null) {
      // Check surrounding context (200 chars before and after)
      const contextStart = Math.max(0, m.index - 200);
      const contextEnd = Math.min(text.length, m.index + m[0].length + 200);
      const context = text.slice(contextStart, contextEnd);

      if (!TRIGGER_LANGUAGE.test(context)) {
        const headingLen =
          section.sourceSpan.text.length - section.bodyText.length;
        const absStart = section.sourceSpan.start + headingLen + m.index;

        findings.push({
          code: "CONTRACT_REMEDY_WITHOUT_TRIGGER",
          severity: "MED",
          severity_raw: 5,
          why: `Remedy language ("${m[0]}") in section "${section.title}" with no nearby breach or trigger condition.`,
          evidence: [context.trim().slice(0, 200)],
          tags: ["liability", "remedy"],
          occurrences: [
            {
              id: `remedy-no-trig-${section.id}-${m.index}`,
              start: absStart,
              end: absStart + m[0].length,
              text: m[0],
            },
          ],
          contractCategory: "liability",
        });
      }
    }
  }

  return findings;
}
