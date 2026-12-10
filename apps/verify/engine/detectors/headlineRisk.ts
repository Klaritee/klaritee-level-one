import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { detectExtractability } from './extractability';

export const detectHeadlineRisk: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const result = detectExtractability(context.fullText);

  if (!result.detected) return flags;

  // Create a flag for each extractable sentence
  if (result.sentences && result.sentences.length > 0) {
    for (const extractable of result.sentences) {
      if (extractable.score < 0.4) continue; // Only flag significant ones

      // Find matching sentence index
      let sentenceIndex = 0;
      const lowerText = extractable.text.toLowerCase().slice(0, 50);
      for (let i = 0; i < sentences.length; i++) {
        if (sentences[i].toLowerCase().includes(lowerText)) {
          sentenceIndex = i;
          break;
        }
      }

      flags.push({
        code: 'EXEC_EXTRACTABILITY_RISK',
        sentenceIndex,
        evidenceSpans: [extractable.text],
        rawSeverity: bssToSeverity(extractable.score),
        baseSeverityScore: extractable.score,
        discourseRole: context.discourseRoles[sentenceIndex] || 'FACT_CLAIM',
        triggerTokens: Object.keys(extractable.factors || {}),
        confidence: extractable.score,
      });
    }
  } else {
    // Fallback: occurrence-native — one flag per evidence span
    const bss = Math.min(1, Math.max(0, result.severity));
    for (const evidence of result.evidence.slice(0, 4)) {
      let sentenceIndex = 0;
      const lowerText = evidence.toLowerCase().slice(0, 50);
      for (let i = 0; i < sentences.length; i++) {
        if (sentences[i].toLowerCase().includes(lowerText)) {
          sentenceIndex = i;
          break;
        }
      }
      flags.push({
        code: 'EXEC_EXTRACTABILITY_RISK',
        sentenceIndex,
        evidenceSpans: [evidence],
        rawSeverity: bssToSeverity(bss),
        baseSeverityScore: bss,
        discourseRole: context.discourseRoles[sentenceIndex] || 'FACT_CLAIM',
        triggerTokens: [],
        confidence: bss,
      });
    }
  }

  return flags;
};
