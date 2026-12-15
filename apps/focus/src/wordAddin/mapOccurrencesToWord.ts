// Word-side occurrence mapping — the task-pane counterpart to the browser
// extension's content-script mapping layer.
//
// The engine addresses every occurrence by UTF-16 offsets into the exact text
// it analyzed. The browser extension can honour those offsets directly because
// the DOM exposes text nodes, so an offset resolves to a Range. Word's
// JavaScript API has no equivalent primitive: there is no "range at character
// offset". The only way to address a span is Body.search, which returns every
// literal match in document order.
//
// So a Word address is a (searchKey, ordinal) pair: which text to search for,
// and which of the returned matches is the one the engine meant. That is what
// makes a repeated phrase resolve to the correct occurrence instead of always
// the first one.
//
// Pure and dependency-free: no Office.js, no DOM, no engine imports. The task
// pane performs the Word I/O; this module only decides what to ask Word for.

// Word's Body.search cannot match across a paragraph mark, rejects strings
// longer than 255 characters, and treats "^" as an escape introducer even when
// wildcard matching is switched off.
const MAX_SEARCH_LENGTH = 255;
const UNSEARCHABLE_CODE_POINTS = new Set([
  0x0a, // line feed
  0x0b, // vertical tab
  0x0c, // form feed
  0x0d, // carriage return — Word's paragraph mark in body text
  0x2028, // line separator
  0x2029, // paragraph separator
  0x5e, // "^" — Word's escape introducer, special even with wildcards off
]);

/**
 * The subset of an engine occurrence this layer needs. ContractTermOccurrence
 * satisfies it structurally, so the mapping layer stays decoupled from the
 * engine's types while still accepting them unchanged.
 */
export type MappableOccurrence = {
  occurrenceId: string;
  matchedText: string;
  startOffset: number;
  endOffset: number;
};

/** Where one occurrence lives in Word's search results. */
export type OccurrenceAddress = {
  occurrenceId: string;
  /** The literal string to pass to Body.search. */
  searchKey: string;
  /** Index into that search's results, in document order. */
  ordinal: number;
};

export type OccurrenceMappingPlan = {
  /** Unique strings to search for — one Word search each, not one per occurrence. */
  searchKeys: readonly string[];
  addresses: readonly OccurrenceAddress[];
  /** Occurrences that cannot be addressed in Word, reported rather than guessed at. */
  unmappedOccurrenceIds: readonly string[];
  /**
   * How many matches each search is expected to return. If Word returns a
   * different number the document does not correspond to the analyzed text and
   * the ordinals for that key are meaningless, so the caller drops them.
   */
  expectedMatchCounts: Readonly<Record<string, number>>;
};

function isSearchable(text: string): boolean {
  if (text.length === 0 || text.length > MAX_SEARCH_LENGTH) return false;

  for (let index = 0; index < text.length; index += 1) {
    if (UNSEARCHABLE_CODE_POINTS.has(text.charCodeAt(index))) return false;
  }

  return true;
}

function matchesAt(haystack: string, needle: string, index: number): boolean {
  for (let offset = 0; offset < needle.length; offset += 1) {
    const left = haystack[index + offset];
    const right = needle[offset];
    if (left === right) continue;
    if (left.toLowerCase() !== right.toLowerCase()) return false;
  }
  return true;
}

/**
 * Every non-overlapping, case-insensitive match of `needle`, left to right —
 * the same set, in the same order, that Word's Body.search produces with
 * matchCase off. Advancing past each match (rather than by one character) is
 * what makes the ordinals line up with Word's.
 */
