import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findRegexMatches } from './_helpers';

const CAUSAL_PATTERNS = [
  /\b(because of|due to|as a result of|caused by|led to|resulting in|thanks to|driven by|owing to)\b/gi,
  /\b(this (means|shows|proves|demonstrates|indicates|suggests))\b/gi,
  /\b(therefore|thus|hence|consequently|accordingly)\b/gi,
];

export const detectUnsupportedCauseEffect: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;

  const matches = findRegexMatches(text, CAUSAL_PATTERNS, 80);
  const count = matches.length;
  if (count === 0) return flags;

  const hasData = /\d+%|\$\d|million|billion|study|research|data|survey/i.test(text);
  let severity = hasData ? 0.1 : 0.4;
  if (count >= 5) severity = hasData ? 0.15 : 0.55;
  if (count >= 10) severity = hasData ? 0.2 : 0.7;

  const bss = Math.min(1, Math.max(0, severity));

  // Find sentence index for the first match
  let sentenceIndex = 0;
  if (matches.length > 0) {
    const snippet = matches[0].toLowerCase().slice(0, 40);
    for (let i = 0; i < sentences.length; i++) {
      if (sentences[i].toLowerCase().includes(snippet)) {
        sentenceIndex = i;
        break;
      }
    }
  }

  const triggerTokens: string[] = [];
  for (const pattern of CAUSAL_PATTERNS) {
    const regex = new RegExp(pattern.source, pattern.flags);
    let m;
    while ((m = regex.exec(text)) !== null) {
      triggerTokens.push(m[0].toLowerCase());
      if (triggerTokens.length >= 6) break;
    }
    if (triggerTokens.length >= 6) break;
  }

  flags.push({
    code: 'EXEC_CAUSAL_ASSERTION_NO_EVIDENCE',
    sentenceIndex,
    evidenceSpans: matches.slice(0, 4),
    rawSeverity: bssToSeverity(bss),
    baseSeverityScore: bss,
    discourseRole: context.discourseRoles[sentenceIndex] || 'FACT_CLAIM',
    triggerTokens: [...new Set(triggerTokens)].slice(0, 6),
    confidence: hasData ? Math.min(1, bss + 0.1) : Math.min(1, bss + 0.2),
  });

  return flags;
};
