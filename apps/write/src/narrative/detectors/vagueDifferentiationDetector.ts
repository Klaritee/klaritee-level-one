/**
 * ILS Vague Differentiation Claim sentence detector — emits one witness per
 * sentence that claims difference from an unstated referent.
 *
 * Doctrine term: GC (Generic Content).
 * Witness observables:
 *  - differentiation phrase: "different from", "unlike", "not like",
 *    "don't do / doesn't do", "we don't / we do not",
 *    "our approach is", "no one else"
 *  - absent referent: no concrete referent (named competitor, specific
 *    method, quoted anti-pattern) in the same paragraph.
 *
 * Not phrase-bag matching: the doctrine-variable anchor is the absence of a
 * resolved referent alongside the claim of differentiation.
 */
import type { SentenceDetector, SentenceWitness } from './sentenceWitness';
import type { SentenceSegment } from '../segmentation/segmentSentences';

const DIFF_PATTERNS: RegExp[] = [
  /\bdifferent\s+from\b/i,
  /\bunlike\b/i,
  /\bnot\s+like\b/i,
  /\bwe\s+don[']?t\s+do\b/i,
  /\bwe\s+do\s+not\s+do\b/i,
  /\bdoesn[']?t\s+do\b/i,
  /\bno\s+one\s+else\b/i,
  /\bour\s+approach\s+is\s+different\b/i,
  /\bnot\s+your\s+typical\b/i,
  /\bnot\s+the\s+usual\b/i,
];

// A referent is a proper noun (capitalized non-sentence-opening token) OR a
// quoted anti-pattern ("commoditized X") OR a named method / standard.
function hasConcreteReferentInParagraph(
  segments: readonly SentenceSegment[],
  currentIndex: number,
  paragraphBoundaries: readonly number[],
): boolean {
  const start = findParagraphStart(currentIndex, paragraphBoundaries);
  const end = findParagraphEnd(currentIndex, paragraphBoundaries, segments.length);
  for (let i = start; i < end; i++) {
    const t = segments[i].text;
    // Named competitor / product: 2+ consecutive capitalized tokens.
    if (/\s[A-Z][a-z]+\s+[A-Z][a-z]+/.test(t)) return true;
    // Quoted anti-pattern.
    if (/["\u201c][^"\u201d]{3,}["\u201d]/.test(t)) return true;
    // Concrete method / standard: uppercase acronyms (>=3 letters) or common method names.
    if (/\b[A-Z]{3,}\b/.test(t)) return true;
    if (/\b(?:sprint|kanban|waterfall|agile|lean|six\s*sigma|scrum)\b/i.test(t)) return true;
  }
  return false;
}

function findParagraphStart(idx: number, boundaries: readonly number[]): number {
  for (let i = boundaries.length - 1; i >= 0; i--) {
    if (boundaries[i] <= idx) return boundaries[i];
  }
  return 0;
}

function findParagraphEnd(idx: number, boundaries: readonly number[], total: number): number {
  for (let i = 0; i < boundaries.length; i++) {
    if (boundaries[i] > idx) return boundaries[i];
  }
  return total;
}

function deriveParagraphBoundaries(
  sourceInput: string,
  segments: readonly SentenceSegment[],
): number[] {
  const canonical = sourceInput.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const boundaries: number[] = [0];
  for (let i = 1; i < segments.length; i++) {
    const gap = canonical.slice(segments[i - 1].end, segments[i].start);
    if (/\n\s*\n/.test(gap)) boundaries.push(i);
  }
  return boundaries;
}

export const vagueDifferentiationDetector: SentenceDetector = {
  doctrineId: 'ILS',
  reasonCodes: ['ILS_VAGUE_DIFFERENTIATION_CLAIM'],
  run({ sourceInput, segments }) {
    const witnesses: SentenceWitness[] = [];
    const paragraphBoundaries = deriveParagraphBoundaries(sourceInput, segments);
    for (let i = 0; i < segments.length; i++) {
      const s = segments[i];
      const hit = DIFF_PATTERNS.some((re) => re.test(s.text));
      if (!hit) continue;
      if (hasConcreteReferentInParagraph(segments, i, paragraphBoundaries)) continue;
      witnesses.push({
        reasonCode: 'ILS_VAGUE_DIFFERENTIATION_CLAIM',
        doctrineId: 'ILS',
        variableKey: 'gc',
        start: s.start,
        end: s.end,
        sentenceId: s.sentenceId,
        variableScore: 0,
        evidenceState: 'ABSENT_EXPECTED',
        truthState: 'BLOCKED',
      });
    }
    return witnesses;
  },
};

export const __vagueDifferentiationTestables = {
  DIFF_PATTERNS,
  deriveParagraphBoundaries,
  hasConcreteReferentInParagraph,
};
