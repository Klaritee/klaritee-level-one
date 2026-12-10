// engine/utils/anchor.ts
// Anchored phrase matching with sentence-boundary extraction.

export interface AnchoredMatch {
  phrase: string;       // matched phrase, original case from document
  sentenceText: string; // full containing sentence
  charStart: number;    // phrase start offset in full document
  charEnd: number;      // phrase end offset in full document
}

// ─── Abbreviation / decimal detection ────────────────────────────

const ABBREVIATIONS = new Set([
  "dr", "mr", "mrs", "ms", "prof", "sr", "jr", "rev", "gen", "gov",
  "sgt", "cpl", "pvt", "capt", "lt", "col", "cmdr", "adm",
  "fig", "inc", "ltd", "corp", "co", "vs", "vol", "dept",
  "est", "approx", "assn", "avg",
  "i.e", "e.g", "u.s.a", "u.s", "u.k",
]);

function isAbbreviationPeriod(text: string, dotIndex: number): boolean {
  // Walk backward from dot to find the token
  let start = dotIndex - 1;
  while (start >= 0 && /[a-zA-Z.]/.test(text[start])) {
    start--;
  }
  start++;
  const token = text.slice(start, dotIndex).toLowerCase().replace(/\.$/g, "");
  if (ABBREVIATIONS.has(token)) return true;
  // Dotted abbreviation pattern: single letters with dots (e.g. "U.S.A.")
  const full = text.slice(start, dotIndex + 1);
  if (/^([A-Za-z]\.){1,}$/.test(full)) return true;
  return false;
}

function isDecimalPeriod(text: string, dotIndex: number): boolean {
  // Digit immediately before the dot and digit immediately after
  if (dotIndex > 0 && dotIndex < text.length - 1) {
    return /\d/.test(text[dotIndex - 1]) && /\d/.test(text[dotIndex + 1]);
  }
  return false;
}

function isSingleInitial(text: string, dotIndex: number): boolean {
  // Pattern: single uppercase letter followed by dot, e.g. "J."
  if (dotIndex >= 1 && /[A-Z]/.test(text[dotIndex - 1])) {
    // Check that the character before the letter is a space or start-of-text
    if (dotIndex === 1 || /[\s("]/.test(text[dotIndex - 2])) {
      return true;
    }
  }
  return false;
}

function isEllipsis(text: string, dotIndex: number): boolean {
  // Three or more consecutive dots
  if (text[dotIndex] !== ".") return false;
  let count = 0;
  let i = dotIndex;
  while (i < text.length && text[i] === ".") { count++; i++; }
  // Also check backward
  i = dotIndex - 1;
  while (i >= 0 && text[i] === ".") { count++; i--; }
  return count >= 3;
}

// ─── Sentence boundary logic ─────────────────────────────────────

function isRealSentenceEnd(text: string, index: number): boolean {
  const ch = text[index];
  if (ch !== "." && ch !== "!" && ch !== "?") return false;

  // Ellipsis — not a sentence end
  if (ch === "." && isEllipsis(text, index)) return false;

  // Abbreviation period — not a sentence end
  if (ch === "." && isAbbreviationPeriod(text, index)) return false;

  // Decimal period — not a sentence end
  if (ch === "." && isDecimalPeriod(text, index)) return false;

  // Single-letter initial — not a sentence end
  if (ch === "." && isSingleInitial(text, index)) return false;

  // Look past optional closing quote/paren
  let next = index + 1;
  while (next < text.length && /[)"\u201D']/.test(text[next])) {
    next++;
  }

  // Must be followed by whitespace or end-of-text
  if (next >= text.length) return true;
  return /\s/.test(text[next]);
}

function findSentenceStart(text: string, from: number): number {
  // Walk backward to previous real sentence end or start-of-text
  let i = from - 1;
  while (i >= 0) {
    // Paragraph break
    if (i >= 1 && text[i] === "\n" && text[i - 1] === "\n") {
      // Skip leading whitespace after the break
      let s = i + 1;
      while (s < from && /\s/.test(text[s])) s++;
      return s;
    }
    if (isRealSentenceEnd(text, i)) {
      // Move past the sentence-ending punctuation and any closing quote/paren
      let s = i + 1;
      while (s < text.length && /[)"\u201D']/.test(text[s])) s++;
      // Skip leading whitespace
      while (s < from && /\s/.test(text[s])) s++;
      return s;
    }
    i--;
  }
  // Start of text — skip leading whitespace
  let s = 0;
  while (s < from && /\s/.test(text[s])) s++;
  return s;
}

function findSentenceEnd(text: string, from: number): number {
  // Walk forward to next real sentence end or end-of-text
  let i = from;
  while (i < text.length) {
    // Paragraph break
    if (i < text.length - 1 && text[i] === "\n" && text[i + 1] === "\n") {
      return i;
    }
    if (isRealSentenceEnd(text, i)) {
      // Include closing quote/paren after the punctuation
      let end = i + 1;
      while (end < text.length && /[)"\u201D']/.test(text[end])) end++;
      return end;
    }
    i++;
  }
  return text.length;
}

// ─── Main exports ────────────────────────────────────────────────

export function findRegexAnchors(
  text: string,
  patterns: RegExp[],
  maxMatches = 10,
): AnchoredMatch[] {
  const results: AnchoredMatch[] = [];
  for (const pattern of patterns) {
    const regex = new RegExp(pattern.source, "gi"); // force /gi always
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      if (results.length >= maxMatches) break;
      const charStart = match.index;
      const charEnd = match.index + match[0].length;
      if (match[0].length === 0) break; // prevent infinite loop
      const sentStart = findSentenceStart(text, charStart);
      const sentEnd = findSentenceEnd(text, charEnd);
      results.push({
        phrase: match[0],
        sentenceText: text.slice(sentStart, sentEnd).trim(),
        charStart,
        charEnd,
      });
    }
  }
  // Sort by document position, then dedupe exact duplicate spans
  results.sort((a, b) => a.charStart - b.charStart);
  const deduped = results.filter(
    (r, i, arr) =>
      i === 0 ||
      r.charStart !== arr[i - 1].charStart ||
      r.charEnd !== arr[i - 1].charEnd,
  );
  return deduped.slice(0, maxMatches);
}

export function findPhraseAnchors(
  text: string,
  phrases: string[],
  maxMatches = 10,
): AnchoredMatch[] {
  const lowerText = text.toLowerCase();
  const results: AnchoredMatch[] = [];

  for (const phrase of phrases) {
    const lowerPhrase = phrase.toLowerCase();
    let pos = 0;
    while ((pos = lowerText.indexOf(lowerPhrase, pos)) !== -1) {
      const charStart = pos;
      const charEnd = pos + phrase.length;
      const originalPhrase = text.slice(charStart, charEnd);

      const sentStart = findSentenceStart(text, charStart);
      const sentEnd = findSentenceEnd(text, charEnd);
      const sentenceText = text.slice(sentStart, sentEnd);

      results.push({
        phrase: originalPhrase,
        sentenceText,
        charStart,
        charEnd,
      });

      pos += phrase.length;

      if (results.length >= maxMatches) break;
    }
    if (results.length >= maxMatches) break;
  }

  // Sort by charStart ascending (document order)
  results.sort((a, b) => a.charStart - b.charStart);

  return results;
}
