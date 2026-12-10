import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases } from './_helpers';

const TOTAL_SCOPE_PHRASES = [
  'all of our',
  'across the company',
  'across the organization',
  'across the enterprise',
  'overall',
  'as a whole',
  'company-wide',
  'organization-wide',
  'enterprise-wide',
  'total',
  'every division',
  'every segment',
  'every business unit',
  'our entire',
  'the entire',
  'globally',
  'across all',
];

const SUBSET_SCOPE_PHRASES = [
  'in this division',
  'for this segment',
  'in this region',
  'this product line',
  'this business unit',
  'in q1',
  'in q2',
  'in q3',
  'in q4',
  'this quarter',
  'this market',
  'one division',
  'a single',
  'certain segments',
  'select markets',
  'specific regions',
  'in north america',
  'in europe',
  'in asia',
  'domestically',
  'internationally',
];

export const detectScopeDrift: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;
  const lower = text.toLowerCase();

  const totalCount = countPhrases(lower, TOTAL_SCOPE_PHRASES);
  const subsetCount = countPhrases(lower, SUBSET_SCOPE_PHRASES);

  // Scope drift only matters when both total and subset language are present
  if (totalCount === 0 || subsetCount === 0) return flags;

  // Look for proximity violations: total-scope phrases near subset-scope phrases
  // without disclosure language like "excluding", "except", "not including"
  const disclosurePhrases = /excluding|except|not including|with the exception|apart from|other than/i;
  const hasDisclosure = disclosurePhrases.test(text);

  let driftCount = 0;
  const evidenceSpans: string[] = [];
  const triggerTokens: string[] = [];

  for (const totalPhrase of TOTAL_SCOPE_PHRASES) {
    const totalLower = totalPhrase.toLowerCase();
    let pos = 0;
    while ((pos = lower.indexOf(totalLower, pos)) !== -1) {
      // Check for subset phrases within 300 chars
      const windowStart = Math.max(0, pos - 300);
      const windowEnd = Math.min(lower.length, pos + totalLower.length + 300);
      const window = lower.slice(windowStart, windowEnd);

      for (const subsetPhrase of SUBSET_SCOPE_PHRASES) {
        if (window.includes(subsetPhrase.toLowerCase())) {
          // Check if disclosure language is between them
          const localWindow = text.slice(windowStart, windowEnd);
          if (!disclosurePhrases.test(localWindow)) {
            driftCount++;
            const evidenceStart = Math.max(0, pos - 80);
            const evidenceEnd = Math.min(text.length, pos + totalLower.length + 80);
            evidenceSpans.push(text.slice(evidenceStart, evidenceEnd));
            triggerTokens.push(totalPhrase, subsetPhrase);
          }
          break; // one subset match per total phrase position
        }
      }
      pos += totalLower.length;
    }
  }

  if (driftCount === 0) return flags;

  // Reduce severity if disclosure language is present elsewhere
  let bss = 0.3;
  if (driftCount >= 2) bss = 0.45;
  if (driftCount >= 4) bss = 0.6;
  if (driftCount >= 6) bss = 0.75;
  if (hasDisclosure) bss = Math.max(0.1, bss - 0.15);

  bss = Math.min(1, Math.max(0, bss));

  // Find best sentence index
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
    code: 'EXEC_SCOPE_DRIFT',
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
