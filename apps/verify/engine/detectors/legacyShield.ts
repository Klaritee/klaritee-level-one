import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation } from './_helpers';

const LEGACY_SHIELD_PHRASES = [
  'for over', 'for more than', 'since 19', 'since 20',
  'years of experience', 'decades of experience', 'track record',
  'trusted name', 'trusted brand', 'trusted partner',
  'industry leader', 'market leader', 'established leader',
  'proven track record', 'long-standing', 'longstanding',
  'heritage', 'legacy', 'tradition', 'reputation',
  'our history', 'our experience', 'our expertise shows',
  'as a leader in', 'as the leading', 'as pioneers',
  'founded in', 'established in', 'serving since',
];

const EVIDENCE_SUBSTITUTION_MARKERS = [
  'which is why', 'that\'s why', 'so you can trust',
  'you can count on', 'you can rely on', 'speaks for itself',
  'need no introduction', 'needs no explanation',
  'proven', 'battle-tested', 'time-tested',
];

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

export const detectLegacyShield: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;

  const legacyMatches = findPhraseMatches(text, LEGACY_SHIELD_PHRASES, 80);
  const substitutionMatches = findPhraseMatches(text, EVIDENCE_SUBSTITUTION_MARKERS, 80);

  // Only flag when legacy phrase + evidence substitution marker appear together
  if (legacyMatches.length === 0 || substitutionMatches.length === 0) return flags;

  const legacyCount = countPhrases(text, LEGACY_SHIELD_PHRASES);
  const substitutionCount = countPhrases(text, EVIDENCE_SUBSTITUTION_MARKERS);
  const totalCount = legacyCount + substitutionCount;

  // 0.4 base, scale with count
  let bss = 0.4 + Math.min(0.4, (totalCount - 2) * 0.05);
  bss = Math.min(1, Math.max(0, bss));

  const allEvidence = [...legacyMatches, ...substitutionMatches];

  // Collect trigger tokens
  const triggerTokens: string[] = [];
  const lowerText = text.toLowerCase();
  for (const phrases of [LEGACY_SHIELD_PHRASES, EVIDENCE_SUBSTITUTION_MARKERS]) {
    for (const phrase of phrases) {
      if (lowerText.includes(phrase.toLowerCase())) {
        triggerTokens.push(phrase);
      }
    }
  }

  // Occurrence-native: emit one flag per evidence span
  const uniqueTriggers = [...new Set(triggerTokens)].slice(0, 6);
  for (const evidence of allEvidence.slice(0, 4)) {
    const si = findSentenceIndex(sentences, evidence);
    flags.push({
      code: 'EXEC_REPUTATIONAL_SHIELDING',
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
