import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation } from './_helpers';

const TIMEFRAME_PHRASES = [
  'since the low', 'since the bottom', 'since the trough',
  'since march 2020', 'since the pandemic', 'since the dip',
  'over the last quarter', 'in the past year', 'year to date',
  'since inception', 'since we started', 'from the beginning',
  'peak to peak', 'from our best', 'our strongest',
  'cherry-picked', 'carefully selected period',
];

const POSITIVE_FRAMING = [
  'growth', 'increase', 'improvement', 'gains', 'outperform',
  'exceeded', 'surpassed', 'beat', 'record', 'all-time high',
  'up', 'rose', 'climbed', 'soared', 'surged',
];

const TEMPORAL_PATTERNS = [
  /since\s+(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{4}/gi,
  /over\s+the\s+(?:past|last)\s+\d+\s+(?:months?|quarters?|years?|weeks?)/gi,
  /in\s+the\s+(?:past|last)\s+\d+\s+(?:months?|quarters?|years?|weeks?)/gi,
  /from\s+\w+\s+\d{4}\s+to\s+\w+\s+\d{4}/gi,
  /(?:year|quarter|month)-over-(?:year|quarter|month)/gi,
];

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

export const detectCherryPickedTimeframe: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;
  const lower = text.toLowerCase();

  // Find timeframe phrase matches
  const timeframeMatches = findPhraseMatches(text, TIMEFRAME_PHRASES, 100);
  const timeframeCount = countPhrases(text, TIMEFRAME_PHRASES);

  // Find temporal pattern matches
  const temporalMatches = findRegexMatches(text, TEMPORAL_PATTERNS, 100);

  const allTimeframeEvidence = [...timeframeMatches, ...temporalMatches];
  const totalTimeframeHits = timeframeCount + temporalMatches.length;

  if (totalTimeframeHits === 0) return flags;

  // Check for positive framing near timeframe mentions
  let positiveProximityCount = 0;
  const triggerTokens: string[] = [];

  for (const evidence of allTimeframeEvidence) {
    const lowerEvidence = evidence.toLowerCase();
    const hasPositive = POSITIVE_FRAMING.some((pf) => lowerEvidence.includes(pf));
    if (hasPositive) {
      positiveProximityCount++;
    }
  }

  // Also collect trigger tokens from matched timeframe phrases
  for (const phrase of TIMEFRAME_PHRASES) {
    if (lower.includes(phrase.toLowerCase())) {
      triggerTokens.push(phrase);
    }
    if (triggerTokens.length >= 6) break;
  }

  // If no positive framing near timeframes, lower concern
  if (positiveProximityCount === 0) {
    // Still flag if there are cherry-pick indicators
    const hasCherryPickSignal = lower.includes('cherry-picked') ||
      lower.includes('carefully selected period');
    if (!hasCherryPickSignal) return flags;
  }

  // Check for full-context signals that reduce suspicion
  const hasFullContext = /full\s+(?:year|period|cycle)|complete\s+(?:history|record)|since\s+(?:ipo|founding|listing)/i.test(text);
  const hasStandardReporting = /(?:fiscal|calendar)\s+year|annual\s+report|(?:10-k|10-q|annual\s+filing)/i.test(text);

  let bss = 0.35;
  if (totalTimeframeHits >= 2) bss = 0.5;
  if (totalTimeframeHits >= 4) bss = 0.65;
  if (positiveProximityCount >= 3) bss = Math.min(1, bss + 0.15);

  // Reduce if standard reporting context
  if (hasFullContext || hasStandardReporting) {
    bss = Math.max(0.1, bss - 0.2);
  }

  bss = Math.min(1, Math.max(0, bss));

  const sentenceIndex = allTimeframeEvidence.length > 0
    ? findSentenceIndex(sentences, allTimeframeEvidence[0])
    : 0;

  flags.push({
    code: 'EXEC_DATA_WINDOW_MANIPULATION',
    sentenceIndex,
    evidenceSpans: allTimeframeEvidence.slice(0, 4),
    rawSeverity: bssToSeverity(bss),
    baseSeverityScore: bss,
    discourseRole: context.discourseRoles[sentenceIndex] || 'FACT_CLAIM',
    triggerTokens: [...new Set(triggerTokens)].slice(0, 6),
    confidence: Math.min(1, bss + 0.15),
  });

  return flags;
};
