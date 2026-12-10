import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation } from './_helpers';

const ANECDOTAL_PHRASES = [
  'a friend of mine',
  'someone i know',
  'i know someone who',
  'my friend',
  'my colleague',
  'a colleague of mine',
  'i heard',
  'i was told',
  'someone told me',
  'a client of mine',
  'one of my clients',
  'a customer',
  'a guy i know',
  'this person i met',
  'i met someone',
  'personal experience',
  'in my experience',
  'from what i\'ve seen',
  'i\'ve seen cases',
  'i\'ve heard stories',
  'the other day',
];

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

export const detectStoryReplacingData: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;

  const matches = findPhraseMatches(text, ANECDOTAL_PHRASES, 100);
  const count = countPhrases(text, ANECDOTAL_PHRASES);
  if (count === 0) return flags;

  let bss = 0.35;
  if (count >= 3) bss = 0.55;
  if (count >= 5) bss = 0.75;
  if (count >= 8) bss = 0.9;

  bss = Math.min(1, Math.max(0, bss));

  const sentenceIndex = matches.length > 0
    ? findSentenceIndex(sentences, matches[0])
    : 0;

  const triggerTokens: string[] = [];
  for (const phrase of ANECDOTAL_PHRASES) {
    if (text.toLowerCase().includes(phrase.toLowerCase())) {
      triggerTokens.push(phrase);
    }
    if (triggerTokens.length >= 6) break;
  }

  flags.push({
    code: 'EXEC_ANECDOTAL_EVIDENCE_SUBSTITUTION',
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
