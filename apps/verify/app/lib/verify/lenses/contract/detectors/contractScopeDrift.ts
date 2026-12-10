// CONTRACT_SCOPE_DRIFT
// Find the primary scope definition (Services, Work, Deliverables).
// Scan for usage in materially broader or narrower context.

import type { ContractModel, ContractFinding } from "../types";

const SCOPE_TERMS = [
  "services",
  "work",
  "deliverables",
  "scope",
  "project",
];

const EXPANSION_INDICATORS =
  /\b(including\s+but\s+not\s+limited\s+to|and\s+any\s+other|additional\s+(?:services|work|deliverables)|expanded|extended\s+(?:scope|services)|all\s+related|and\s+related)\b/i;

const AMENDMENT_LANGUAGE =
  /\b(change\s+order|amendment|modification|mutual\s+(?:written\s+)?consent|addendum)\b/i;

export function detectScopeDrift(model: ContractModel): ContractFinding[] {
  const findings: ContractFinding[] = [];

  // Find primary scope definition
  const scopeDef = model.definitions.find((d) =>
    SCOPE_TERMS.some((t) => d.term.toLowerCase().includes(t))
  );

  const scopeTerm = scopeDef
    ? scopeDef.term.toLowerCase()
    : SCOPE_TERMS.find((t) =>
        model.sections.some((s) => s.bodyText.toLowerCase().includes(t))
      );

  if (!scopeTerm) return [];

  const defSectionId = scopeDef?.sectionRef || null;

  for (const section of model.sections) {
    if (section.id === defSectionId) continue;
    const text = section.bodyText;
    if (!text.toLowerCase().includes(scopeTerm)) continue;

    if (EXPANSION_INDICATORS.test(text) && !AMENDMENT_LANGUAGE.test(text)) {
      const idx = text.toLowerCase().indexOf(scopeTerm);
      const headingLen =
        section.sourceSpan.text.length - section.bodyText.length;
      const absStart = section.sourceSpan.start + headingLen + idx;

      findings.push({
        code: "CONTRACT_SCOPE_DRIFT",
        severity: "HIGH",
        severity_raw: 7,
        why: `Scope expansion detected in section "${section.title}" — "${scopeTerm}" used with broadening language without amendment mechanism.`,
        evidence: [
          text.slice(
            Math.max(0, idx - 60),
            Math.min(text.length, idx + 100)
          ),
        ],
        tags: ["structural", "scope"],
        occurrences: [
          {
            id: `scope-drift-${section.id}`,
            start: absStart,
            end: absStart + scopeTerm.length,
            text: text.slice(
              Math.max(0, idx - 30),
              Math.min(text.length, idx + scopeTerm.length + 30)
            ),
          },
        ],
        contractCategory: "structural",
      });
    }
  }

  return findings;
}
