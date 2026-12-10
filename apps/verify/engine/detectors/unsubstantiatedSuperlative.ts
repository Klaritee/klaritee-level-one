import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation } from './_helpers';

const SUPERLATIVE_PHRASES = [
  'the best',
  'the worst',
  'the most',
  'the least',
  'the only',
  'the first',
  'the greatest',
  'the fastest',
  'the biggest',
  'the largest',
  'unprecedented',
  'unparalleled',
  'unmatched',
  'revolutionary',
  'groundbreaking',
  'game-changing',
  'industry-leading',
  'world-class',
  'best-in-class',
  'state-of-the-art',
  'cutting-edge',
  'next-generation',
  'bleeding edge',
  'paradigm shift',
  'disruptive',
  'exponential',
  'massive',
  'huge',
  'enormous',
  'incredible',
  'amazing',
  'remarkable',
];

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

export const detectUnsubstantiatedSuperlative: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;

  const count = countPhrases(text, SUPERLATIVE_PHRASES);
  if (count === 0) return flags;

  const hasEvidence = /\d+%|compared to|versus|vs\.|benchmark|measured|ranked/i.test(text);
  let bss = hasEvidence ? 0.2 : 0.5;
  if (count >= 5) bss = hasEvidence ? 0.35 : 0.65;
  if (count >= 10) bss = hasEvidence ? 0.5 : 0.85;

  bss = Math.min(1, Math.max(0, bss));

  const matches = findPhraseMatches(text, SUPERLATIVE_PHRASES, 80);

  const sentenceIndex = matches.length > 0
    ? findSentenceIndex(sentences, matches[0])
    : 0;

  const triggerTokens: string[] = [];
  for (const phrase of SUPERLATIVE_PHRASES) {
    if (text.toLowerCase().includes(phrase.toLowerCase())) {
      triggerTokens.push(phrase);
    }
    if (triggerTokens.length >= 6) break;
  }

  // Occurrence-native: emit one flag per evidence span
  for (const evidence of matches.slice(0, 4)) {
    const si = findSentenceIndex(sentences, evidence);
    flags.push({
      code: 'EXEC_SUPERLATIVE_WITHOUT_EVIDENCE',
      sentenceIndex: si,
      evidenceSpans: [evidence],
      rawSeverity: bssToSeverity(bss),
      baseSeverityScore: bss,
      discourseRole: context.discourseRoles[si] || 'FACT_CLAIM',
      triggerTokens,
      confidence: Math.min(1, bss + 0.15),
    });
  }

  return flags;
};
