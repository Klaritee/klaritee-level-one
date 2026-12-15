// Crane & Shoree — deterministic legal-term matcher (Wampler Layers 3 + 4).
//
// This reproduces the repository's proven word-and-phrase recognition algorithm
// locally, with NO import from Jargonee and NO term-specific hardcoded rules.
// It recognizes registry aliases, recovers EXACT original-source offsets, and
// returns occurrences in document reading order.
//
// Flow:
//   original text
//     -> Unicode (NFC) + line-ending (CRLF/CR -> LF) normalization  [canonical]
//     -> match-text construction (lowercase, whitespace-collapsed)   [match]
//     -> registry alias matching with boundary + hyphen folding
//     -> offset remap match -> canonical -> original
//     -> same-term/same-start overlap resolution (longest wins)
//     -> exact-offset validation
//     -> document reading-order sort

import { sha256Hex } from "../proof/canonicalHash";
import { enabledTermRegistry } from "../terms/normalizeRegistry";
import { CRANE_SHOREE_TERM_REGISTRY } from "../terms/registry";
import type { ContractTermEntry, ContractTermOccurrence } from "../terms/types";

export class CraneShoreeMatchError extends Error {
  constructor(message: string) {
    super(`Crane & Shoree matcher: ${message}`);
    this.name = "CraneShoreeMatchError";
  }
}

// ── Reproduced pure normalization + offset custody ──────────────────────────

const normalizeUnicode = (text: string) => text.normalize("NFC");
const normalizeLineEndings = (text: string) => text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

const combiningMark = /\p{Mark}/u;

// Map every canonical char index back to the original-text index it came from.
// Groups each base char with trailing combining marks and NFC-normalizes the
// segment; CRLF collapses to one "\n". Falls back to a simple CRLF-aware walk
// if the rebuilt canonical text does not match (guards NFC edge cases).
function buildCanonicalMap(originalText: string, canonicalText: string): number[] {
  const canonicalToOriginal: number[] = [];
  let rebuilt = "";
  let original = 0;
  while (original < originalText.length) {
    const segmentStart = original;
    let segmentEnd = original;
    const first = originalText.codePointAt(segmentEnd);
    if (first === undefined) break;
    segmentEnd += first > 0xffff ? 2 : 1;
    if (originalText[segmentStart] === "\r" && originalText[segmentStart + 1] === "\n") {
      rebuilt += "\n";
      canonicalToOriginal.push(segmentStart);
      original = segmentStart + 2;
      continue;
    }
    while (segmentEnd < originalText.length) {
      const next = originalText.codePointAt(segmentEnd);
      if (next === undefined) break;
      if (!combiningMark.test(String.fromCodePoint(next))) break;
      segmentEnd += next > 0xffff ? 2 : 1;
    }
    const normalizedSegment = originalText
      .slice(segmentStart, segmentEnd)
      .normalize("NFC")
      .replace(/\r/g, "\n");
    rebuilt += normalizedSegment;
    for (let i = 0; i < normalizedSegment.length; i += 1) canonicalToOriginal.push(segmentStart);
    original = segmentEnd;
  }
  if (rebuilt !== canonicalText) {
    const map: number[] = [];
    let cursor = 0;
    for (let canonical = 0; canonical < canonicalText.length; canonical += 1) {
      map[canonical] = cursor;
      if (originalText[cursor] === "\r" && originalText[cursor + 1] === "\n") cursor += 2;
      else cursor += 1;
    }
    return map;
  }
  return canonicalToOriginal;
}

// Build lowercase, whitespace-collapsed, quote-folded match text plus a map from
// each match index to its canonical index.
function buildMatchText(canonicalText: string): { matchText: string; matchToCanonical: number[] } {
  let matchText = "";
  const matchToCanonical: number[] = [];
  const quoteFolds: Record<string, string> = { "’": "'", "‘": "'", "“": '"', "”": '"' };
  let previousSpace = false;
  for (let index = 0; index < canonicalText.length; index += 1) {
    const raw = canonicalText[index];
    const normalized = quoteFolds[raw] ?? raw;
    const lower = normalized.toLowerCase();
    if (/\s/.test(lower)) {
      if (!previousSpace) {
        matchText += " ";
        matchToCanonical.push(index);
      }
      previousSpace = true;
    } else {
      matchText += lower;
      matchToCanonical.push(index);
      previousSpace = false;
    }
  }
  return { matchText, matchToCanonical };
}

const mapEnd = (map: readonly number[], index: number, fallbackLength: number) =>
  index >= map.length ? fallbackLength : map[index];

const foldHyphens = (text: string) => text.replace(/[-‐‑‒–—―]/g, " ");

const WORD_CHAR = /[A-Za-z0-9_+-]/;
const isBoundary = (text: string, start: number, end: number) =>
  !WORD_CHAR.test(text[start - 1] ?? "") && !WORD_CHAR.test(text[end] ?? "");
const exactPhraseNeedsBoundary = (needle: string) =>
  /^[A-Za-z0-9_+-]+(?:\s+[A-Za-z0-9_+-]+)*$/.test(needle);

// ── Match model ─────────────────────────────────────────────────────────────

type RawMatch = {
  termId: string;
  canonicalTerm: string;
  category: ContractTermOccurrence["category"];
  aliasId: string;
  matchPriority: number;
  originalStart: number;
  originalEnd: number;
  canonicalStart: number;
  canonicalEnd: number;
  matchedText: string;
};

