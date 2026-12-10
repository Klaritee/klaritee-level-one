import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation } from './_helpers';

const EMOTIONAL_INTENSIFIERS = [
  'shocking', 'devastating', 'catastrophic', 'incredible', 'amazing',
  'terrifying', 'alarming', 'unprecedented', 'explosive', 'revolutionary',
  'extraordinary', 'breathtaking', 'staggering', 'massive', 'enormous',
  'critical', 'dire', 'urgent', 'existential', 'monumental',
  'spectacular', 'phenomenal', 'transformative', 'disruptive',
  'groundbreaking', 'jaw-dropping', 'mind-blowing', 'earth-shattering',
  'game-changing', 'world-changing', 'life-changing',
];

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

function countIntensifiersInSentence(sentence: string): { count: number; matched: string[] } {
  const lowerSentence = sentence.toLowerCase();
  const matched: string[] = [];
  for (const word of EMOTIONAL_INTENSIFIERS) {
    if (lowerSentence.includes(word.toLowerCase())) {
      matched.push(word);
    }
  }
  return { count: matched.length, matched };
}

export const detectEmotionalLoading: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;

  const flaggedSentences: { index: number; sentence: string; matched: string[] }[] = [];
  const allTriggerTokens: string[] = [];

  for (let i = 0; i < sentences.length; i++) {
    const { count, matched } = countIntensifiersInSentence(sentences[i]);
    if (count >= 3) {
      flaggedSentences.push({ index: i, sentence: sentences[i], matched });
      allTriggerTokens.push(...matched);
    }
  }

  if (flaggedSentences.length === 0) return flags;

  let bss = 0.4;
  if (flaggedSentences.length >= 2) bss = 0.55;
  if (flaggedSentences.length >= 3) bss = 0.7;
  if (flaggedSentences.length >= 5) bss = 0.85;

  bss = Math.min(1, Math.max(0, bss));

  const sentenceIndex = flaggedSentences[0].index;

  flags.push({
    code: 'EXEC_EMOTIONAL_INTENSIFIER_CLUSTER',
    sentenceIndex,
    evidenceSpans: flaggedSentences.slice(0, 4).map(f => f.sentence),
    rawSeverity: bssToSeverity(bss),
    baseSeverityScore: bss,
    discourseRole: context.discourseRoles[sentenceIndex] || 'FACT_CLAIM',
    triggerTokens: [...new Set(allTriggerTokens)].slice(0, 6),
    confidence: Math.min(1, bss + 0.15),
  });

  return flags;
};
