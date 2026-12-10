// app/lib/verify/lenses/contract/model/extractDefinitions.ts
// Deterministic definition extractor — no LLM calls.

import type { Section, Definition } from "../types";

/**
 * Detect definitions via patterns:
 * 1. "Term" means ...
 * 2. "Term" shall mean ...
 * 3. "Term" is defined as ...
 * 4. Parenthetical: (as defined in Section X)
 */
const QUOTED_DEF_PATTERN =
  /["\u201C]([^"\u201D]+)["\u201D]\s+(?:means|shall mean|is defined as)\s+([^.]+\.)/gi;

const PAREN_DEF_PATTERN =
  /["\u201C]([^"\u201D]+)["\u201D]\s*\(as defined in\s+([^)]+)\)/gi;

let defCounter = 0;

function resetCounter(): void {
  defCounter = 0;
}

export function extractDefinitions(sections: Section[]): Definition[] {
  resetCounter();
  const definitions: Definition[] = [];

  for (const section of sections) {
    const text = section.bodyText;
    if (!text) continue;

    // Pattern 1-3: "Term" means/shall mean/is defined as ...
    let m: RegExpExecArray | null;
    QUOTED_DEF_PATTERN.lastIndex = 0;
    while ((m = QUOTED_DEF_PATTERN.exec(text)) !== null) {
      const term = m[1].trim();
      const meaning = m[2].trim();
      const matchStart =
        section.sourceSpan.start + text.indexOf(m[0], m.index > 0 ? 0 : 0);
      // Compute offset within section sourceSpan
      const headingLen =
        section.sourceSpan.text.length - section.bodyText.length;
      const absStart = section.sourceSpan.start + headingLen + m.index;
      const absEnd = absStart + m[0].length;

      definitions.push({
        term,
        meaning,
        sectionRef: section.id,
        sourceSpan: {
          start: absStart,
          end: absEnd,
          text: m[0],
        },
      });
    }

    // Pattern 4: parenthetical definitions
    PAREN_DEF_PATTERN.lastIndex = 0;
    while ((m = PAREN_DEF_PATTERN.exec(text)) !== null) {
      const term = m[1].trim();
      const meaning = `as defined in ${m[2].trim()}`;
      const headingLen =
        section.sourceSpan.text.length - section.bodyText.length;
      const absStart = section.sourceSpan.start + headingLen + m.index;
      const absEnd = absStart + m[0].length;

      // Avoid duplicates
      if (definitions.some((d) => d.term === term)) continue;

      definitions.push({
        term,
        meaning,
        sectionRef: section.id,
        sourceSpan: {
          start: absStart,
          end: absEnd,
          text: m[0],
        },
      });
    }
  }

  return definitions;
}
