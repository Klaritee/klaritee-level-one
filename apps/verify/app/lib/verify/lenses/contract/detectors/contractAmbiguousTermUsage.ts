// CONTRACT_AMBIGUOUS_TERM_USAGE
// Scan all section body text for ambiguous terms not anchored to a definition.
// Flag each unique term once per section. Severity: LOW per instance.

import type { ContractModel, ContractFinding } from "../types";

const AMBIGUOUS_TERMS = [
  "reasonable",
  "commercially reasonable",
  "promptly",
  "best efforts",
  "material",
  "substantial",
];

export function detectAmbiguousTermUsage(
  model: ContractModel
): ContractFinding[] {
  const findings: ContractFinding[] = [];
  const definedTerms = new Set(
    model.definitions.map((d) => d.term.toLowerCase())
  );

  for (const section of model.sections) {
    const text = section.bodyText.toLowerCase();
    const foundInSection = new Set<string>();

    for (const term of AMBIGUOUS_TERMS) {
      // Skip if this term has a definition
      if (definedTerms.has(term)) continue;

      const idx = text.indexOf(term);
      if (idx < 0) continue;
      if (foundInSection.has(term)) continue;
      foundInSection.add(term);

      const headingLen =
        section.sourceSpan.text.length - section.bodyText.length;
      const absStart = section.sourceSpan.start + headingLen + idx;
      const absEnd = absStart + term.length;

      findings.push({
        code: "CONTRACT_AMBIGUOUS_TERM_USAGE",
        severity: "LOW",
        severity_raw: 3,
        why: `Ambiguous term "${term}" used in section "${section.title}" without a formal definition.`,
        evidence: [
          section.bodyText.slice(
            Math.max(0, idx - 40),
            Math.min(section.bodyText.length, idx + term.length + 40)
          ),
        ],
        tags: ["structural", "ambiguity"],
        occurrences: [
          {
            id: `ambig-${section.id}-${term.replace(/\s+/g, "-")}`,
            start: absStart,
            end: absEnd,
            text: term,
          },
        ],
        contractCategory: "structural",
      });
    }
  }

  return findings;
}
