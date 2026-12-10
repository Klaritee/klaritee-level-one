// app/lib/verify/lenses/contract/model/extractReferences.ts
// Deterministic cross-reference extractor — no LLM calls.

import type { Section, CrossReference } from "../types";

const REFERENCE_PATTERN =
  /\b(Section\s+\d+(?:\.\d+)*|Article\s+(?:[IVXLCDM]+|\d+)|Schedule\s+[A-Z]|Exhibit\s+[A-Z]|Annex\s+\d+|Appendix\s+[A-Z])\b/gi;

const VAGUE_REFERENCE =
  /\b(as\s+defined\s+herein|as\s+set\s+forth\s+above|as\s+described\s+below|as\s+referenced\s+herein)\b/gi;

function normalizeTarget(ref: string): string {
  return ref.trim().replace(/\s+/g, " ");
}

function findMatchingSection(
  target: string,
  sections: Section[]
): string | null {
  const normalized = target.toLowerCase().replace(/\s+/g, " ");

  for (const section of sections) {
    // Match by number
    const sectionNum = section.number.toLowerCase().replace(/\s+/g, " ");
    if (sectionNum && normalized.includes(sectionNum)) return section.id;

    // Match by title
    const sectionTitle = section.title.toLowerCase().replace(/\s+/g, " ");
    if (sectionTitle && normalized.includes(sectionTitle)) return section.id;
  }

  return null;
}

export function extractReferences(
  raw: string,
  sections: Section[]
): CrossReference[] {
  const refs: CrossReference[] = [];

  // Determine which section each character position belongs to
  function findSectionAt(pos: number): string {
    for (let i = sections.length - 1; i >= 0; i--) {
      if (pos >= sections[i].sourceSpan.start) return sections[i].id;
    }
    return sections.length > 0 ? sections[0].id : "unknown";
  }

  // Specific references: Section X, Article Y, Schedule A, etc.
  REFERENCE_PATTERN.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = REFERENCE_PATTERN.exec(raw)) !== null) {
    const target = normalizeTarget(m[1]);
    const fromSectionId = findSectionAt(m.index);

    // Don't flag self-references (heading line referencing itself)
    const matchedSection = findMatchingSection(target, sections);
    if (matchedSection === fromSectionId) continue;

    const isResolved = matchedSection !== null;

    refs.push({
      fromSectionId,
      toSectionId: matchedSection || "",
      toTarget: target,
      referenceText: m[0],
      isValid: isResolved,
      isResolved,
      sourceSpan: {
        start: m.index,
        end: m.index + m[0].length,
        text: m[0],
      },
    });
  }

  // Vague references
  VAGUE_REFERENCE.lastIndex = 0;
  while ((m = VAGUE_REFERENCE.exec(raw)) !== null) {
    const fromSectionId = findSectionAt(m.index);

    refs.push({
      fromSectionId,
      toSectionId: "",
      toTarget: m[1].trim(),
      referenceText: m[0],
      isValid: null,
      isResolved: false,
      sourceSpan: {
        start: m.index,
        end: m.index + m[0].length,
        text: m[0],
      },
    });
  }

  return refs;
}
