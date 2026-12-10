import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases } from './_helpers';

const SLOPE_PHRASES = [
  'exponentially',
  'hockey stick',
  'j-curve',
  'inflection point',
  'accelerating',
  'compounding',
  'doubling',
  'tripling',
  '10x',
  '100x',
  'will only get',
  'just the beginning',
  'tip of the iceberg',
  'early innings',
  'early days',
  'scratching the surface',
  'extrapolate',
  'trajectory',
  'on track to',
  'pace of',
  'rate of change',
  'rate of growth',
  'rate of improvement',
];

export const detectUnsupportedProjection: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;

  const matches = findPhraseMatches(text, SLOPE_PHRASES, 80);
  const count = countPhrases(text, SLOPE_PHRASES);
  if (count === 0) return flags;

  const hasConditional = /if|assuming|could|may|potentially|depends/i.test(text);
  let severity = hasConditional ? 0.35 : 0.6;
  if (count >= 3) severity = hasConditional ? 0.5 : 0.75;
  if (count >= 5) severity = hasConditional ? 0.65 : 0.9;

  const bss = Math.min(1, Math.max(0, severity));

  // Extract trigger tokens from matches
  const triggerTokens: string[] = [];
  const lower = text.toLowerCase();
  for (const phrase of SLOPE_PHRASES) {
    if (lower.includes(phrase.toLowerCase())) {
      triggerTokens.push(phrase);
    }
    if (triggerTokens.length >= 6) break;
  }

  // Occurrence-native: emit one flag per evidence span
  for (const evidence of matches.slice(0, 4)) {
    let si = 0;
    const snippet = evidence.toLowerCase().slice(0, 40);
    for (let i = 0; i < sentences.length; i++) {
      if (sentences[i].toLowerCase().includes(snippet)) {
        si = i;
        break;
      }
    }
    flags.push({
      code: 'EXEC_FORECAST_SLOPE_ASSERTION',
      sentenceIndex: si,
      evidenceSpans: [evidence],
      rawSeverity: bssToSeverity(bss),
      baseSeverityScore: bss,
      discourseRole: context.discourseRoles[si] || 'FORECAST',
      triggerTokens,
      confidence: hasConditional ? Math.min(1, bss + 0.1) : Math.min(1, bss + 0.2),
    });
  }

  return flags;
};
