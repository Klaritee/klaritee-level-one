import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases } from './_helpers';

const SINGLE_CAUSE_PHRASES = [
  'the reason is',
  'the only reason',
  "it's simply",
  'it is simply',
  'it all comes down to',
  'the only factor',
  "it's just",
  'it is just',
  'the sole cause',
  'the single biggest',
  'the one thing',
  'all you need is',
  'all it takes is',
  'nothing more than',
  'nothing but',
  'purely because',
  'solely due to',
  'entirely because',
  'the only explanation',
  'the only way',
  'there is only one',
  "there's only one",
  'boils down to',
  'can be reduced to',
  'is simply a matter of',
  'the answer is simple',
  'the solution is simple',
  'it comes down to one thing',
];

const COMPLEXITY_INDICATORS = [
  'factors',
  'variables',
  'stakeholders',
  'dimensions',
  'considerations',
  'trade-offs',
  'tradeoffs',
  'complexities',
  'interdependencies',
  'on the other hand',
  'conversely',
  'alternatively',
  'multiple',
  'various',
  'several',
  'numerous',
  'diverse',
  'multifaceted',
  'nuanced',
];

export const detectOversimplification: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;
  const lower = text.toLowerCase();

  const singleCauseCount = countPhrases(lower, SINGLE_CAUSE_PHRASES);
  if (singleCauseCount === 0) return flags;

  const matches = findPhraseMatches(text, SINGLE_CAUSE_PHRASES, 80);

  // Check if complexity indicators exist in the document (mitigating factor)
  const complexityCount = countPhrases(lower, COMPLEXITY_INDICATORS);
  const hasComplexityContext = complexityCount >= 2;

  // Look for single-cause phrases near multi-factor contexts for stronger signal
  let strongCount = 0;
  const evidenceSpans: string[] = [];
  const triggerTokens: string[] = [];

  for (const phrase of SINGLE_CAUSE_PHRASES) {
    const phraseLower = phrase.toLowerCase();
    let pos = 0;
    while ((pos = lower.indexOf(phraseLower, pos)) !== -1) {
      strongCount++;
      const evidenceStart = Math.max(0, pos - 80);
      const evidenceEnd = Math.min(text.length, pos + phraseLower.length + 80);
      evidenceSpans.push(text.slice(evidenceStart, evidenceEnd));
      triggerTokens.push(phrase);
      pos += phraseLower.length;
    }
  }

  if (strongCount === 0) return flags;

  // BSS based on count of single-cause attributions
  let bss = 0.3;
  if (strongCount >= 2) bss = 0.45;
  if (strongCount >= 4) bss = 0.6;
  if (strongCount >= 6) bss = 0.75;

  // Reduce severity if the document also acknowledges complexity
  if (hasComplexityContext) {
    bss = Math.max(0.1, bss - 0.15);
  }

  bss = Math.min(1, Math.max(0, bss));

  // Find sentence index for the first match
  let sentenceIndex = 0;
  if (evidenceSpans.length > 0) {
    const snippet = evidenceSpans[0].toLowerCase().slice(0, 40);
    for (let i = 0; i < sentences.length; i++) {
      if (sentences[i].toLowerCase().includes(snippet)) {
        sentenceIndex = i;
        break;
      }
    }
  }

  flags.push({
    code: 'EXEC_SCOPE_COMPRESSION',
    sentenceIndex,
    evidenceSpans: evidenceSpans.slice(0, 4),
    rawSeverity: bssToSeverity(bss),
    baseSeverityScore: bss,
    discourseRole: context.discourseRoles[sentenceIndex] || 'FACT_CLAIM',
    triggerTokens: [...new Set(triggerTokens)].slice(0, 6),
    confidence: hasComplexityContext ? Math.min(1, bss + 0.1) : Math.min(1, bss + 0.2),
  });

  return flags;
};
