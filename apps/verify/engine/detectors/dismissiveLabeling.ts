import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation } from './_helpers';

const DISMISSIVE_LABELING_PHRASES = [
  'conspiracy theory', 'conspiracy theorist', 'conspiracy theorists',
  'tinfoil hat', 'flat earther', 'science denier', 'climate denier',
  'denier', 'deniers', 'denialism',
  'anti-science', 'anti-intellectual',
  'uneducated', 'uninformed', 'misinformed',
  'disinformation', 'misinformation', 'fake news',
  'junk science', 'pseudoscience', 'pseudo-science',
  'fringe theory', 'fringe view', 'fringe belief',
  'crackpot', 'quack', 'charlatan', 'snake oil',
  'grifter', 'shill', 'astroturf',
  'propaganda', 'talking points', 'parroting',
  'kool-aid', 'drank the kool-aid', 'brainwashed',
  'cult', 'cultish', 'fanboy', 'zealot', 'ideologue',
];

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

export const detectDismissiveLabeling: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;

  const matches = findPhraseMatches(text, DISMISSIVE_LABELING_PHRASES, 100);
  const count = countPhrases(text, DISMISSIVE_LABELING_PHRASES);
  if (count === 0) return flags;

  let bss = 0.45;
  if (count >= 2) bss = 0.6;
  if (count >= 3) bss = 0.75;
  if (count >= 5) bss = 0.9;

  bss = Math.min(1, Math.max(0, bss));

  const triggerTokens: string[] = [];
  const lowerText = text.toLowerCase();
  for (const phrase of DISMISSIVE_LABELING_PHRASES) {
    if (lowerText.includes(phrase.toLowerCase())) {
      triggerTokens.push(phrase);
    }
  }

  const sentenceIndex = matches.length > 0
    ? findSentenceIndex(sentences, matches[0])
    : 0;

  flags.push({
    code: 'EXEC_DISMISSIVE_LABELING',
    sentenceIndex,
    evidenceSpans: matches.slice(0, 4),
    rawSeverity: bssToSeverity(bss),
    baseSeverityScore: bss,
    discourseRole: context.discourseRoles[sentenceIndex] || 'FACT_CLAIM',
    triggerTokens: [...new Set(triggerTokens)].slice(0, 6),
    confidence: Math.min(1, bss + 0.15),
  });

  return flags;
};
