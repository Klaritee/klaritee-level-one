import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation } from './_helpers';

const INSTITUTIONAL_PROXY_PHRASES = [
  'harvard study',
  'stanford study',
  'mit study',
  'yale study',
  'princeton study',
  'oxford study',
  'cambridge study',
  'berkeley study',
  'harvard researchers',
  'stanford researchers',
  'mit researchers',
  'yale researchers',
  'harvard scientists',
  'stanford scientists',
  'mit scientists',
  'harvard professor',
  'stanford professor',
  'mit professor',
  'ivy league',
  'top university',
  'top universities',
  'leading university',
  'leading universities',
  'prestigious university',
  'prestigious institution',
  'world-renowned',
  'world-class',
  'top-tier',
  'government study',
  'government research',
  'government report',
  'federal study',
  'federal research',
  'official study',
  'official report',
  'official data',
  'peer-reviewed',
  'peer reviewed',
  'published research',
  'published study',
  'journal study',
  'medical journal',
  'scientific journal',
  'lancet study',
  'nature study',
  'science journal',
];

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

export const detectBorrowedAuthority: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;
  const lowerText = text.toLowerCase();

  const uncitedMatches: string[] = [];
  const triggerTokens: string[] = [];

  for (const phrase of INSTITUTIONAL_PROXY_PHRASES) {
    const lowerPhrase = phrase.toLowerCase();
    let pos = 0;
    while ((pos = lowerText.indexOf(lowerPhrase, pos)) !== -1) {
      if (!hasNearbyCitation(text, pos, 200)) {
        const start = Math.max(0, pos - 50);
        const end = Math.min(text.length, pos + phrase.length + 100);
        uncitedMatches.push(text.slice(start, end));
        triggerTokens.push(phrase);
      }
      pos += phrase.length;
    }
  }

  const count = uncitedMatches.length;
  if (count === 0) return flags;

  let bss = 0.35;
  if (count >= 2) bss = 0.5;
  if (count >= 3) bss = 0.65;
  if (count >= 5) bss = 0.8;

  bss = Math.min(1, Math.max(0, bss));

  // Occurrence-native: emit one flag per evidence span
  const uniqueTriggers = [...new Set(triggerTokens)].slice(0, 6);
  for (const evidence of uncitedMatches.slice(0, 4)) {
    const si = findSentenceIndex(sentences, evidence);
    flags.push({
      code: 'EXEC_INSTITUTIONAL_PROXY',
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
