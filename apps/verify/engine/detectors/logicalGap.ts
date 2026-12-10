import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches } from './_helpers';

const CONCLUSION_PHRASES = [
  'therefore',
  'thus',
  'hence',
  'consequently',
  'clearly shows',
  'this proves',
  'this demonstrates',
  'it follows that',
  'we can conclude',
  'the conclusion is',
  'obviously',
  'evidently',
  'undeniably',
  'it is clear that',
  'without a doubt',
  'this confirms',
  'as we can see',
  'this establishes',
];

const PREMISE_PHRASES = [
  'because',
  'since',
  'given that',
  'based on',
  'the data shows',
  'according to',
  'evidence suggests',
  'research indicates',
  'studies show',
  'as demonstrated by',
  'supported by',
  'as shown in',
  'the analysis reveals',
  'findings indicate',
  'as evidenced by',
  'data indicates',
];

export const detectLogicalGap: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;
  const lower = text.toLowerCase();

  const conclusionCount = countPhrases(lower, CONCLUSION_PHRASES);
  if (conclusionCount === 0) return flags;

  // For each conclusion phrase, check if there is premise support nearby
  let unsupportedCount = 0;
  const evidenceSpans: string[] = [];
  const triggerTokens: string[] = [];

  for (const phrase of CONCLUSION_PHRASES) {
    const phraseLower = phrase.toLowerCase();
    let pos = 0;
    while ((pos = lower.indexOf(phraseLower, pos)) !== -1) {
      // Look for premise support within 500 chars before the conclusion
      const windowStart = Math.max(0, pos - 500);
      const windowEnd = pos;
      const window = lower.slice(windowStart, windowEnd);

      let hasSupport = false;
      for (const premise of PREMISE_PHRASES) {
        if (window.includes(premise.toLowerCase())) {
          hasSupport = true;
          break;
        }
      }

      // Also check for numeric data as implicit support
      const dataWindow = text.slice(windowStart, windowEnd);
      if (/\d+%|\$[\d,]+|\d+\.\d+|million|billion/i.test(dataWindow)) {
        hasSupport = true;
      }

      if (!hasSupport) {
        unsupportedCount++;
        const evidenceStart = Math.max(0, pos - 80);
        const evidenceEnd = Math.min(text.length, pos + phraseLower.length + 80);
        evidenceSpans.push(text.slice(evidenceStart, evidenceEnd));
        triggerTokens.push(phrase);
      }

      pos += phraseLower.length;
    }
  }

  if (unsupportedCount === 0) return flags;

  // BSS based on ratio of unsupported conclusions
  const ratio = conclusionCount > 0 ? unsupportedCount / conclusionCount : 0;
  let bss = 0.25;
  if (ratio >= 0.5) bss = 0.4;
  if (ratio >= 0.75) bss = 0.55;
  if (unsupportedCount >= 3) bss = Math.max(bss, 0.5);
  if (unsupportedCount >= 5) bss = Math.max(bss, 0.65);
  if (unsupportedCount >= 8) bss = Math.max(bss, 0.8);

  bss = Math.min(1, Math.max(0, bss));

  // Find sentence index for the first unsupported conclusion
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
    code: 'EXEC_LOGICAL_GAP',
    sentenceIndex,
    evidenceSpans: evidenceSpans.slice(0, 4),
    rawSeverity: bssToSeverity(bss),
    baseSeverityScore: bss,
    discourseRole: context.discourseRoles[sentenceIndex] || 'FACT_CLAIM',
    triggerTokens: [...new Set(triggerTokens)].slice(0, 6),
    confidence: Math.min(1, bss + 0.15),
  });

  return flags;
};
