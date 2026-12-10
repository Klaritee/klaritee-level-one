import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation } from './_helpers';

const SLIPPERY_SLOPE_PHRASES = [
  'will lead to', 'will inevitably lead', 'leads to', 'leading to',
  'which leads to', 'which will lead to',
  'and then', 'and before you know it', 'before long',
  'next thing you know', 'soon enough',
  'it\'s only a matter of time',
  'once you start', 'once we start', 'once this happens',
  'if we allow', 'if we let', 'if we permit',
  'if this continues', 'if this goes on',
  'where does it end', 'where will it end',
  'slippery slope', 'thin end of the wedge',
  'camel\'s nose', 'foot in the door',
  'open the floodgates', 'open the door to', 'opens the door',
  'pave the way for', 'set a precedent', 'sets a dangerous precedent',
  'domino effect', 'chain reaction', 'snowball effect',
  'cascade', 'spiral', 'downward spiral',
  'race to the bottom', 'point of no return', 'no turning back',
  'can\'t put the genie back', 'pandora\'s box',
  'unintended consequences',
];

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

export const detectSlipperySlope: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;

  const matches = findPhraseMatches(text, SLIPPERY_SLOPE_PHRASES, 120);
  const count = countPhrases(text, SLIPPERY_SLOPE_PHRASES);
  if (count === 0) return flags;

  const hasCatastrophe = /disaster|catastrophe|collapse|destruction|ruin|doom|end of|death of|extinction|apocalypse|nightmare|hellscape|dystopia/i.test(text);
  const chainMatches = text.match(/\b(then|leads? to|results? in|causes?|triggers?)\b/gi) || [];
  const hasChain = chainMatches.length >= 3;

  let bss = 0.35;
  if (count >= 2) bss = 0.5;
  if (count >= 3) bss = 0.65;
  if (count >= 5) bss = 0.8;
  if (hasCatastrophe) bss = Math.min(1, bss + 0.15);
  if (hasChain) bss = Math.min(1, bss + 0.1);

  bss = Math.min(1, Math.max(0, bss));

  const triggerTokens: string[] = [];
  const lowerText = text.toLowerCase();
  for (const phrase of SLIPPERY_SLOPE_PHRASES) {
    if (lowerText.includes(phrase.toLowerCase())) {
      triggerTokens.push(phrase);
    }
  }

  const sentenceIndex = matches.length > 0
    ? findSentenceIndex(sentences, matches[0])
    : 0;

  flags.push({
    code: 'EXEC_SLIPPERY_SLOPE',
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