export function findMatchIndices(
  haystack: string,
  needle: string,
): readonly number[] {
  const indices: number[] = [];
  if (!needle || needle.length > haystack.length) return indices;

  const lowerHaystack = haystack.toLowerCase();
  const lowerNeedle = needle.toLowerCase();

  // A handful of code points change length when lowercased (U+0130 among
  // them), which would desynchronise every index after them. Take the fast
  // path only when case folding preserved length, which is the case for
  // effectively all contract text.
  if (
    lowerHaystack.length === haystack.length &&
    lowerNeedle.length === needle.length
  ) {
    let from = 0;
    for (;;) {
      const at = lowerHaystack.indexOf(lowerNeedle, from);
      if (at === -1) break;
      indices.push(at);
      from = at + lowerNeedle.length;
    }
    return indices;
  }

  for (let index = 0; index + needle.length <= haystack.length; ) {
    if (matchesAt(haystack, needle, index)) {
      indices.push(index);
      index += needle.length;
    } else {
      index += 1;
    }
  }

  return indices;
}

/**
 * Turn the engine's occurrence ledger into a batched plan of Word searches.
 *
 * An occurrence is only addressed if the source text actually reads as the
 * matched text at its recorded offsets — the same verification the extension
 * performs before building a Range. Anything that fails is reported as
 * unmapped rather than approximated.
 */
export function buildOccurrenceMappingPlan(
  sourceText: string,
  occurrences: readonly MappableOccurrence[],
): OccurrenceMappingPlan {
  const searchKeys: string[] = [];
  const addresses: OccurrenceAddress[] = [];
  const unmappedOccurrenceIds: string[] = [];
  const expectedMatchCounts: Record<string, number> = {};

  const searchKeyByFoldedText = new Map<string, string>();
  const indicesBySearchKey = new Map<string, readonly number[]>();

  for (const occurrence of occurrences) {
    const { occurrenceId, matchedText, startOffset, endOffset } = occurrence;

    const addressable =
      Number.isInteger(startOffset) &&
      Number.isInteger(endOffset) &&
      startOffset >= 0 &&
      endOffset > startOffset &&
      endOffset <= sourceText.length &&
      sourceText.slice(startOffset, endOffset) === matchedText &&
      isSearchable(matchedText);

    if (!addressable) {
      unmappedOccurrenceIds.push(occurrenceId);
      continue;
    }

    const foldedText = matchedText.toLowerCase();
    let searchKey = searchKeyByFoldedText.get(foldedText);

    if (searchKey === undefined) {
      searchKey = matchedText;
      searchKeyByFoldedText.set(foldedText, searchKey);
      searchKeys.push(searchKey);

      const indices = findMatchIndices(sourceText, searchKey);
      indicesBySearchKey.set(searchKey, indices);
      expectedMatchCounts[searchKey] = indices.length;
    }

    const indices = indicesBySearchKey.get(searchKey) ?? [];
    const ordinal = indices.indexOf(startOffset);

    if (ordinal === -1) {
      unmappedOccurrenceIds.push(occurrenceId);
      continue;
    }

    addresses.push({ occurrenceId, searchKey, ordinal });
  }

  return {
    searchKeys,
    addresses,
    unmappedOccurrenceIds,
    expectedMatchCounts,
  };
}

export function indexAddressesByOccurrenceId(
  plan: OccurrenceMappingPlan,
): Map<string, OccurrenceAddress> {
  return new Map(plan.addresses.map((address) => [address.occurrenceId, address]));
}

/**
 * The occurrence whose span covers `offset`, preferring the narrowest when
 * terms nest. Half-open: an offset sitting exactly at endOffset is past the
 * term, not in it.
 */
export function findOccurrenceAtOffset<T extends MappableOccurrence>(
  occurrences: readonly T[],
  offset: number,
): T | null {
  let best: T | null = null;

  for (const occurrence of occurrences) {
    if (offset < occurrence.startOffset || offset >= occurrence.endOffset) {
      continue;
    }

    if (best === null) {
      best = occurrence;
      continue;
    }

    const span = occurrence.endOffset - occurrence.startOffset;
    const bestSpan = best.endOffset - best.startOffset;

    if (
      span < bestSpan ||
      (span === bestSpan && occurrence.occurrenceId < best.occurrenceId)
    ) {
      best = occurrence;
    }
  }

  return best;
}

