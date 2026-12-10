import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation } from './_helpers';
import { hasFinancialDecisionContext } from './_helpers';

const SCORING_LANGUAGE = [
  'score',
  'scored',
  'scoring',
  'weighted',
  'criteria',
  'ranked',
  'ranking',
  'rating',
  'rated',
  'out of 5',
  'out of 10',
  'out of 100',
  'evaluation matrix',
  'scorecard',
];

const SCORING_NUMERIC_PATTERNS = [
  /\b\d+(?:\.\d+)?\s*(?:\/|out\s+of)\s*(?:5|10|100)\b/gi,
  /\b(?:score|rating|grade)\s*(?::|of|=)\s*\d+(?:\.\d+)?/gi,
];

const METHODOLOGY_SIGNALS = [
  'methodology',
  'weights',
  'rubric',
  'sample size',
  'evaluators',
  'n=',
  'n =',
  'based on criteria defined',
  'criteria defined as',
  'scoring method',
  'evaluation framework',
  'assessment framework',
];

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

export const detectUnsubstantiatedRanking: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;
  const lowerText = text.toLowerCase();

  // Detect scoring language
  let scoringDetected = false;
  const scoringEvidence: string[] = [];
  const triggerTokens: string[] = [];

  for (const signal of SCORING_LANGUAGE) {
    if (lowerText.includes(signal.toLowerCase())) {
      scoringDetected = true;
      const matches = findPhraseMatches(text, [signal], 80);
      scoringEvidence.push(...matches);
      triggerTokens.push(signal);
    }
  }

  // Also check numeric score patterns
  for (const pattern of SCORING_NUMERIC_PATTERNS) {
    const regex = new RegExp(pattern.source, pattern.flags);
    if (regex.test(text)) {
      scoringDetected = true;
      const matches = findRegexMatches(text, [pattern], 80);
      scoringEvidence.push(...matches);
    }
  }

  if (!scoringDetected) return flags;

  // Check for methodology disclosure
  const hasMethodology = METHODOLOGY_SIGNALS.some((signal) =>
    lowerText.includes(signal.toLowerCase())
  );

  if (hasMethodology) return flags;

  // Scoring present, methodology absent -> flag
  const isFinancialContext = hasFinancialDecisionContext(text);
  let bss = isFinancialContext ? 0.65 : 0.45;

  bss = Math.min(1, Math.max(0, bss));

  const sentenceIndex = scoringEvidence.length > 0
    ? findSentenceIndex(sentences, scoringEvidence[0])
    : 0;

  flags.push({
    code: 'EXEC_SCORING_WITHOUT_METHODOLOGY',
    sentenceIndex,
    evidenceSpans: scoringEvidence.slice(0, 4),
    rawSeverity: bssToSeverity(bss),
    baseSeverityScore: bss,
    discourseRole: context.discourseRoles[sentenceIndex] || 'FACT_CLAIM',
    triggerTokens: [...new Set(triggerTokens)].slice(0, 6),
    confidence: Math.min(1, bss + 0.15),
  });

  return flags;
};
