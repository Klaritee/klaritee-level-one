/**
 * Deterministic sentence segmentation — shared truth across engine and UI.
 * Same input, same segmentation, same hashes, every time.
 *
 * Segmentation rules (applied in order):
 *  1. Canonicalize sourceInput: convert CRLF/CR to LF (no whitespace strip,
 *     no lowercase, no quote normalization).
 *  2. Walk canonical text; boundaries are: "." / "!" / "?" followed by
 *     whitespace or end-of-input.
 *  3. Abbreviation rule: a period followed by whitespace followed by a
 *     single uppercase letter followed by a period (e.g. "Mr. X.") is
 *     NOT a boundary.
 *  4. A sentence's start is the offset of its first non-whitespace char.
 *     A sentence's end is the offset immediately after its terminal
 *     punctuation (or end-of-input if no terminal punctuation exists).
 *  5. text is canonicalText.slice(start, end).trim(); start/end offsets
 *     themselves are not mutated by the trim.
 *  6. sentenceId is "s_" + zero-padded index. Padding is
 *     Math.max(3, String(segments.length - 1).length) computed once.
 */
import { createHash } from 'crypto';

export const TOKENIZER_VERSION = '1.0.0';

export type SentenceSegment = {
  sentenceId: string;
  sentenceIndex: number;
  start: number;
  end: number;
  text: string;
};

export type SegmentationResult = {
  segments: SentenceSegment[];
  canonicalText: string;
  canonicalTextHash: string;
  tokenizerVersion: string;
};

function canonicalize(input: string): string {
  return input.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

function hashCanonical(canonical: string): string {
  return createHash('sha256').update(canonical, 'utf8').digest('hex');
}

function isTerminal(ch: string): boolean {
  return ch === '.' || ch === '!' || ch === '?';
}

function isWhitespace(ch: string | undefined): boolean {
  return ch === ' ' || ch === '\n' || ch === '\t';
}

/**
 * Abbreviation guard: "Mr. X." — period + ws + single uppercase + period
 * is not a boundary. We check from the position of the terminal period.
 */
function isAbbreviationContinuation(text: string, terminalIdx: number): boolean {
  if (text[terminalIdx] !== '.') return false;
  // Lookahead: whitespace+ uppercase letter + "."
  let i = terminalIdx + 1;
  if (!isWhitespace(text[i])) return false;
  while (i < text.length && isWhitespace(text[i])) i++;
  if (i >= text.length) return false;
  const next = text[i];
  if (!(next >= 'A' && next <= 'Z')) return false;
  // Require exactly one uppercase letter followed immediately by another "."
  if (text[i + 1] !== '.') return false;
  return true;
}

export function segmentSentences(sourceInput: string): SegmentationResult {
  const canonicalText = canonicalize(sourceInput);
  const canonicalTextHash = hashCanonical(canonicalText);

  if (canonicalText.length === 0) {
    return { segments: [], canonicalText, canonicalTextHash, tokenizerVersion: TOKENIZER_VERSION };
  }

  type RawSegment = { start: number; end: number };
  const raw: RawSegment[] = [];

  let i = 0;
  const len = canonicalText.length;

  while (i < len) {
    // Skip leading whitespace between sentences
    while (i < len && isWhitespace(canonicalText[i])) i++;
    if (i >= len) break;

    const start = i;

    // Advance until we hit a real sentence boundary or end of input
    while (i < len) {
      const ch = canonicalText[i];
      if (isTerminal(ch)) {
        // Abbreviation: continue through this period
        if (ch === '.' && isAbbreviationContinuation(canonicalText, i)) {
          i++;
          continue;
        }
        // Consume trailing repeats of the same terminal char (e.g. "..." or "!?")
        let j = i + 1;
        while (j < len && isTerminal(canonicalText[j])) j++;
        // Boundary is satisfied when followed by whitespace or end-of-input
        if (j >= len || isWhitespace(canonicalText[j])) {
          const end = j;
          raw.push({ start, end });
          i = end;
          break;
        }
        // Not a boundary (terminal followed by non-whitespace non-terminal) — advance
        i = j;
        continue;
      }
      i++;
    }

    // Loop ended without a terminal punctuation (end-of-input without boundary)
    if (i >= len && (raw.length === 0 || raw[raw.length - 1].end !== len)) {
      const last = raw[raw.length - 1];
      if (!last || last.start !== start) {
        raw.push({ start, end: len });
      }
    }
  }

  // Deduplicate accidental zero-length/overlapping trailing segments
  const cleaned: RawSegment[] = [];
  for (const r of raw) {
    if (r.end <= r.start) continue;
    cleaned.push(r);
  }

  const count = cleaned.length;
  const pad = count === 0 ? 3 : Math.max(3, String(count - 1).length);

  const segments: SentenceSegment[] = cleaned.map((r, idx) => ({
    sentenceId: 's_' + String(idx).padStart(pad, '0'),
    sentenceIndex: idx,
    start: r.start,
    end: r.end,
    text: canonicalText.slice(r.start, r.end).trim(),
  }));

  return { segments, canonicalText, canonicalTextHash, tokenizerVersion: TOKENIZER_VERSION };
}
