// engine/utils/segmenter.ts
// Deterministic document segmenter for section-level co-location
// Used by extractors and linker — does NOT modify engine output

export type DocumentSection = {
  id: number;
  text: string;
  startOffset: number;
  endOffset: number;
};

/**
 * Segment document into logical sections.
 * Strategy: split on double newlines, heading patterns, or numbered sections.
 * Each section gets a stable numeric ID for co-location linking.
 */
export function segmentDocument(text: string): DocumentSection[] {
  // Split on double newlines (most common section boundary in memos/briefs)
  const rawParts = text.split(/\n\s*\n/);
  const sections: DocumentSection[] = [];
  let offset = 0;

  for (let i = 0; i < rawParts.length; i++) {
    const raw = rawParts[i];
    // Find actual position in original text
    const startOffset = text.indexOf(raw, offset);
    const trimmed = raw.trim();

    if (trimmed.length === 0) {
      offset = startOffset + raw.length;
      continue;
    }

    sections.push({
      id: sections.length,
      text: trimmed,
      startOffset,
      endOffset: startOffset + raw.length,
    });

    offset = startOffset + raw.length;
  }

  // If no splits found (single block of text), treat whole text as one section
  if (sections.length === 0) {
    sections.push({
      id: 0,
      text: text.trim(),
      startOffset: 0,
      endOffset: text.length,
    });
  }

  return sections;
}

/**
 * Find which section a character offset falls in.
 */
export function sectionForOffset(
  sections: DocumentSection[],
  offset: number
): number {
  for (const section of sections) {
    if (offset >= section.startOffset && offset < section.endOffset) {
      return section.id;
    }
  }
  // Default to nearest section
  return sections.length > 0 ? sections[sections.length - 1].id : 0;
}