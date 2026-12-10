import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation } from './_helpers';

const TESTIMONIAL_STACK_PHRASES = [
  'my family',
  'my friends',
  'my colleagues',
  'my team',
  'everyone i know',
  'everyone i talk to',
  'everyone around me',
  'people i respect',
  'people i trust',
  'smart people',
  'the people i care about',
  'loved ones',
  'my network',
  'my circle',
  'my peers',
  'fellow',
  'other founders',
];

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

export const detectSocialProofSubstitution: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;

  const matches = findPhraseMatches(text, TESTIMONIAL_STACK_PHRASES, 100);
  const count = countPhrases(text, TESTIMONIAL_STACK_PHRASES);
  if (count === 0) return flags;

  const hasAmplifier = /all|every|everyone|unanimous|without exception/i.test(text);
  let bss = 0.5;
  if (count >= 3) bss = 0.7;
  if (count >= 5) bss = 0.85;
  if (hasAmplifier) bss = Math.min(1, bss + 0.15);

  bss = Math.min(1, Math.max(0, bss));

  const sentenceIndex = matches.length > 0
    ? findSentenceIndex(sentences, matches[0])
    : 0;

  const triggerTokens: string[] = [];
  for (const phrase of TESTIMONIAL_STACK_PHRASES) {
    if (text.toLowerCase().includes(phrase.toLowerCase())) {
      triggerTokens.push(phrase);
    }
    if (triggerTokens.length >= 6) break;
  }

  flags.push({
    code: 'EXEC_TESTIMONIAL_STACK',
    sentenceIndex,
    evidenceSpans: matches.slice(0, 4),
    rawSeverity: bssToSeverity(bss),
    baseSeverityScore: bss,
    discourseRole: context.discourseRoles[sentenceIndex] || 'ANECDOTE',
    triggerTokens,
    confidence: Math.min(1, bss + 0.15),
  });

  return flags;
};
