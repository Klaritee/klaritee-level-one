import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases } from './_helpers';

const MOTTE_BAILEY_INDICATORS = [
  'what i really meant',
  'what i actually meant',
  "what i'm really saying",
  "what i'm actually saying",
  "i'm not saying",
  "i'm not claiming",
  "i'm not arguing",
  'i never said',
  "i didn't say",
  "i didn't mean",
  "that's not what i said",
  "that's not what i meant",
  "you're misunderstanding",
  "you're misinterpreting",
  "you're taking it out of context",
  'out of context',
  'let me clarify',
  'to be clear',
  'to clarify',
  'to be fair',
  'to be precise',
  'technically',
  'in a sense',
  'in some ways',
  'in a way',
  'sort of',
  'kind of',
  'more or less',
  'broadly speaking',
  'generally speaking',
  'loosely speaking',
  'metaphorically',
  'figuratively',
  'not literally',
  'of course not literally',
  'obviously not',
  "i'm just saying",
  "all i'm saying",
  'all i said was',
  "i'm just asking questions",
  'just asking',
  'just wondering',
  'just pointing out',
  'just suggesting',
];

export const detectClaimRetreat: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;

  const matches = findPhraseMatches(text, MOTTE_BAILEY_INDICATORS, 120);
  const count = countPhrases(text, MOTTE_BAILEY_INDICATORS);
  if (count === 0) return flags;

  const hasBoldClaim = /will revolutionize|will transform|will change everything|will dominate|is the future|inevitable|undeniable|certain|guaranteed|absolutely|definitely|without question/i.test(text);
  const hasRetreat = /i'm not saying|i didn't say|that's not what|to be fair|technically|in a sense|sort of|kind of|just saying|just asking/i.test(text);

  let severity = 0.3;
  if (count >= 2) severity = 0.45;
  if (count >= 4) severity = 0.6;
  if (count >= 6) severity = 0.75;
  if (hasBoldClaim && hasRetreat) severity = Math.min(1, severity + 0.2);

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

  // Extract trigger tokens
  const triggerTokens: string[] = [];
  const lower = text.toLowerCase();
  for (const phrase of MOTTE_BAILEY_INDICATORS) {
    if (lower.includes(phrase)) {
      triggerTokens.push(phrase);
    }
    if (triggerTokens.length >= 6) break;
  }

  flags.push({
    code: 'EXEC_MOTTE_BAILEY',
    sentenceIndex,
    evidenceSpans: matches.slice(0, 4),
    rawSeverity: bssToSeverity(bss),
    baseSeverityScore: bss,
    discourseRole: context.discourseRoles[sentenceIndex] || 'FACT_CLAIM',
    triggerTokens,
    confidence: (hasBoldClaim && hasRetreat) ? Math.min(1, bss + 0.2) : Math.min(1, bss + 0.1),
  });

  return flags;
};
