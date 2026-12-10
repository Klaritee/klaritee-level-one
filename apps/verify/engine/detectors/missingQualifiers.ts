import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation } from './_helpers';

const CERTAINTY_PHRASES = [
  'will',
  'definitely',
  'certainly',
  'guaranteed',
  'without doubt',
  '100%',
  'always',
  'never',
];

const PROBABILISTIC_CONTEXT = [
  'forecast',
  'predict',
  'projection',
  'outlook',
  'expect',
  'anticipate',
  'market',
  'growth rate',
  'return',
  'revenue',
  'earnings',
  'estimate',
  'likely',
  'probability',
  'scenario',
];

const HEDGE_WORDS = [
  'may',
  'might',
  'could',
  'potentially',
  'approximately',
  'roughly',
  'about',
  'around',
  'estimated',
  'possible',
  'uncertain',
];

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

export const detectMissingQualifiers: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;
  const lower = text.toLowerCase();

  // Check if we're in a probabilistic context at all
  const hasProbabilisticContext = PROBABILISTIC_CONTEXT.some(
    (phrase) => lower.includes(phrase)
  );
  if (!hasProbabilisticContext) return flags;

  // Count certainty language
  const certaintyMatches: string[] = [];
  const triggerTokens: string[] = [];

  for (const phrase of CERTAINTY_PHRASES) {
    const lowerPhrase = phrase.toLowerCase();
    let pos = 0;
    while ((pos = lower.indexOf(lowerPhrase, pos)) !== -1) {
      // Check if nearby probabilistic context exists (within 200 chars)
      const windowStart = Math.max(0, pos - 200);
      const windowEnd = Math.min(lower.length, pos + lowerPhrase.length + 200);
      const window = lower.slice(windowStart, windowEnd);

      const nearProbabilistic = PROBABILISTIC_CONTEXT.some(
        (ctx) => window.includes(ctx)
      );

      if (nearProbabilistic) {
        const evidenceStart = Math.max(0, pos - 80);
        const evidenceEnd = Math.min(text.length, pos + lowerPhrase.length + 80);
        certaintyMatches.push(text.slice(evidenceStart, evidenceEnd));
        triggerTokens.push(phrase);
      }
      pos += lowerPhrase.length;
    }
  }

  const count = certaintyMatches.length;
  if (count === 0) return flags;

  // Count hedges to reduce severity
  const hedgeCount = HEDGE_WORDS.filter((hw) => lower.includes(hw)).length;

  let bss = 0.3;
  if (count >= 3) bss = 0.45;
  if (count >= 5) bss = 0.6;
  if (count >= 8) bss = 0.75;

  // Reduce by hedges
  if (hedgeCount >= 2) bss = Math.max(0.1, bss - 0.15);
  if (hedgeCount >= 4) bss = Math.max(0.1, bss - 0.1);

  bss = Math.min(1, Math.max(0, bss));

  // Occurrence-native: emit one flag per evidence span
  const uniqueTriggers = [...new Set(triggerTokens)].slice(0, 6);
  for (const evidence of certaintyMatches.slice(0, 4)) {
    const si = findSentenceIndex(sentences, evidence);
    flags.push({
      code: 'EXEC_QUALIFIER_ABSENCE',
      sentenceIndex: si,
      evidenceSpans: [evidence],
      rawSeverity: bssToSeverity(bss),
      baseSeverityScore: bss,
      discourseRole: context.discourseRoles[si] || 'FORECAST',
      triggerTokens: uniqueTriggers,
      confidence: Math.min(1, bss + 0.15),
    });
  }

  return flags;
};
