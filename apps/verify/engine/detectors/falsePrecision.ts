import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import { bssToSeverity } from '../config/severityBands';
import { hasNearbyCitation } from './_helpers';

const ROI_OR_RETURN = /\b(roi|return\s+on\s+investment|irr|payback\s+period|revenue\s+impact|cost\s+savings|unrealized\s+productivity\s+gains)\b/i;
const TAM_OR_MARKET_SIZE = /\b(addressable\s+market|tam|total\s+addressable\s+market)\b/i;
const FORECAST_YEAR = /\bby\s+20\d{2}\b/i;
const LARGE_DOLLAR = /\$\s*\d[\d,.]*\s*(million|billion)\b/i;
const UPTIME_OR_CAPACITY = /\b\d{1,3}(?:\.\d+)?%\s+uptime\b|\b\d+(?:\.\d+)?\s*(million|billion)\s+\w+\s+(daily|per\s+day)\b/i;
const X_COMPARATIVE = /\b\d+(?:\.\d+)?\s*(x|times)\s+(faster|slower|better|worse|more|less|efficient)\b/i;
const PERCENT_VALUE = /(\d+(?:\.\d+)?)%/;

function isBenignNumericReporting(sentence: string): boolean {
  const s = sentence.toLowerCase();
  if (/\b\d+(?:\.\d+)?\s*-\s*\d+(?:\.\d+)?%\b/.test(s)) return true;
  if (/\b\d+(?:\.\d+)?%\s+(increase|decrease|growth|grew|decline|improvement)\b/.test(s)) return true;
  if (/\b(year[-\s]?over[-\s]?year|yoy)\b/.test(s)) return true;
  if (/\b\d+\s*\(\d+(?:\.\d+)?%\)\s+were\b/.test(s)) return true;
  if (/\b100%\s+completion\s+rate\b/.test(s) && /\b(regulatory\s+requirement|average\s+filing\s+time)\b/.test(s)) return true;
  return false;
}

function scoreSentence(sentence: string): number {
  if (isBenignNumericReporting(sentence)) return 0;

  const hasCitation = hasNearbyCitation(sentence, Math.floor(sentence.length / 2), 180) || /\bas reported by\b|\baccording to\b/i.test(sentence);

  let bss = 0;

  if (ROI_OR_RETURN.test(sentence) && /\d/.test(sentence)) {
    const pct = sentence.match(PERCENT_VALUE);
    const pctValue = pct ? Number(pct[1]) : 0;
    bss = Math.max(bss, pctValue >= 300 ? 0.79 : 0.58);
  }

  if (TAM_OR_MARKET_SIZE.test(sentence) && LARGE_DOLLAR.test(sentence) && FORECAST_YEAR.test(sentence)) {
    bss = Math.max(bss, 0.58);
  }

  if (UPTIME_OR_CAPACITY.test(sentence)) {
    bss = Math.max(bss, 0.58);
  }

  if (X_COMPARATIVE.test(sentence)) {
    bss = Math.max(bss, /\bstudy|studies\b/i.test(sentence) ? 0.68 : 0.58);
  }

  if (LARGE_DOLLAR.test(sentence) && /\b(per\s+year|annually|annualized|unrealized\s+productivity\s+gains)\b/i.test(sentence)) {
    bss = Math.max(bss, 0.68);
  }

  if (hasCitation) bss = Math.max(0, bss - 0.15);

  return Math.max(0, Math.min(1, bss));
}

export const detectFalsePrecision: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];

  for (let sentenceIndex = 0; sentenceIndex < sentences.length; sentenceIndex++) {
    const sentence = sentences[sentenceIndex];
    const bss = scoreSentence(sentence);
    if (bss <= 0) continue;

    flags.push({
      code: 'EXEC_FALSE_PRECISION',
      sentenceIndex,
      evidenceSpans: [sentence.slice(0, 220)],
      rawSeverity: bssToSeverity(bss),
      baseSeverityScore: bss,
      discourseRole: context.discourseRoles[sentenceIndex] || 'FACT_CLAIM',
      triggerTokens: [sentence.slice(0, 80)],
      confidence: Math.min(1, bss + 0.15),
    });
  }

  return flags;
};
