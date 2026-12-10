import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation } from './_helpers';

const POSITIVE_FRAMING = [
  'strong performance', 'exceeded expectations', 'record results',
  'significant growth', 'robust demand', 'accelerating momentum',
  'positive outlook', 'optimistic', 'confident', 'well-positioned',
  'on track', 'ahead of schedule', 'outperformed',
];

const RISK_DISCLOSURE = [
  'risk', 'risks', 'challenge', 'challenges', 'headwind',
  'uncertainty', 'uncertain', 'downside', 'limitation',
  'caveat', 'concern', 'however', 'although', 'despite',
  'weakness', 'vulnerability', 'threat', 'issue', 'issues',
];

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

export const detectTransparencyGap: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;

  const positiveCount = countPhrases(text, POSITIVE_FRAMING);
  const riskCount = countPhrases(text, RISK_DISCLOSURE);

  // Only flag if positive framing count >> risk disclosure count (ratio > 5:1)
  if (positiveCount === 0) return flags;
  if (riskCount > 0 && positiveCount / riskCount <= 5) return flags;
  // Also flag if there are zero risk disclosures but positive framing exists
  if (riskCount > 0 && positiveCount <= 5) return flags;

  const ratio = riskCount === 0 ? positiveCount : positiveCount / riskCount;

  // BSS scales with imbalance ratio
  let bss = 0.3 + Math.min(0.5, (ratio - 5) * 0.03);
  bss = Math.min(1, Math.max(0, bss));

  const positiveMatches = findPhraseMatches(text, POSITIVE_FRAMING, 80);

  // Collect trigger tokens
  const triggerTokens: string[] = [];
  const lowerText = text.toLowerCase();
  for (const phrase of POSITIVE_FRAMING) {
    if (lowerText.includes(phrase.toLowerCase())) {
      triggerTokens.push(phrase);
    }
  }

  // Occurrence-native: emit one flag per evidence span
  const uniqueTriggers = [...new Set(triggerTokens)].slice(0, 6);
  for (const evidence of positiveMatches.slice(0, 4)) {
    const si = findSentenceIndex(sentences, evidence);
    flags.push({
      code: 'EXEC_TRANSPARENCY_GAP',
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
