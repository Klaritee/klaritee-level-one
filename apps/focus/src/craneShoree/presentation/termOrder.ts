// Crane & Shoree — authoritative term order (Wampler Layer 6).
//
// The one definition of how recognized terms are ordered for display and for
// every projection of the occurrence ledger by term. buildTermGroups() uses it
// for the grouped term view, the Focus API and the report. The MCP term index
// uses it to build its compact index directly from the ledger, without
// building groups.
//
// Dependency-free so the presentation layer can run in the browser. It never
// changes, filters or re-derives an occurrence. It only orders and counts.

import type { ContractTermCategory } from "../terms/categories";
import type { ContractTermOccurrence } from "../terms/types";

/** The fields that decide a term's position. */
export type TermOrderKey = {
  readonly termId: string;
  readonly canonicalTerm: string;
  readonly firstStartOffset: number;
};

/** One recognized term, summarized from the ledger. */
export type TermIndexEntry = {
  termId: string;
  canonicalTerm: string;
  category: ContractTermCategory;
  occurrenceCount: number;
  firstStartOffset: number;
};

/**
 * Order of occurrences within one term: startOffset ascending, then endOffset
 * descending, then occurrenceId ascending. The first occurrence in this order
 * supplies a term's canonicalTerm, category and firstStartOffset.
 */
export const compareOccurrencesWithinTerm = (a: ContractTermOccurrence, b: ContractTermOccurrence): number =>
  a.startOffset - b.startOffset ||
  b.endOffset - a.endOffset ||
  a.occurrenceId.localeCompare(b.occurrenceId);

/**
 * Order of terms by first appearance in the document: firstStartOffset
 * ascending, then canonicalTerm ascending, then termId ascending.
 */
export const compareTermOrder = (a: TermOrderKey, b: TermOrderKey): number =>
  a.firstStartOffset - b.firstStartOffset ||
  a.canonicalTerm.localeCompare(b.canonicalTerm) ||
  a.termId.localeCompare(b.termId);

/**
 * One entry per recognized term, in authoritative term order, built in one pass
 * over the ledger. Each entry takes its canonicalTerm, category and
 * firstStartOffset from the term's first occurrence under
 * compareOccurrencesWithinTerm, exactly as buildTermGroups() does. No
 * occurrence is copied or grouped.
 */
export function buildTermIndex(occurrences: readonly ContractTermOccurrence[]): TermIndexEntry[] {
  const firstByTermId = new Map<string, ContractTermOccurrence>();
  const countByTermId = new Map<string, number>();
  for (const occurrence of occurrences) {
    const first = firstByTermId.get(occurrence.termId);
    if (first === undefined || compareOccurrencesWithinTerm(occurrence, first) < 0) {
      firstByTermId.set(occurrence.termId, occurrence);
    }
    countByTermId.set(occurrence.termId, (countByTermId.get(occurrence.termId) ?? 0) + 1);
  }

  const entries: TermIndexEntry[] = [...firstByTermId.entries()].map(([termId, first]) => ({
    termId,
    canonicalTerm: first.canonicalTerm,
    category: first.category,
    occurrenceCount: countByTermId.get(termId) ?? 0,
    firstStartOffset: first.startOffset,
  }));
  return entries.sort(compareTermOrder);
}
