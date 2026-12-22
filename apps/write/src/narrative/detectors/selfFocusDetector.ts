/**
 * ILS Self-Focus sentence detector — emits per-sentence witnesses for
 * ILS_SELF_FOCUS_DENSITY and ILS_SELF_FOCUS_DOMINANT.
 *
 * Doctrine term: SD (Sender Dominance).
 * Witness observables:
 *  - first-person token count (tokens in FIRST_PERSON_TOKENS)
 *  - second-person token count (tokens in SECOND_PERSON_TOKENS)
 *  - clause subjects (split on conjunctions / period; subject is first
 *    pronoun/determiner after optional leading adverb)
 *
 * Firing rules:
 *  - DOMINANT (HARD): first-person >= 3 AND second-person == 0 AND every
 *    clause subject is first-person.
 *  - DENSITY (SOFT/MEDIUM): fires only when DOMINANT does not. Triggers when
 *    first-person >= 3 AND (second-person == 0 OR ratio >= 3:1).
 *    Tier: first-person >= 4 → MEDIUM, else SOFT (emitted via variableScore
 *    which computeSeverityTier consumes).
 */
import type { SentenceDetector, SentenceWitness } from './sentenceWitness';
import type { SentenceSegment } from '../segmentation/segmentSentences';

const FIRST_PERSON_TOKENS = new Set([
  'i', 'im', 'ive', 'ill', 'id',
  'my', 'me', 'mine', 'myself',
  'we', 'were', 'weve', 'well', 'wed',
  'our', 'ours', 'us', 'ourselves',
]);

const SECOND_PERSON_TOKENS = new Set([
  'you', 'youre', 'youve', 'youll', 'youd',
  'your', 'yours', 'yourself', 'yourselves',
]);

function tokenize(text: string): string[] {
  // Lowercase, strip apostrophes, split on non-letters. "I've" -> "ive".
  return text
    .toLowerCase()
    .replace(/['\u2019]/g, '')
    .split(/[^a-z]+/)
    .filter((t) => t.length > 0);
}

function countMatches(tokens: string[], set: Set<string>): number {
  let n = 0;
  for (const t of tokens) if (set.has(t)) n++;
  return n;
}

function splitClauses(text: string): string[] {
  // Split on sentence-boundary punctuation and common coordinating conjunctions
  // that begin a new independent clause: ", and", ", but", ", so".
  return text
    .replace(/\s*,\s*(?:and|but|so)\s+/gi, '\u0001')
    .split(/\u0001|(?:[.!?;]\s+)/)
    .map((c) => c.trim())
    .filter((c) => c.length > 0);
}

function firstSubjectIsFirstPerson(clause: string): boolean {
  const tokens = tokenize(clause);
  for (const t of tokens) {
    if (FIRST_PERSON_TOKENS.has(t)) return true;
    if (SECOND_PERSON_TOKENS.has(t)) return false;
    // Allow a single leading adverb / filler — if it's not a known pronoun,
    // fall through; once we see any noun-like token, treat as third-person.
    if (t.length >= 2 && !['the', 'a', 'an', 'that', 'this', 'just', 'also', 'even', 'only'].includes(t)) {
      return false;
    }
  }
  return false;
}

function isDominant(firstPerson: number, secondPerson: number, clauses: string[]): boolean {
  if (clauses.length === 0) return false;
  // Strong form: >=3 first-person, no second-person anchor at all.
  if (firstPerson >= 3 && secondPerson === 0 && clauses.every((c) => firstSubjectIsFirstPerson(c))) return true;
  // Relaxed form: sender dominates grammatical weight even when a lone
  // second-person token appears as a modifier (e.g., "in your space").
  if (firstPerson >= 2 && firstPerson > secondPerson && clauses.every((c) => firstSubjectIsFirstPerson(c))) return true;
  return false;
}

function isDensity(firstPerson: number, secondPerson: number): boolean {
  if (firstPerson < 3) return false;
  if (secondPerson === 0) return true;
  return firstPerson >= secondPerson * 3;
}

export const selfFocusDetector: SentenceDetector = {
  doctrineId: 'ILS',
  reasonCodes: ['ILS_SELF_FOCUS_DOMINANT', 'ILS_SELF_FOCUS_DENSITY'],
  run({ segments }) {
    const witnesses: SentenceWitness[] = [];
    for (const s of segments) {
      const tokens = tokenize(s.text);
      const firstPerson = countMatches(tokens, FIRST_PERSON_TOKENS);
      const secondPerson = countMatches(tokens, SECOND_PERSON_TOKENS);
      if (firstPerson < 2) continue;
      const clauses = splitClauses(s.text);
      const dominant = isDominant(firstPerson, secondPerson, clauses);
      if (dominant) {
        witnesses.push({
          reasonCode: 'ILS_SELF_FOCUS_DOMINANT',
          doctrineId: 'ILS',
          variableKey: 'sd',
          start: s.start,
          end: s.end,
          sentenceId: s.sentenceId,
          // High variable score with MISALIGNED evidence → HARD tier via
          // computeSeverityTier (rule 3: FALSE + MISALIGNED + score >= 0.60).
          variableScore: 0.85,
          evidenceState: 'MISALIGNED',
          truthState: 'FALSE',
        });
        continue;
      }
      if (isDensity(firstPerson, secondPerson)) {
        // Tier via variableScore: >=4 first-person → 0.55 (MEDIUM),
        // exactly 3 → 0.25 (SOFT).
        const variableScore = firstPerson >= 4 ? 0.55 : 0.25;
        witnesses.push({
          reasonCode: 'ILS_SELF_FOCUS_DENSITY',
          doctrineId: 'ILS',
          variableKey: 'sd',
          start: s.start,
          end: s.end,
          sentenceId: s.sentenceId,
          variableScore,
          evidenceState: 'MISALIGNED',
          truthState: 'FALSE',
        });
      }
    }
    return witnesses;
  },
};

// Internal helpers exported for targeted unit tests.
export const __selfFocusTestables = {
  tokenize,
  splitClauses,
  firstSubjectIsFirstPerson,
  isDominant,
  isDensity,
  FIRST_PERSON_TOKENS,
  SECOND_PERSON_TOKENS,
};

// Silence unused-variable warnings for typed segment alias imports.
export type _SegmentAlias = SentenceSegment;
