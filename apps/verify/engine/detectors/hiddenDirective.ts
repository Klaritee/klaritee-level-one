import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation } from './_helpers';

const NORMATIVE_PHRASES = [
  'we must', 'we need to', 'we should', 'we have to', 'we ought to',
  'it is imperative', 'it is essential', 'it is critical that',
  'it is our duty', 'it is our responsibility', 'it is our obligation',
  'the right thing to do', 'morally', 'ethically',
  'any responsible', 'no responsible', 'irresponsible to',
  'unconscionable', 'unacceptable', 'indefensible',
  'failure to act', 'cannot afford to', 'cannot stand by',
  'we owe it to', 'for the sake of', 'for future generations',
];

const POLICY_COMPLIANCE_CONTEXT = [
  'compliance', 'regulatory', 'regulation', 'statute', 'legal requirement',
  'policy', 'mandate', 'mandated', 'required by law', 'legally required',
  'sec filing', 'gaap', 'ifrs', 'sox', 'sarbanes-oxley',
];

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

export const detectHiddenDirective: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;

  const normativeMatches = findPhraseMatches(text, NORMATIVE_PHRASES, 80);
  if (normativeMatches.length === 0) return flags;

  const normativeCount = countPhrases(text, NORMATIVE_PHRASES);

  // 0.3 base, scale with count
  let bss = 0.3 + Math.min(0.4, (normativeCount - 1) * 0.06);

  // Reduce if in policy/compliance context
  const complianceCount = countPhrases(text, POLICY_COMPLIANCE_CONTEXT);
  if (complianceCount > 0) {
    bss -= Math.min(0.15, complianceCount * 0.05);
  }

  bss = Math.min(1, Math.max(0, bss));

  // Collect trigger tokens
  const triggerTokens: string[] = [];
  const lowerText = text.toLowerCase();
  for (const phrase of NORMATIVE_PHRASES) {
    if (lowerText.includes(phrase.toLowerCase())) {
      triggerTokens.push(phrase);
    }
  }

  const sentenceIndex = findSentenceIndex(sentences, normativeMatches[0]);

  flags.push({
    code: 'EXEC_NORMATIVE_IMPERATIVE',
    sentenceIndex,
    evidenceSpans: normativeMatches.slice(0, 4),
    rawSeverity: bssToSeverity(bss),
    baseSeverityScore: bss,
    discourseRole: context.discourseRoles[sentenceIndex] || 'FACT_CLAIM',
    triggerTokens: [...new Set(triggerTokens)].slice(0, 6),
    confidence: Math.min(1, bss + 0.1),
  });

  return flags;
};
