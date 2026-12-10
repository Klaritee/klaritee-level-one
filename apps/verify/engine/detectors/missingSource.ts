import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation } from './_helpers';

const UNNAMED_EXPERT_PHRASES = [
  'experts say', 'experts agree', 'experts believe', 'experts warn',
  'experts predict', 'according to experts', 'leading experts', 'top experts',
  'studies show', 'studies suggest', 'studies indicate',
  'studies have shown', 'studies have found',
  'research shows', 'research suggests', 'research indicates',
  'research has shown', 'research has found',
  'scientists say', 'scientists believe', 'scientists warn', 'scientists agree',
  'researchers say', 'researchers found', 'researchers believe',
  'analysts say', 'analysts believe', 'analysts predict',
  'economists say', 'economists believe', 'economists predict',
  'doctors say', 'doctors recommend', 'doctors agree',
  'psychologists say',
  'data shows', 'data suggests', 'data indicates',
  'evidence shows', 'evidence suggests',
  'the science says', 'the science is clear',
  'the data is clear', 'the research is clear',
];

const SOURCE_OPACITY_PHRASES = [
  'studies show', 'research shows', 'data shows', 'evidence shows',
  'reports indicate', 'surveys show', 'findings suggest',
  'it has been shown', 'it has been demonstrated', 'it is well documented',
  'the literature shows', 'peer-reviewed research',
  'independent analysis', 'third-party verification',
];

// Merge and deduplicate
const ALL_OPACITY_PHRASES = [
  ...new Set([...UNNAMED_EXPERT_PHRASES, ...SOURCE_OPACITY_PHRASES]),
];

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

export const detectMissingSource: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;
  const lowerText = text.toLowerCase();

  const uncitedMatches: string[] = [];
  const triggerTokens: string[] = [];

  for (const phrase of ALL_OPACITY_PHRASES) {
    const lowerPhrase = phrase.toLowerCase();
    let pos = 0;
    while ((pos = lowerText.indexOf(lowerPhrase, pos)) !== -1) {
      if (!hasNearbyCitation(text, pos, 150)) {
        const start = Math.max(0, pos - 60);
        const end = Math.min(text.length, pos + phrase.length + 80);
        uncitedMatches.push(text.slice(start, end));
        triggerTokens.push(phrase);
      }
      pos += phrase.length;
    }
  }

  const count = uncitedMatches.length;
  if (count === 0) return flags;

  let bss = 0.3;
  if (count >= 2) bss = 0.5;
  if (count >= 4) bss = 0.7;
  if (count >= 6) bss = 0.85;
  if (count >= 8) bss = 0.95;

  bss = Math.min(1, Math.max(0, bss));

  // Occurrence-native: emit one flag per evidence span
  const uniqueTriggers = [...new Set(triggerTokens)].slice(0, 6);
  for (const evidence of uncitedMatches.slice(0, 4)) {
    const si = findSentenceIndex(sentences, evidence);
    flags.push({
      code: 'EXEC_SOURCE_OPACITY',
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
