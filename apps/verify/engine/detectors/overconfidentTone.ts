import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation } from './_helpers';

const CONFIDENCE_PHRASES = [
  'without question', 'without a doubt', 'undeniably', 'unquestionably',
  'it is certain', 'there is no doubt', 'clearly', 'obviously',
  'make no mistake', 'rest assured', 'i can guarantee',
  'absolutely', 'definitively', 'conclusively', 'indisputably',
  'beyond question', 'beyond doubt', 'there is no question',
  'we are confident', 'we are certain', 'i am confident',
  'guaranteed', 'certain to', 'sure to', 'will definitely',
  'will certainly', 'will undoubtedly', 'will inevitably',
];

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

export const detectOverconfidentTone: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;

  const matches = findPhraseMatches(text, CONFIDENCE_PHRASES, 80);
  const count = countPhrases(text, CONFIDENCE_PHRASES);
  if (count === 0) return flags;

  // Check for nearby evidence/citation presence as mitigator
  let uncitedCount = 0;
  const lowerText = text.toLowerCase();
  const triggerTokens: string[] = [];

  for (const phrase of CONFIDENCE_PHRASES) {
    const lowerPhrase = phrase.toLowerCase();
    let pos = 0;
    while ((pos = lowerText.indexOf(lowerPhrase, pos)) !== -1) {
      if (!hasNearbyCitation(text, pos, 200)) {
        uncitedCount++;
      }
      triggerTokens.push(phrase);
      pos += phrase.length;
    }
  }

  // Base BSS on confidence phrase count, adjusted by citation presence
  let bss = 0.3;
  if (count >= 2) bss = 0.4;
  if (count >= 4) bss = 0.55;
  if (count >= 6) bss = 0.7;
  if (count >= 8) bss = 0.85;

  // Higher BSS if most confidence phrases lack nearby data/citations
  if (uncitedCount > 0 && count > 0) {
    const uncitedRatio = uncitedCount / count;
    if (uncitedRatio >= 0.75) {
      bss = Math.min(1, bss + 0.15);
    } else if (uncitedRatio >= 0.5) {
      bss = Math.min(1, bss + 0.08);
    }
  }

  // Mitigate if most phrases have nearby citations
  if (uncitedCount === 0) {
    bss = Math.max(0.15, bss - 0.15);
  }

  bss = Math.min(1, Math.max(0, bss));

  // Occurrence-native: emit one flag per evidence span
  const uniqueTriggers = [...new Set(triggerTokens)].slice(0, 6);
  for (const evidence of matches.slice(0, 4)) {
    const si = findSentenceIndex(sentences, evidence);
    flags.push({
      code: 'EXEC_CONFIDENCE_OVERLAY',
      sentenceIndex: si,
      evidenceSpans: [evidence],
      rawSeverity: bssToSeverity(bss),
      baseSeverityScore: bss,
      discourseRole: context.discourseRoles[si] || 'FACT_CLAIM',
      triggerTokens: uniqueTriggers,
      confidence: Math.min(1, bss + 0.15),
    });
  }

  return flags;
};
