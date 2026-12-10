// CONTRACT_SCOPE_EXPANSION_LOOP (Super)
// Language permitting one party to modify services/standards without consent.
// No limit on frequency = CRITICAL.

import type { ContractModel, ContractFinding } from "../types";

const MODIFY_UNILATERAL =
  /\b(may\s+(?:modify|change|alter|update|revise)\s+(?:the\s+)?(?:services?|standards?|requirements?|specifications?|scope)|reserves?\s+the\s+right\s+to\s+(?:modify|change|alter))\b/i;

const CONSENT_LANGUAGE =
  /\b(mutual\s+(?:written\s+)?consent|prior\s+(?:written\s+)?approval|written\s+agreement|agree\s+in\s+writing)\b/i;

const FREQUENCY_LIMIT =
  /\b(once\s+per|annually|no\s+more\s+than|limited\s+to\s+\d|not\s+more\s+than)\b/i;

export function detectScopeExpansionLoop(model: ContractModel): ContractFinding[] {
  for (const section of model.sections) {
    const text = section.bodyText;
    if (!text) continue;

    if (!MODIFY_UNILATERAL.test(text)) continue;
    if (CONSENT_LANGUAGE.test(text)) continue;

    const noFrequencyLimit = !FREQUENCY_LIMIT.test(text);
    const idx = text.search(MODIFY_UNILATERAL);
    const headingLen = section.sourceSpan.text.length - section.bodyText.length;
    const absStart = section.sourceSpan.start + headingLen + Math.max(0, idx);

    return [{
      code: "CONTRACT_SCOPE_EXPANSION_LOOP",
      severity: noFrequencyLimit ? "CRITICAL" : "HIGH",
      severity_raw: noFrequencyLimit ? 9 : 7,
      why: `Unilateral scope modification permitted without consent${noFrequencyLimit ? " and with no limit on frequency" : ""}.`,
      evidence: [text.slice(Math.max(0, idx - 20), Math.min(text.length, idx + 120))],
      tags: ["super", "structural", "scope"],
      occurrences: [{
        id: `scope-loop-${section.id}`,
        start: absStart,
        end: absStart + 60,
        text: text.slice(idx, Math.min(text.length, idx + 80)).trim(),
      }],
      contractCategory: "super",
    }];
  }

  return [];
}
