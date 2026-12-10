import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation } from './_helpers';

const ALIGNMENT_PHRASES = [
  'aligned with stakeholders', 'aligned with shareholders',
  'aligned with our mission', 'aligned with our values',
  'in the best interest of', 'for the benefit of',
  'stakeholder value', 'shareholder value', 'customer-centric',
  'employee-first', 'community-focused', 'sustainability-focused',
  'esg aligned', 'dei committed', 'purpose-driven',
  'socially responsible', 'environmentally conscious',
  'committed to diversity', 'committed to inclusion',
  'committed to sustainability', 'net zero commitment',
];

const MECHANISM_PROOF = [
  'through our program', 'via our initiative', 'as evidenced by',
  'as demonstrated by', 'measured by', 'tracked through',
  'our kpi', 'our metrics show', 'our scorecard',
  'audited by', 'verified by', 'certified by',
  'third-party assessment', 'independent review',
];

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

export const detectUnprovenAlignmentClaim: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;

  const alignmentMatches = findPhraseMatches(text, ALIGNMENT_PHRASES, 80);
  if (alignmentMatches.length === 0) return flags;

  const alignmentCount = countPhrases(text, ALIGNMENT_PHRASES);
  const mechanismCount = countPhrases(text, MECHANISM_PROOF);

  // Flag alignment phrases that lack nearby mechanism proof
  // Check per-sentence for proximity
  let unprovenCount = 0;
  const unprovenEvidence: string[] = [];

  for (let i = 0; i < sentences.length; i++) {
    const sentence = sentences[i];
    const lowerSentence = sentence.toLowerCase();
    const hasAlignment = ALIGNMENT_PHRASES.some(p => lowerSentence.includes(p.toLowerCase()));
    if (!hasAlignment) continue;

    // Check this sentence and adjacent sentences for mechanism proof
    const contextWindow = [
      sentences[i - 1] || '',
      sentence,
      sentences[i + 1] || '',
    ].join(' ').toLowerCase();

    const hasMechanism = MECHANISM_PROOF.some(p => contextWindow.includes(p.toLowerCase()));
    if (!hasMechanism) {
      unprovenCount++;
      unprovenEvidence.push(sentence.slice(0, 200));
    }
  }

  if (unprovenCount === 0) return flags;

  // 0.35 base, scale with count
  let bss = 0.35 + Math.min(0.4, (unprovenCount - 1) * 0.06);
  bss = Math.min(1, Math.max(0, bss));

  // Collect trigger tokens
  const triggerTokens: string[] = [];
  const lowerText = text.toLowerCase();
  for (const phrase of ALIGNMENT_PHRASES) {
    if (lowerText.includes(phrase.toLowerCase())) {
      triggerTokens.push(phrase);
    }
  }

  const sentenceIndex = unprovenEvidence.length > 0
    ? findSentenceIndex(sentences, unprovenEvidence[0])
    : 0;

  flags.push({
    code: 'EXEC_ALIGNMENT_ASSERTION_NO_PROOF',
    sentenceIndex,
    evidenceSpans: unprovenEvidence.slice(0, 4),
    rawSeverity: bssToSeverity(bss),
    baseSeverityScore: bss,
    discourseRole: context.discourseRoles[sentenceIndex] || 'FACT_CLAIM',
    triggerTokens: [...new Set(triggerTokens)].slice(0, 6),
    confidence: Math.min(1, bss + 0.1),
  });

  return flags;
};
