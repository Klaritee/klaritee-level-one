import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation } from './_helpers';

const BASELINE_SHIFT_PHRASES = [
  'compared to last year', 'compared to the previous', 'versus prior',
  'relative to', 'against our target', 'from a base of',
  'adjusted for', 'normalized', 'restated', 'rebased',
  'on a pro forma basis', 'excluding', 'if you strip out',
  'on an adjusted basis', 'non-gaap', 'organic growth',
  'like-for-like', 'same-store', 'comparable basis',
];

const BASELINE_DISCLOSURE_SIGNALS = [
  'baseline is', 'baseline was', 'base year', 'base period',
  'reference period', 'compared consistently', 'same methodology',
  'apples-to-apples', 'on the same basis', 'using the same',
];

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

export const detectShiftingBaseline: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;

  const matches = findPhraseMatches(text, BASELINE_SHIFT_PHRASES, 80);
  const count = countPhrases(text, BASELINE_SHIFT_PHRASES);
  if (count === 0) return flags;

  // Check for explicit baseline disclosure as mitigator
  const disclosureCount = countPhrases(text, BASELINE_DISCLOSURE_SIGNALS);
  const hasMitigation = disclosureCount > 0;

  let bss = 0.35;
  if (count >= 2) bss = 0.45;
  if (count >= 4) bss = 0.6;
  if (count >= 6) bss = 0.75;
  if (count >= 8) bss = 0.85;

  // Mitigate if explicit baseline disclosure is present
  if (hasMitigation) {
    bss = Math.max(0.2, bss - 0.15);
  }

  bss = Math.min(1, Math.max(0, bss));

  const triggerTokens: string[] = [];
  const lowerText = text.toLowerCase();
  for (const phrase of BASELINE_SHIFT_PHRASES) {
    if (lowerText.includes(phrase.toLowerCase())) {
      triggerTokens.push(phrase);
    }
  }

  const sentenceIndex = matches.length > 0
    ? findSentenceIndex(sentences, matches[0])
    : 0;

  flags.push({
    code: 'EXEC_BASELINE_SHIFT',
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
