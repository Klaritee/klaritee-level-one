/**
 * OGC Action Momentum Weak sentence detector — emits a witness for any
 * sentence in the last two of the draft that invokes action obliquely
 * without a concrete time commitment.
 *
 * Doctrine term: AM (Action Momentum).
 * Witness observables:
 *  - Weak-closure phrase: "at your earliest convenience", "whenever you
 *    have a moment", "whenever works", "no rush", "when you can",
 *    "feel free to", "if you get a chance", "whenever".
 *  - Absence of a concrete time commitment in any prior sentence
 *    (no specific date, no weekday name, no "by <time>" construct).
 */
import type { SentenceDetector, SentenceWitness } from './sentenceWitness';

const WEAK_CLOSURE_PATTERNS: RegExp[] = [
  /\bat\s+your\s+earliest\s+convenience\b/i,
  /\bwhenever\s+you\s+have\s+(?:a\s+)?(?:moment|minute|chance)\b/i,
  /\bwhenever\s+works\b/i,
  /\bno\s+rush\b/i,
  /\bwhen\s+you\s+can\b/i,
  /\bfeel\s+free\s+to\b/i,
  /\bif\s+you\s+get\s+a\s+chance\b/i,
  /\bwhenever\s+you[']?re\s+free\b/i,
];

const CONCRETE_TIME_PATTERNS: RegExp[] = [
  /\bby\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
  /\bby\s+(?:eod|end\s+of\s+day|end\s+of\s+week|noon|next\s+week)\b/i,
  /\bby\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)?\b/i,
  /\bbefore\s+\d/i,
  /\bno\s+later\s+than\b/i,
  /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}\b/i,
];

export const actionMomentumWeakDetector: SentenceDetector = {
  doctrineId: 'OGC',
  reasonCodes: ['OGC_ACTION_MOMENTUM_WEAK'],
  run({ segments }) {
    const witnesses: SentenceWitness[] = [];
    if (segments.length === 0) return witnesses;
    // Only check the last two sentences (closing zone).
    const closingStart = Math.max(0, segments.length - 2);
    // Is there a concrete time commitment anywhere in the message?
    const hasConcreteTime = segments.some((s) =>
      CONCRETE_TIME_PATTERNS.some((re) => re.test(s.text)),
    );
    for (let i = closingStart; i < segments.length; i++) {
      const s = segments[i];
      const hit = WEAK_CLOSURE_PATTERNS.some((re) => re.test(s.text));
      if (!hit) continue;
      if (hasConcreteTime) continue;
      witnesses.push({
        reasonCode: 'OGC_ACTION_MOMENTUM_WEAK',
        doctrineId: 'OGC',
        variableKey: 'AM',
        start: s.start,
        end: s.end,
        sentenceId: s.sentenceId,
        // Low score with PRESENT witness → SOFT tier via rule 6.
        variableScore: 0.3,
        evidenceState: 'PRESENT',
        truthState: 'FALSE',
      });
    }
    return witnesses;
  },
};

export const __actionMomentumWeakTestables = {
  WEAK_CLOSURE_PATTERNS,
  CONCRETE_TIME_PATTERNS,
};
