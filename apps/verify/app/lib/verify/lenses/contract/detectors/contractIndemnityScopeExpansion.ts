// CONTRACT_INDEMNITY_SCOPE_EXPANSION
// Find indemnity obligations containing broad language without limiting language.

import type { ContractModel, ContractFinding } from "../types";

const BROAD_LANGUAGE =
  /\b(any\s+and\s+all|arising\s+out\s+of\s+or\s+relating\s+to|in\s+connection\s+with|whether\s+or\s+not|howsoever\s+arising)\b/i;

const LIMITING_LANGUAGE =
  /\b(limited\s+to|not\s+to\s+exceed|cap(?:ped)?|subject\s+to\s+(?:the|a)\s+(?:cap|limit)|except\s+(?:for|to\s+the\s+extent)|excluding)\b/i;

export function detectIndemnityScopeExpansion(
  model: ContractModel
): ContractFinding[] {
  const findings: ContractFinding[] = [];

  const indemnityObls = model.obligations.filter((o) =>
    /indemnif/i.test(o.description)
  );

  for (const obl of indemnityObls) {
    const text = obl.description;
    if (!BROAD_LANGUAGE.test(text)) continue;

    const hasLimit = LIMITING_LANGUAGE.test(text);
    // Check if uncapped
    const hasCap = model.economics.some((e) => e.type === "cap");
    const isUncappedAndBroad = !hasLimit && !hasCap;

    findings.push({
      code: "CONTRACT_INDEMNITY_SCOPE_EXPANSION",
      severity: isUncappedAndBroad ? "CRITICAL" : "HIGH",
      severity_raw: isUncappedAndBroad ? 9 : 7,
      why: `Indemnity obligation for "${obl.obligor}" uses broad scope language ("${text.match(BROAD_LANGUAGE)?.[0]}")${isUncappedAndBroad ? " and is uncapped" : ""}.`,
      evidence: [text],
      tags: ["liability", "indemnity"],
      occurrences: [
        {
          id: `indem-scope-exp-${obl.id}`,
          start: obl.sourceSpan.start,
          end: obl.sourceSpan.end,
          text: obl.sourceSpan.text,
        },
      ],
      contractCategory: "liability",
    });
  }

  return findings;
}
