/**
 * ILS Category-Specificity Fraud sentence detector — emits one witness per
 * sentence where a specificity-implying adjective is paired with a vague
 * category noun WITHOUT a referent in the same paragraph.
 *
 * Doctrine term: GC (Generic Content).
 * Witness observables:
 *  - adjacent adjective+noun pair where both appear on the canonical lists
 *  - referent absence: no subsequent sentence in the same paragraph contains
 *    a specific number, percentage, monetary value, named entity, or a
 *    concrete deliverable noun.
 *
 * Not phrase-bag matching: the witness is the doctrine-variable-anchored
 * pairing of a specificity claim and an absent referent (Invariant 4).
 */
import type { SentenceDetector, SentenceWitness } from './sentenceWitness';
import type { SentenceSegment } from '../segmentation/segmentSentences';

const SPECIFICITY_ADJECTIVES = [
  'real', 'actual', 'genuine', 'meaningful', 'significant', 'deep',
  'authentic', 'proven', 'demonstrable', 'measurable', 'tangible',
];

const CATEGORY_NOUNS = [
  'results', 'value', 'impact', 'solutions', 'partnerships', 'growth',
  'transformation', 'outcomes', 'wins', 'returns',
];

// Words that can appear between the adjective and the category noun without
// breaking the pair ("real, measurable results", "real and lasting value").
const SKIP_WORDS = new Set([
  'and', 'or', 'lasting', 'strong', 'new', 'the', 'a', 'an',
  'more', 'most', 'very',
]);

const REFERENT_TOKENS = new Set([
  'percent', '%', '$', 'usd', 'eur', 'hours', 'weeks', 'days', 'months',
  'quarter', 'annual', 'fy', 'q1', 'q2', 'q3', 'q4',
]);

const CONCRETE_DELIVERABLE_NOUNS = new Set([
  'report', 'dashboard', 'audit', 'benchmark', 'playbook', 'framework',
  'roadmap', 'migration', 'integration', 'rollout', 'release',
  'deployment', 'implementation',
]);

function hasReferentInParagraph(
  segments: readonly SentenceSegment[],
  currentIndex: number,
  paragraphBoundaries: readonly number[],
): boolean {
  const paragraphStart = findParagraphStart(currentIndex, paragraphBoundaries);
  const paragraphEnd = findParagraphEnd(currentIndex, paragraphBoundaries, segments.length);
  for (let i = paragraphStart; i < paragraphEnd; i++) {
    if (i === currentIndex) continue;
    const t = segments[i].text;
    if (/\b\d+(?:\.\d+)?(?:\s*%|\s*percent|k|m|b)?\b/i.test(t)) return true;
    if (/\$\s*\d/.test(t)) return true;
    const tokens = t.toLowerCase().split(/\s+/);
    for (const tok of tokens) {
      const clean = tok.replace(/[^a-z0-9%$]/g, '');
      if (REFERENT_TOKENS.has(clean)) return true;
      if (CONCRETE_DELIVERABLE_NOUNS.has(clean)) return true;
    }
    // Proper-noun heuristic: 2+ consecutive capitalized words that aren't a
    // sentence opener — weak but useful for named entities.
    if (/\s[A-Z][a-z]+\s+[A-Z][a-z]+/.test(t)) return true;
  }
  return false;
}

function findParagraphStart(
  idx: number,
  boundaries: readonly number[],
): number {
  for (let i = boundaries.length - 1; i >= 0; i--) {
    if (boundaries[i] <= idx) return boundaries[i];
  }
  return 0;
}

function findParagraphEnd(
  idx: number,
  boundaries: readonly number[],
  total: number,
): number {
  for (let i = 0; i < boundaries.length; i++) {
    if (boundaries[i] > idx) return boundaries[i];
  }
  return total;
}

/**
 * Derives paragraph boundaries from the canonical text. A paragraph starts
 * at a segment whose start follows a blank line (>= 2 newlines) in the source.
 */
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

function countPairsInSentence(text: string): number {
  const lower = text.toLowerCase();
  let count = 0;
  for (const adj of SPECIFICITY_ADJECTIVES) {
    const adjRe = new RegExp(`\\b${adj}\\b`, 'g');
    let m: RegExpExecArray | null;
    while ((m = adjRe.exec(lower)) !== null) {
      // Scan up to 4 tokens past the adjective for a category noun, skipping
      // SKIP_WORDS like "and", "lasting", determiners.
      const after = lower.slice(m.index + adj.length).trim();
      const nextTokens = after.split(/[^a-z]+/).filter((t) => t.length > 0).slice(0, 5);
      for (const tok of nextTokens) {
        if (CATEGORY_NOUNS.includes(tok)) { count++; break; }
        if (!SKIP_WORDS.has(tok)) break;
      }
    }
  }
  return count;
}

export const categorySpecificityFraudDetector: SentenceDetector = {
  doctrineId: 'ILS',
  reasonCodes: ['ILS_CATEGORY_SPECIFICITY_FRAUD'],
  run({ sourceInput, segments }) {
    const witnesses: SentenceWitness[] = [];
    const paragraphBoundaries = deriveParagraphBoundaries(sourceInput, segments);
    for (let i = 0; i < segments.length; i++) {
      const s = segments[i];
      const pairCount = countPairsInSentence(s.text);
      if (pairCount === 0) continue;
      if (hasReferentInParagraph(segments, i, paragraphBoundaries)) continue;
      // variableScore is 0 because BLOCKED (truth state) — severity tier
      // computes HARD via rule 1 (BLOCKED → HARD) regardless of score.
      witnesses.push({
        reasonCode: 'ILS_CATEGORY_SPECIFICITY_FRAUD',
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

export const __categorySpecificityFraudTestables = {
  countPairsInSentence,
  hasReferentInParagraph,
  deriveParagraphBoundaries,
  SPECIFICITY_ADJECTIVES,
  CATEGORY_NOUNS,
};