// ── Resolving a Word selection back to an occurrence ────────────────────────
//
// The document-to-panel direction. The extension hit-tests a click against
// every mapped range's client rects; Word exposes no rects, and comparing the
// selection against every mapped range with Range.compareLocationWith fails
// for the case that matters most — a single mouse click leaves a zero-width
// caret, and containment of a degenerate range is not reported as Contains.
// It also costs one comparison per occurrence.
//
// Instead the caret is turned into a character offset: Word can hand back the
// text from the start of the body to the caret, and its length is the offset
// into the analyzed text. That is one load regardless of occurrence count, and
// a collapsed caret is simply a position, so nothing degenerate is involved.

function isLineBreak(character: string): boolean {
  return character === "\r" || character === "\n";
}

/**
 * Walk the analyzed text and Word's prefix together, treating a run of line
 * breaks in one as equivalent to a run in the other, and report where the
 * analyzed text stands when the prefix runs out.
 *
 * This exists because Body.text and Range.text can disagree on how a paragraph
 * mark is spelled — "\r" against "\r\n" — which shifts every later offset.
 * Aligning by content rather than by raw length absorbs that.
 */
function alignPrefix(sourceText: string, prefixText: string): number | null {
  let source = 0;
  let prefix = 0;

  while (prefix < prefixText.length) {
    if (source >= sourceText.length) return null;

    const sourceCharacter = sourceText[source];
    const prefixCharacter = prefixText[prefix];

    if (isLineBreak(sourceCharacter) && isLineBreak(prefixCharacter)) {
      while (source < sourceText.length && isLineBreak(sourceText[source])) {
        source += 1;
      }
      while (prefix < prefixText.length && isLineBreak(prefixText[prefix])) {
        prefix += 1;
      }
      continue;
    }

    if (sourceCharacter !== prefixCharacter) return null;

    source += 1;
    prefix += 1;
  }

  return source;
}

/**
 * Turn the text preceding the caret into an offset into the analyzed text.
 *
 * Normally Word's prefix is literally the start of the analyzed text and its
 * length is the answer. When the two disagree on paragraph marks the walk
 * above realigns them.
 *
 * Returns null when the prefix cannot be placed, so the caller declines to
 * navigate rather than guessing at a location.
 */
export function resolveSelectionOffset(
  sourceText: string,
  prefixText: string,
): number | null {
  if (prefixText.length === 0) return 0;

  if (
    prefixText.length <= sourceText.length &&
    sourceText.slice(0, prefixText.length) === prefixText
  ) {
    return prefixText.length;
  }

  return alignPrefix(sourceText, prefixText);
}

// ── Batched repainting ─────────────────────────────────────────────────────

/**
 * Reduce a set of occurrences to the Word work needed to repaint them: the
 * distinct searches to issue, and the addresses to resolve out of them.
 *
 * A term repeated 235 times shares one search key, so marking it reviewed
 * costs one search and one flush rather than 235 of each.
 */
export function planBatchRepaint(
  plan: OccurrenceMappingPlan,
  occurrenceIds: readonly string[],
): {
  searchKeys: readonly string[];
  addresses: readonly OccurrenceAddress[];
} {
  const addressById = indexAddressesByOccurrenceId(plan);
  const addresses: OccurrenceAddress[] = [];
  const searchKeys: string[] = [];
  const seenKeys = new Set<string>();

  for (const occurrenceId of occurrenceIds) {
    const address = addressById.get(occurrenceId);
    if (!address) continue;

    addresses.push(address);

    if (!seenKeys.has(address.searchKey)) {
      seenKeys.add(address.searchKey);
      searchKeys.push(address.searchKey);
    }
  }

  return { searchKeys, addresses };
}
