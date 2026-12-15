// Crane & Shoree — presentation helpers (Wampler Layer 6).
//
// Presentation receives the ORDERED occurrence ledger and the source text. It
// highlights EXACT term spans by slicing the original text at the occurrence
// offsets. It never searches the document again, never reconstructs sentences,
// never alters the source, and never attaches severity.
//
// Grouping is a presentation-only projection: occurrences are grouped by termId
// for display while the underlying occurrence ledger is preserved intact.

import { CRANE_SHOREE_TERM_REGISTRY } from "../terms/registry";
import type { ContractTermCategory } from "../terms/categories";
import type {
  ContractTermEntry,
  ContractTermOccurrence,
} from "../terms/types";

// Local, dependency-free reading-order comparator. Duplicated (kept tiny) so
// the presentation layer stays free of the matcher's node:crypto dependency and
// can run safely in the browser. Mirrors matching/matchTerms::compareReadingOrder.
const compareReadingOrder = (a: ContractTermOccurrence, b: ContractTermOccurrence): number =>
  a.startOffset - b.startOffset ||
  b.endOffset - a.endOffset ||
  a.matchPriority - b.matchPriority ||
  a.termId.localeCompare(b.termId) ||
  a.aliasId.localeCompare(b.aliasId) ||
  a.occurrenceId.localeCompare(b.occurrenceId);

// Within-group occurrence order: startOffset asc, endOffset desc, occurrenceId asc.
const compareWithinGroup = (a: ContractTermOccurrence, b: ContractTermOccurrence): number =>
  a.startOffset - b.startOffset ||
  b.endOffset - a.endOffset ||
  a.occurrenceId.localeCompare(b.occurrenceId);

// ── Highlight segments ──────────────────────────────────────────────────────

export type TermHighlightSegment = {
  text: string;
  occurrenceId: string | null; // null for plain (non-highlighted) text
  termId: string | null; // null for plain text
};

export type TermHighlightKind = "plain" | "recognized" | "selected" | "active";

// Singular/plural occurrence-count copy for the grouped term row.
export const occurrenceCountLabel = (count: number): string =>
  `${count} occurrence${count === 1 ? "" : "s"}`;

/**
 * Classify a segment for styling. The active occurrence wins, then any
 * occurrence of the selected term, then any other recognized term.
 * Pure and testable — the client maps the kind to a CSS class.
 */
export function highlightKind(
  segment: TermHighlightSegment,
  selectedTermId: string | null,
  activeOccurrenceId: string | null,
): TermHighlightKind {
  if (segment.occurrenceId === null) return "plain";
  if (activeOccurrenceId !== null && segment.occurrenceId === activeOccurrenceId) return "active";
  if (selectedTermId !== null && segment.termId === selectedTermId) return "selected";
  return "recognized";
}

/**
 * Partition the entire source text into exact slices, tagging recognized terms.
 * Concatenating segment.text reproduces sourceText exactly.
 *
 * The visible layer is a non-overlapping projection chosen by reading order
 * (longest phrase first at a shared start). This is a DISPLAY choice only — the
 * occurrence ledger passed in is never mutated.
 */
export function buildTermHighlights(
  sourceText: string,
  occurrences: readonly ContractTermOccurrence[],
): readonly TermHighlightSegment[] {
  const ordered = [...occurrences].sort(compareReadingOrder);

  const visible: ContractTermOccurrence[] = [];
  let cursor = 0;
  for (const occurrence of ordered) {
    if (occurrence.startOffset < cursor) continue; // overlaps an already-shown term
    if (occurrence.startOffset < 0 || occurrence.endOffset > sourceText.length) continue;
    if (sourceText.slice(occurrence.startOffset, occurrence.endOffset) !== occurrence.matchedText) continue;
    visible.push(occurrence);
    cursor = occurrence.endOffset;
  }

  if (visible.length === 0) {
    return sourceText.length > 0 ? [{ text: sourceText, occurrenceId: null, termId: null }] : [];
  }

  const segments: TermHighlightSegment[] = [];
  let position = 0;
  for (const occurrence of visible) {
    if (occurrence.startOffset > position) {
      segments.push({ text: sourceText.slice(position, occurrence.startOffset), occurrenceId: null, termId: null });
    }
    segments.push({
      text: sourceText.slice(occurrence.startOffset, occurrence.endOffset),
      occurrenceId: occurrence.occurrenceId,
      termId: occurrence.termId,
    });
    position = occurrence.endOffset;
  }
  if (position < sourceText.length) {
    segments.push({ text: sourceText.slice(position), occurrenceId: null, termId: null });
  }
  return segments;
}

