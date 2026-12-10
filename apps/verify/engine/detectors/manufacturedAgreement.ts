import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation } from './_helpers';

const CONSENSUS_PHRASES = [
  'everyone knows', 'everyone agrees', 'everyone understands',
  'everybody knows', 'we all know', 'as we all know',
  'it\'s widely accepted', 'it\'s widely known', 'it\'s widely understood',
  'it\'s well known', 'it\'s well established', 'it\'s common knowledge',
  'it\'s generally accepted', 'it\'s universally accepted',
  'it\'s universally acknowledged',
  'no one disputes', 'no one denies', 'no one questions',
  'no serious person', 'no reasonable person', 'no credible person',
  'any reasonable person', 'any thinking person', 'any intelligent person',
  'the consensus is', 'the consensus view', 'scientific consensus',
  'broad consensus', 'overwhelming consensus',
  'there\'s no debate', 'the science is settled', 'it\'s settled science',
  'this is not controversial', 'this is not disputed',
  'beyond dispute', 'beyond question',
  'unquestionably', 'undeniably', 'indisputably',
  'obviously true', 'self-evident', 'goes without saying',
  'needless to say', 'of course',
];

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

export const detectManufacturedAgreement: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;

  const matches = findPhraseMatches(text, CONSENSUS_PHRASES, 80);
  const count = countPhrases(text, CONSENSUS_PHRASES);
  if (count === 0) return flags;

  let bss = 0.4;
  if (count >= 2) bss = 0.55;
  if (count >= 3) bss = 0.7;
  if (count >= 5) bss = 0.85;

  bss = Math.min(1, Math.max(0, bss));

  const triggerTokens: string[] = [];
  const lowerText = text.toLowerCase();
  for (const phrase of CONSENSUS_PHRASES) {
    if (lowerText.includes(phrase.toLowerCase())) {
      triggerTokens.push(phrase);
    }
  }

  const sentenceIndex = matches.length > 0
    ? findSentenceIndex(sentences, matches[0])
    : 0;

  flags.push({
    code: 'EXEC_CONSENSUS_MANUFACTURING',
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
