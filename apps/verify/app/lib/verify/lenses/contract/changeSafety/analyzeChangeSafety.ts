// app/lib/verify/lenses/contract/changeSafety/analyzeChangeSafety.ts
// Determines what is affected when a specific section is edited.

import type {
  ContractModel,
  Section,
  ContractCategory,
} from "../types";
import { ACTIVE_CONTRACT_DETECTORS } from "../detectors/registry";

export type AffectedSection = {
  section: Section;
  relationshipType:
    | "references-changed"
    | "changed-references"
    | "shared-definition"
    | "shared-party";
  explanation: string;
};

export type ChangeSafetyReport = {
  changedSection: Section;
  affectedSections: AffectedSection[];
  affectedDetectors: string[];
  riskLevel: "low" | "med" | "high";
  warning: string;
};

export function analyzeChangeSafety(
  model: ContractModel,
  changedSectionIndex: number
): ChangeSafetyReport {
  const changedSection = model.sections[changedSectionIndex];
  if (!changedSection) {
    return {
      changedSection: model.sections[0] || {
        id: "unknown",
        number: "0",
        title: "Unknown",
        level: 1,
        parentId: null,
        bodyText: "",
        sourceSpan: { start: 0, end: 0, text: "" },
      },
      affectedSections: [],
      affectedDetectors: [],
      riskLevel: "low",
      warning: "Section index out of range.",
    };
  }

  const affected: AffectedSection[] = [];
  const affectedSectionIds = new Set<string>();

  // 1. Sections that reference the changed section (references-changed)
  for (const ref of model.crossReferences) {
    if (ref.toSectionId === changedSection.id && ref.fromSectionId !== changedSection.id) {
      if (!affectedSectionIds.has(ref.fromSectionId)) {
        const sec = model.sections.find((s) => s.id === ref.fromSectionId);
        if (sec) {
          affectedSectionIds.add(ref.fromSectionId);
          affected.push({
            section: sec,
            relationshipType: "references-changed",
            explanation: `References the changed section via "${ref.referenceText}"`,
          });
        }
      }
    }
  }

  // 2. Sections the changed section references (changed-references)
  for (const ref of model.crossReferences) {
    if (ref.fromSectionId === changedSection.id && ref.toSectionId !== changedSection.id) {
      if (!affectedSectionIds.has(ref.toSectionId)) {
        const sec = model.sections.find((s) => s.id === ref.toSectionId);
        if (sec) {
          affectedSectionIds.add(ref.toSectionId);
          affected.push({
            section: sec,
            relationshipType: "changed-references",
            explanation: `Referenced by the changed section via "${ref.referenceText}"`,
          });
        }
      }
    }
  }

  // 3. Sections sharing definitions defined in the changed section
  const defsInChanged = model.definitions.filter(
    (d) => d.sectionRef === changedSection.id
  );
  for (const def of defsInChanged) {
    const termLower = def.term.toLowerCase();
    for (const section of model.sections) {
      if (section.id === changedSection.id) continue;
      if (affectedSectionIds.has(section.id)) continue;
      if (section.bodyText.toLowerCase().includes(termLower)) {
        affectedSectionIds.add(section.id);
        affected.push({
          section,
          relationshipType: "shared-definition",
          explanation: `Uses the term "${def.term}" which is defined in the changed section`,
        });
      }
    }
  }

  // 4. Sections sharing parties mentioned in the changed section
  const partiesInChanged = model.parties.filter((p) =>
    changedSection.bodyText
      .toLowerCase()
      .includes(p.name.toLowerCase())
  );
  for (const party of partiesInChanged) {
    for (const section of model.sections) {
      if (section.id === changedSection.id) continue;
      if (affectedSectionIds.has(section.id)) continue;
      if (
        section.bodyText.toLowerCase().includes(party.name.toLowerCase())
      ) {
        affectedSectionIds.add(section.id);
        affected.push({
          section,
          relationshipType: "shared-party",
          explanation: `References the same party "${party.name}" as the changed section`,
        });
      }
    }
  }

  // Determine affected detectors
  // Any detector whose category matches findings in the changed section's span
  const changedCategories = new Set<ContractCategory>();
  // Infer from section content what categories are relevant
  const bodyLower = changedSection.bodyText.toLowerCase();
  if (/\b(defin|term|mean|scope)\b/.test(bodyLower))
    changedCategories.add("structural");
  if (/\b(shall|must|oblig|deliver|provide|perform)\b/.test(bodyLower))
    changedCategories.add("obligation");
  if (/\b(liab|indemn|cap|warrant|disclaim)\b/.test(bodyLower))
    changedCategories.add("liability");
  if (/\b(pay|fee|price|cost|amount|credit|penalty)\b/.test(bodyLower))
    changedCategories.add("economic");
  if (/\b(term|renew|notice|deadline|expir|duration)\b/.test(bodyLower))
    changedCategories.add("temporal");

  // If definitions section, structural and all related
  if (defsInChanged.length > 0) changedCategories.add("structural");

  // Always include structural if cross-refs are involved
  if (
    model.crossReferences.some(
      (r) =>
        r.fromSectionId === changedSection.id ||
        r.toSectionId === changedSection.id
    )
  ) {
    changedCategories.add("structural");
  }

  const affectedDetectors = ACTIVE_CONTRACT_DETECTORS.filter(
    (d) => changedCategories.has(d.category) || d.category === "super"
  ).map((d) => d.reasonCode);

  // Risk level
  const riskLevel: "low" | "med" | "high" =
    affected.length >= 4 ? "high" : affected.length >= 2 ? "med" : "low";

  // Warning
  const warning =
    affected.length === 0
      ? `Section "${changedSection.title}" has no detected dependencies. Changes are low risk.`
      : `Changing section "${changedSection.title}" affects ${affected.length} other section(s). ${
          riskLevel === "high"
            ? "High impact — review all affected sections carefully."
            : riskLevel === "med"
              ? "Moderate impact — check affected sections for consistency."
              : "Low impact — minor dependency detected."
        } ${affectedDetectors.length} detector(s) should be rerun.`;

  return {
    changedSection,
    affectedSections: affected,
    affectedDetectors,
    riskLevel,
    warning,
  };
}
