import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation } from './_helpers';

const FEAR_PHRASES = [
  'if we don\'t act', 'before it\'s too late', 'while we still can',
  'running out of time', 'window is closing', 'last chance',
  'now or never', 'once in a lifetime', 'limited time',
  'only a few left', 'spots are filling', 'don\'t miss out',
  'falling behind', 'competitors are ahead', 'being left behind',
  'risk losing', 'at risk of', 'in danger of',
  'catastrophic', 'devastating', 'irreversible',
  'existential threat', 'survival depends', 'sink or swim',
];

const GREED_PHRASES = [
  'massive opportunity', 'once in a generation', 'unprecedented returns',
  'guaranteed returns', 'risk-free', 'can\'t lose',
  'early mover advantage', 'first mover', 'ground floor',
  'before everyone else', 'ahead of the curve', 'insider access',
  'exclusive opportunity', 'limited availability', 'act fast',
];

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

export const detectFearScarcityLever: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;

  const fearMatches = findPhraseMatches(text, FEAR_PHRASES, 80);
  const greedMatches = findPhraseMatches(text, GREED_PHRASES, 80);

  if (fearMatches.length === 0 && greedMatches.length === 0) return flags;

  const fearCount = countPhrases(text, FEAR_PHRASES);
  const greedCount = countPhrases(text, GREED_PHRASES);
  const totalCount = fearCount + greedCount;
  const hasBoth = fearCount > 0 && greedCount > 0;

  // 0.4 base per match, scale with count. Higher if combined fear+greed
  let bss = 0.4 + Math.min(0.4, (totalCount - 1) * 0.05);
  if (hasBoth) {
    bss += 0.15; // Combined fear+greed is more manipulative
  }

  bss = Math.min(1, Math.max(0, bss));

  const allEvidence = [...fearMatches, ...greedMatches];

  // Collect trigger tokens
  const triggerTokens: string[] = [];
  const lowerText = text.toLowerCase();
  for (const phrases of [FEAR_PHRASES, GREED_PHRASES]) {
    for (const phrase of phrases) {
      if (lowerText.includes(phrase.toLowerCase())) {
        triggerTokens.push(phrase);
      }
    }
  }

  // Occurrence-native: emit one flag per evidence span
  const uniqueTriggers = [...new Set(triggerTokens)].slice(0, 6);
  for (const evidence of allEvidence.slice(0, 4)) {
    const si = findSentenceIndex(sentences, evidence);
    flags.push({
      code: 'EXEC_FEAR_OR_GREED_TRIGGER',
      sentenceIndex: si,
      evidenceSpans: [evidence],
      rawSeverity: bssToSeverity(bss),
      baseSeverityScore: bss,
      discourseRole: context.discourseRoles[si] || 'FACT_CLAIM',
      triggerTokens: uniqueTriggers,
      confidence: Math.min(1, bss + 0.1),
    });
  }

  return flags;
};
