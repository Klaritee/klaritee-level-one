import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { detectContradictions } from './contradictions';
import { segmentDocument } from '../utils/segmenter';

export const detectConflictingClaims: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const sections = segmentDocument(context.fullText);
  const result = detectContradictions(context.fullText, sections);

  if (!result.detected) return flags;

  const bss = Math.min(1, Math.max(0, result.severity));

  // Find the sentence index closest to first evidence
  let sentenceIndex = 0;
  if (result.evidence.length > 0) {
    const evidenceText = result.evidence[0].toLowerCase();
    for (let i = 0; i < sentences.length; i++) {
      if (sentences[i].toLowerCase().includes(evidenceText.slice(0, 40))) {
        sentenceIndex = i;
        break;
      }
    }
  }

  flags.push({
    code: 'EXEC_INTERNAL_CONTRADICTION',
    sentenceIndex,
    evidenceSpans: result.evidence.slice(0, 4),
    rawSeverity: bssToSeverity(bss),
    baseSeverityScore: bss,
    discourseRole: context.discourseRoles[sentenceIndex] || 'FACT_CLAIM',
    triggerTokens: [],
    confidence: Math.min(1, bss + 0.2),
  });

  return flags;
};