// Collapse only overlaps of the SAME term starting at the SAME canonical index
// (i.e. multiple aliases of one term hitting one spot). Longest span wins; ties
// break by lexicographically smallest aliasId. Cross-term overlaps and repeated
// occurrences at other positions are preserved. No term-specific suppression.
function resolveSameTermOverlaps(matches: readonly RawMatch[]): RawMatch[] {
  const ordered = [...matches].sort(
    (a, b) =>
      a.canonicalStart - b.canonicalStart ||
      b.canonicalEnd - a.canonicalEnd ||
      a.termId.localeCompare(b.termId) ||
      a.aliasId.localeCompare(b.aliasId),
  );
  const winners: RawMatch[] = [];
  for (const match of ordered) {
    const existingIndex = winners.findIndex(
      (w) =>
        w.termId === match.termId &&
        w.canonicalStart === match.canonicalStart &&
        w.canonicalEnd > match.canonicalStart &&
        match.canonicalEnd > w.canonicalStart,
    );
    if (existingIndex < 0) {
      winners.push(match);
      continue;
    }
    const existing = winners[existingIndex];
    const matchLen = match.canonicalEnd - match.canonicalStart;
    const existingLen = existing.canonicalEnd - existing.canonicalStart;
    if (matchLen > existingLen || (matchLen === existingLen && match.aliasId.localeCompare(existing.aliasId) < 0))
      winners[existingIndex] = match;
  }
  return winners;
}

const occurrenceId = (termId: string, aliasId: string, startOffset: number, endOffset: number) =>
  sha256Hex(`${termId}:${aliasId}:${startOffset}:${endOffset}`).slice(0, 24);

/**
 * Deterministic document reading-order comparator.
 * startOffset asc -> endOffset desc -> matchPriority asc -> termId asc ->
 * aliasId asc -> occurrenceId asc.
 * endOffset descending places the longer phrase first when two matches start at
 * the same character.
 */
export const compareReadingOrder = (a: ContractTermOccurrence, b: ContractTermOccurrence): number =>
  a.startOffset - b.startOffset ||
  b.endOffset - a.endOffset ||
  a.matchPriority - b.matchPriority ||
  a.termId.localeCompare(b.termId) ||
  a.aliasId.localeCompare(b.aliasId) ||
  a.occurrenceId.localeCompare(b.occurrenceId);

/**
 * Recognize registry terms in source text and return occurrences in document
 * reading order. Pure and deterministic: same (text, registry) -> identical
 * output, byte for byte.
 */
export function matchTerms(
  sourceText: string,
  entries: readonly ContractTermEntry[] = CRANE_SHOREE_TERM_REGISTRY,
): readonly ContractTermOccurrence[] {
  const canonicalText = normalizeLineEndings(normalizeUnicode(sourceText));
  const canonicalToOriginal = buildCanonicalMap(sourceText, canonicalText);
  const { matchText, matchToCanonical } = buildMatchText(canonicalText);
  const foldedText = foldHyphens(matchText);

  const raw: RawMatch[] = [];
  for (const term of enabledTermRegistry(entries)) {
    for (const alias of [...term.aliases].sort((a, b) => a.aliasId.localeCompare(b.aliasId))) {
      const needle = foldHyphens(alias.text.toLowerCase());
      if (needle.length === 0) continue;
      let from = 0;
      while (from <= foldedText.length) {
        const matchStart = foldedText.indexOf(needle, from);
        if (matchStart < 0) break;
        const matchEnd = matchStart + needle.length;
        from = matchEnd;
        const needsBoundary =
          alias.matchMode === "BOUNDARY_TERM" ||
          (alias.matchMode === "EXACT_PHRASE" && exactPhraseNeedsBoundary(needle));
        if (needsBoundary && !isBoundary(foldedText, matchStart, matchEnd)) continue;
        const canonicalStart = matchToCanonical[matchStart];
        const canonicalEnd = mapEnd(matchToCanonical, matchEnd, canonicalText.length);
        if (canonicalStart === undefined) continue;
        const originalStart = canonicalToOriginal[canonicalStart] ?? canonicalStart;
        const originalEnd = mapEnd(canonicalToOriginal, canonicalEnd, sourceText.length);
        raw.push({
          termId: term.termId,
          canonicalTerm: term.canonicalTerm,
          category: term.category,
          aliasId: alias.aliasId,
          matchPriority: term.matchPriority,
          originalStart,
          originalEnd,
          canonicalStart,
          canonicalEnd,
          matchedText: sourceText.slice(originalStart, originalEnd),
        });
      }
    }
  }

  const occurrences = resolveSameTermOverlaps(raw).map((m): ContractTermOccurrence => {
    // Exact-offset invariant. Fail loudly rather than silently repairing.
    if (
      !Number.isInteger(m.originalStart) ||
      !Number.isInteger(m.originalEnd) ||
      m.originalStart < 0 ||
      m.originalEnd > sourceText.length ||
      m.originalStart >= m.originalEnd ||
      sourceText.slice(m.originalStart, m.originalEnd) !== m.matchedText
    ) {
      throw new CraneShoreeMatchError(
        `offset invariant violated for ${m.termId}/${m.aliasId} at [${m.originalStart}, ${m.originalEnd}]`,
      );
    }
    return {
      occurrenceId: occurrenceId(m.termId, m.aliasId, m.originalStart, m.originalEnd),
      termId: m.termId,
      canonicalTerm: m.canonicalTerm,
      matchedText: m.matchedText,
      category: m.category,
      startOffset: m.originalStart,
      endOffset: m.originalEnd,
      aliasId: m.aliasId,
      matchPriority: m.matchPriority,
    };
  });

  return occurrences.sort(compareReadingOrder);
}
