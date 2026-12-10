import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation } from './_helpers';

const HISTORICAL_SHOCK_PHRASES = [
  'covid',
  'pandemic',
  '2008',
  'financial crisis',
  'great depression',
  'dot-com',
  'bubble',
  'black swan',
  'once in a generation',
  'once in a lifetime',
  'never seen before',
  'like nothing we\'ve seen',
  'unprecedented times',
  'historic moment',
  'turning point',
  'inflection point',
  'seismic shift',
  'wake-up call',
  'reckoning',
  'day of reckoning',
];

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

export const detectCrisisAnalogy: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;

  const matches = findPhraseMatches(text, HISTORICAL_SHOCK_PHRASES, 100);
  const count = countPhrases(text, HISTORICAL_SHOCK_PHRASES);
  if (count === 0) return flags;

  const hasCertainty = /will|definitely|certainly|undoubtedly|inevitab/i.test(text);
  let bss = 0.5;
  if (count >= 2) bss = 0.65;
  if (count >= 3) bss = 0.8;
  if (hasCertainty && count >= 2) bss = Math.min(1, bss + 0.15);

  bss = Math.min(1, Math.max(0, bss));

  const sentenceIndex = matches.length > 0
    ? findSentenceIndex(sentences, matches[0])
    : 0;

  const triggerTokens: string[] = [];
  for (const phrase of HISTORICAL_SHOCK_PHRASES) {
    if (text.toLowerCase().includes(phrase.toLowerCase())) {
      triggerTokens.push(phrase);
    }
    if (triggerTokens.length >= 6) break;
  }

  flags.push({
    code: 'EXEC_HISTORICAL_SHOCK_PARALLEL',
    sentenceIndex,
    evidenceSpans: matches.slice(0, 4),
    rawSeverity: bssToSeverity(bss),
    baseSeverityScore: bss,
    discourseRole: context.discourseRoles[sentenceIndex] || 'FACT_CLAIM',
    triggerTokens,
    confidence: Math.min(1, bss + 0.15),
  });

  return flags;
};
