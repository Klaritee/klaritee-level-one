import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';
import { findPhraseMatches, countPhrases, findRegexMatches, hasNearbyCitation } from './_helpers';

// Group A: Deadline language
const MANUFACTURED_URGENCY_DEADLINE = [
  'no later than', 'by the deadline', 'deadline',
  'narrow window', 'accelerated timeline',
  'before the opportunity closes', 'window is closing',
  'window of opportunity', 'time-sensitive', 'time sensitive',
  'urgent', 'urgently', 'immediately', 'without delay',
  'as soon as possible', 'at the earliest',
];

// Group B: Cost of delay language
const MANUFACTURED_URGENCY_COST_OF_DELAY = [
  'each month of delay', 'every day we wait',
  'every month we wait', 'every week we wait',
  'cost of delay', 'cost of inaction',
  'lost revenue per month', 'opportunity cost of waiting',
  'delay costs', 'delays will cost', 'each day of delay',
  'the longer we wait', 'while we wait',
  'falling behind', 'competitors are moving',
  'competitors have already', 'market is moving',
  'risk of falling behind',
];

// Group C: Action request
const MANUFACTURED_URGENCY_ACTION = [
  'approve', 'authorize', 'execute', 'adopt', 'retain',
  'allocate', 'not to exceed', 'sign off', 'green light',
  'greenlight', 'proceed with', 'move forward',
  'act now', 'act immediately', 'begin immediately', 'commence',
];

function findSentenceIndex(sentences: string[], evidence: string): number {
  const lowerEvidence = evidence.toLowerCase().slice(0, 50);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(lowerEvidence)) return i;
  }
  return 0;
}

export const detectManufacturedUrgency: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;

  // Detect each group
  const deadlineMatches = findPhraseMatches(text, MANUFACTURED_URGENCY_DEADLINE, 80);
  const hasDeadline = deadlineMatches.length > 0;

  // Also check for explicit calendar dates tied to execution
  const hasExplicitDate = /\bby\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}/i.test(text)
    || /\bby\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\.?\s+\d{1,2}/i.test(text)
    || /\bby\s+Q[1-4]\s+\d{4}/i.test(text);
  const groupA = hasDeadline || hasExplicitDate;

  const costMatches = findPhraseMatches(text, MANUFACTURED_URGENCY_COST_OF_DELAY, 80);
  const groupB = costMatches.length > 0;

  const actionMatches = findPhraseMatches(text, MANUFACTURED_URGENCY_ACTION, 80);
  const groupC = actionMatches.length > 0;

  const groupCount = [groupA, groupB, groupC].filter(Boolean).length;
  if (groupCount < 2) return flags;

  // Collect all evidence
  const allEvidence = [...deadlineMatches, ...costMatches, ...actionMatches];

  let bss: number;
  if (groupCount === 3) {
    bss = 0.7;
    // Amplify if strong cost-of-delay numbers present
    if (/\$[\d,]+.*(?:per|each|every)\s+(?:month|day|week)/i.test(text)) {
      bss = 0.8;
    }
  } else {
    bss = 0.45;
  }

  bss = Math.min(1, Math.max(0, bss));

  // Collect trigger tokens from all groups
  const triggerTokens: string[] = [];
  const lowerText = text.toLowerCase();
  for (const phrases of [MANUFACTURED_URGENCY_DEADLINE, MANUFACTURED_URGENCY_COST_OF_DELAY, MANUFACTURED_URGENCY_ACTION]) {
    for (const phrase of phrases) {
      if (lowerText.includes(phrase.toLowerCase())) {
        triggerTokens.push(phrase);
      }
    }
  }

  // Occurrence-native: emit one flag per evidence span
  const uniqueTriggers = [...new Set(triggerTokens)].slice(0, 6);
  for (const evidence of allEvidence.slice(0, 4)) {
    const si = findSentenceIndex(sentences, evidence);
    flags.push({
      code: 'EXEC_MANUFACTURED_URGENCY',
      sentenceIndex: si,
      evidenceSpans: [evidence],
      rawSeverity: bssToSeverity(bss),
      baseSeverityScore: bss,
      discourseRole: context.discourseRoles[si] || 'FACT_CLAIM',
      triggerTokens: uniqueTriggers,
      confidence: Math.min(1, bss + 0.15),
    });
  }

  return flags;
};
