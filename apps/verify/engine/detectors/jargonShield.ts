import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation } from './_helpers';

const JARGON_INDICATORS = [
  'synergy', 'synergies', 'leverage', 'leveraging', 'paradigm',
  'ecosystem', 'value proposition', 'deliverables', 'bandwidth',
  'scalability', 'monetize', 'monetization', 'verticalize',
  'operationalize', 'solutioning', 'ideation', 'delta',
  'holistic', 'granular', 'actionable', 'disintermediate',
  'thought leadership', 'best practices', 'core competency',
  'mission critical', 'bleeding edge', 'deep dive',
  'low-hanging fruit', 'move the needle', 'boil the ocean',
];

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

function averageWordLength(text: string): number {
  const words = text.split(/\s+/).filter(w => w.length > 0);
  if (words.length === 0) return 0;
  const totalChars = words.reduce((sum, w) => sum + w.replace(/[^a-zA-Z]/g, '').length, 0);
  return totalChars / words.length;
}

export const detectJargonShield: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;

  const jargonMatches = findPhraseMatches(text, JARGON_INDICATORS, 80);
  const jargonCount = countPhrases(text, JARGON_INDICATORS);
  const avgWordLen = averageWordLength(text);

  // Need at least some jargon presence
  if (jargonCount === 0 && avgWordLen <= 7) return flags;

  // Scale BSS from 0.3 to 0.8
  let bss = 0.3;

  // Add for jargon count
  bss += Math.min(0.3, jargonCount * 0.04);

  // Add for high average word length (>7 chars avg = suspicious)
  if (avgWordLen > 7) {
    bss += Math.min(0.2, (avgWordLen - 7) * 0.1);
  }

  bss = Math.min(0.8, Math.max(0, bss));

  // Only flag if BSS is meaningful
  if (bss < 0.2) return flags;

  // Collect trigger tokens
  const triggerTokens: string[] = [];
  const lowerText = text.toLowerCase();
  for (const phrase of JARGON_INDICATORS) {
    if (lowerText.includes(phrase.toLowerCase())) {
      triggerTokens.push(phrase);
    }
  }

  const sentenceIndex = jargonMatches.length > 0
    ? findSentenceIndex(sentences, jargonMatches[0])
    : 0;

  flags.push({
    code: 'EXEC_LANGUAGE_COMPLEXITY_SMOKESCREEN',
    sentenceIndex,
    evidenceSpans: jargonMatches.slice(0, 4),
    rawSeverity: bssToSeverity(bss),
    baseSeverityScore: bss,
    discourseRole: context.discourseRoles[sentenceIndex] || 'FACT_CLAIM',
    triggerTokens: [...new Set(triggerTokens)].slice(0, 6),
    confidence: Math.min(1, bss + 0.1),
  });

  return flags;
};