// ── Grouped term view ───────────────────────────────────────────────────────

export type ContractTermGroup = {
  termId: string;
  canonicalTerm: string;
  category: ContractTermCategory;
  occurrenceCount: number;
  firstStartOffset: number;
  occurrences: readonly ContractTermOccurrence[];
  technicalDefinition: string;
  plainDefinition: string;
  whyItMatters: string;
  inspectNearby: readonly string[];
};

/**
 * Group the occurrence ledger by termId for display, preserving every
 * occurrence. Definition content is joined from the registry by termId (never
 * inferred from matched text). Groups are ordered by first appearance in the
 * document: firstStartOffset asc, then canonicalTerm asc, then termId asc.
 */
export function buildTermGroups(
  occurrences: readonly ContractTermOccurrence[],
  entries: readonly ContractTermEntry[] = CRANE_SHOREE_TERM_REGISTRY,
): readonly ContractTermGroup[] {
  const byTermId = new Map<string, ContractTermOccurrence[]>();
  for (const occurrence of occurrences) {
    const bucket = byTermId.get(occurrence.termId);
    if (bucket) bucket.push(occurrence);
    else byTermId.set(occurrence.termId, [occurrence]);
  }

  const entryById = new Map(entries.map((entry) => [entry.termId, entry]));

  const groups: ContractTermGroup[] = [...byTermId.entries()].map(([termId, bucket]) => {
    const sorted = [...bucket].sort(compareWithinGroup);
    const entry = entryById.get(termId);
    return {
      termId,
      canonicalTerm: sorted[0].canonicalTerm,
      category: sorted[0].category,
      occurrenceCount: sorted.length,
      firstStartOffset: sorted[0].startOffset,
      occurrences: sorted,
      technicalDefinition: entry?.technicalDefinition ?? "",
      plainDefinition: entry?.plainDefinition ?? "",
      whyItMatters: entry?.whyItMatters ?? "",
      inspectNearby: entry?.inspectNearby ?? [],
    };
  });

  return groups.sort(
    (a, b) =>
      a.firstStartOffset - b.firstStartOffset ||
      a.canonicalTerm.localeCompare(b.canonicalTerm) ||
      a.termId.localeCompare(b.termId),
  );
}

// ── Flat term list (retained for the server action's result shape) ──────────

export type TermListItem = {
  occurrenceId: string;
  termId: string;
  canonicalTerm: string;
  matchedText: string;
  category: ContractTermOccurrence["category"];
  startOffset: number;
  endOffset: number;
  technicalDefinition: string;
  plainDefinition: string;
  whyItMatters: string;
  inspectNearby: readonly string[];
};

export function buildTermListItems(
  occurrences: readonly ContractTermOccurrence[],
  entries: readonly ContractTermEntry[] = CRANE_SHOREE_TERM_REGISTRY,
): readonly TermListItem[] {
  const byTermId = new Map(entries.map((entry) => [entry.termId, entry]));
  return [...occurrences].sort(compareReadingOrder).map((occurrence) => {
    const entry = byTermId.get(occurrence.termId);
    return {
      occurrenceId: occurrence.occurrenceId,
      termId: occurrence.termId,
      canonicalTerm: occurrence.canonicalTerm,
      matchedText: occurrence.matchedText,
      category: occurrence.category,
      startOffset: occurrence.startOffset,
      endOffset: occurrence.endOffset,
      technicalDefinition: entry?.technicalDefinition ?? "",
      plainDefinition: entry?.plainDefinition ?? "",
      whyItMatters: entry?.whyItMatters ?? "",
      inspectNearby: entry?.inspectNearby ?? [],
    };
  });
}
