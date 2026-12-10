import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases } from './_helpers';

const UNIVERSAL_CLAIM_PHRASES = [
  'all ',
  'every ',
  'always',
  'never',
  'no one',
  'everyone',
  'everything',
  'nothing',
  'nobody',
  'without exception',
  'in every case',
  'universally',
  'across the board',
  'in all cases',
  'no exceptions',
  'categorically',
  'invariably',
  'any ',
];

const LIMITED_EVIDENCE_PHRASES = [
  'one case',
  'for example',
  'in my experience',
  'a single',
  'one study',
  'anecdotally',
  'one instance',
  'a particular',
  'one customer',
  'one client',
  'i saw',
  'i noticed',
  'i observed',
  'in one',
  'a recent example',
  'for instance',
  'one specific',
  'a handful',
  'a few',
];

export const detectOvergeneralization: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;
  const lower = text.toLowerCase();

  const universalCount = countPhrases(lower, UNIVERSAL_CLAIM_PHRASES);
  if (universalCount === 0) return flags;

  const limitedCount = countPhrases(lower, LIMITED_EVIDENCE_PHRASES);

  // Look for proximity: universal claims near limited evidence indicators
  let overreachCount = 0;
  const evidenceSpans: string[] = [];
  const triggerTokens: string[] = [];

  for (const universal of UNIVERSAL_CLAIM_PHRASES) {
    const universalLower = universal.toLowerCase();
    let pos = 0;
    while ((pos = lower.indexOf(universalLower, pos)) !== -1) {
      // Check for limited evidence indicators within 400 chars
      const windowStart = Math.max(0, pos - 400);
      const windowEnd = Math.min(lower.length, pos + universalLower.length + 400);
      const window = lower.slice(windowStart, windowEnd);

      for (const limited of LIMITED_EVIDENCE_PHRASES) {
        if (window.includes(limited.toLowerCase())) {
          overreachCount++;
          const evidenceStart = Math.max(0, pos - 80);
          const evidenceEnd = Math.min(text.length, pos + universalLower.length + 80);
          evidenceSpans.push(text.slice(evidenceStart, evidenceEnd));
          triggerTokens.push(universal.trim(), limited);
          break; // one limited match per universal instance
        }
      }
      pos += universalLower.length;
    }
  }

  // Also flag universal claims even without nearby limited evidence,
  // but at lower severity — universal claims alone are suspect
  if (overreachCount === 0 && universalCount >= 3 && limitedCount > 0) {
    overreachCount = 1; // at least one mild flag
    // Find first universal claim for evidence
    for (const universal of UNIVERSAL_CLAIM_PHRASES) {
      const idx = lower.indexOf(universal.toLowerCase());
      if (idx >= 0) {
        const start = Math.max(0, idx - 80);
        const end = Math.min(text.length, idx + universal.length + 80);
        evidenceSpans.push(text.slice(start, end));
        triggerTokens.push(universal.trim());
        break;
      }
    }
  }

  if (overreachCount === 0) return flags;

  // BSS based on count of overreach instances
  let bss = 0.3;
  if (overreachCount >= 2) bss = 0.45;
  if (overreachCount >= 4) bss = 0.6;
  if (overreachCount >= 6) bss = 0.75;
  if (overreachCount >= 8) bss = 0.85;

  bss = Math.min(1, Math.max(0, bss));

  // Find sentence index for the first evidence span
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
    code: 'EXEC_INFERENCE_OVERREACH',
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
