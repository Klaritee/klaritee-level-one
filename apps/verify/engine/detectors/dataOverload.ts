import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation, countNumericValues } from './_helpers';

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

export const detectDataOverload: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];

  // Count numeric values per sentence, flag high-density sentences without explanatory text
  const EXPLANATORY_WORDS = [
    'because', 'due to', 'driven by', 'resulting from', 'caused by',
    'reflects', 'indicates', 'suggests', 'means', 'implies',
    'explained by', 'attributable to', 'as a result of',
  ];

  let flaggedSentences: Array<{ index: number; text: string; numericCount: number; bss: number }> = [];

  for (let i = 0; i < sentences.length; i++) {
    const sentence = sentences[i];
    const numericCount = countNumericValues(sentence);

    if (numericCount <= 5) continue; // Only flag very high density (>5 numbers per sentence)

    // Check for explanatory text
    const lowerSentence = sentence.toLowerCase();
    const hasExplanation = EXPLANATORY_WORDS.some(word => lowerSentence.includes(word));

    // Calculate word count for ratio
    const wordCount = sentence.split(/\s+/).length;
    const numericDensity = numericCount / Math.max(1, wordCount);

    // BSS based on ratio of numeric density to explanatory text
    let bss = 0.3 + Math.min(0.5, numericDensity * 2);
    if (hasExplanation) {
      bss -= 0.15; // Reduce if explanatory text present
    }
    bss = Math.min(1, Math.max(0, bss));

    if (bss >= 0.2) {
      flaggedSentences.push({ index: i, text: sentence, numericCount, bss });
    }
  }

  if (flaggedSentences.length === 0) return flags;

  // Sort by BSS descending and take the top ones
  flaggedSentences.sort((a, b) => b.bss - a.bss);

  for (const flagged of flaggedSentences.slice(0, 3)) {
    flags.push({
      code: 'EXEC_METRIC_DENSITY_IMBALANCE',
      sentenceIndex: flagged.index,
      evidenceSpans: [flagged.text.slice(0, 200)],
      rawSeverity: bssToSeverity(flagged.bss),
      baseSeverityScore: flagged.bss,
      discourseRole: context.discourseRoles[flagged.index] || 'FACT_CLAIM',
      triggerTokens: [`${flagged.numericCount} numeric values`],
      confidence: Math.min(1, flagged.bss + 0.1),
    });
  }

  return flags;
};
