// app/lib/verify/lenses/contract/model/extractSections.ts
// Deterministic section parser — no LLM calls.

import type { Section, SourceSpan } from "../types";

/**
 * Regex patterns for section headings:
 * 1. Numbered: "1.", "1.1", "1.1.1", "2.3.4."
 * 2. ARTICLE headings: "ARTICLE I", "ARTICLE 3"
 * 3. SECTION headings: "SECTION 4", "Section 4.2"
 * 4. ALL-CAPS lines (min 3 words, no lowercase)
 */
const HEADING_PATTERNS = [
  // "ARTICLE I" / "ARTICLE 3" / "ARTICLE IV."
  /^(ARTICLE\s+(?:[IVXLCDM]+|\d+))\.?\s*(.*)/,
  // "SECTION 4" / "Section 4.2"
  /^(SECTION\s+\d+(?:\.\d+)*)\.?\s*(.*)/i,
  // Numbered: "1.", "1.1", "1.1.1." optionally followed by title
  /^(\d+(?:\.\d+)*)\.?\s+(.*)/,
  // ALL-CAPS line (at least 3 consecutive uppercase words, no lowercase letters)
  /^([A-Z][A-Z\s,;&-]{4,})$/,
];

function inferLevel(number: string): number {
  if (/^ARTICLE/i.test(number)) return 1;
  if (/^SECTION/i.test(number)) return 2;
  const dots = number.split(".").filter(Boolean).length;
  return Math.min(dots, 4);
}

function normalizeNumber(raw: string): string {
  return raw.replace(/\.$/, "").trim();
}

type RawHeading = {
  index: number;
  number: string;
  title: string;
  lineStart: number;
};

export function extractSections(raw: string): Section[] {
  const lines = raw.split("\n");
  const headings: RawHeading[] = [];

  let charOffset = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) {
      charOffset += lines[i].length + 1;
      continue;
    }

    for (const pattern of HEADING_PATTERNS) {
      const m = line.match(pattern);
      if (m) {
        // ALL-CAPS pattern: number = "", title = matched text
        if (pattern === HEADING_PATTERNS[3]) {
          // Skip short all-caps (likely just a word, not a heading)
          const words = m[1].trim().split(/\s+/);
          if (words.length < 2) break;
          headings.push({
            index: headings.length,
            number: `CAPS-${headings.length + 1}`,
            title: m[1].trim(),
            lineStart: charOffset,
          });
        } else {
          headings.push({
            index: headings.length,
            number: normalizeNumber(m[1]),
            title: m[2]?.trim() || "",
            lineStart: charOffset,
          });
        }
        break;
      }
    }
    charOffset += lines[i].length + 1;
  }

  // Fallback: no headings detected → one section covering the full document
  if (headings.length === 0) {
    const span: SourceSpan = { start: 0, end: raw.length, text: raw };
    return [
      {
        id: "section-1",
        number: "",
        title: "(Full Document)",
        level: 1,
        parentId: null,
        bodyText: raw,
        sourceSpan: span,
      },
    ];
  }

  const sections: Section[] = [];

  for (let i = 0; i < headings.length; i++) {
    const h = headings[i];
    const start = h.lineStart;
    const end =
      i + 1 < headings.length ? headings[i + 1].lineStart : raw.length;
    const sectionText = raw.slice(start, end);

    // Body text = everything after the heading line
    const firstNewline = sectionText.indexOf("\n");
    const bodyText =
      firstNewline >= 0 ? sectionText.slice(firstNewline + 1).trim() : "";

    const level = inferLevel(h.number);
    const id = `section-${i + 1}`;

    // Simple parent resolution: find most recent section with lower level
    let parentId: string | null = null;
    for (let j = sections.length - 1; j >= 0; j--) {
      if (sections[j].level < level) {
        parentId = sections[j].id;
        break;
      }
    }

    sections.push({
      id,
      number: h.number,
      title: h.title,
      level,
      parentId,
      bodyText,
      sourceSpan: { start, end, text: sectionText.trim() },
    });
  }

  return sections;
}
