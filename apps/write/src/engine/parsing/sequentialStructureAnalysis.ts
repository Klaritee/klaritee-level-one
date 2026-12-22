/**
 * Sequential Structure Analysis (SSA) helpers.
 * Provides sentence-position-aware extraction for doctrine layers.
 * Deterministic, bounded, doctrine-local.
 */

export type SentenceZone = 'EARLY' | 'MIDDLE' | 'LATE';

export function classifyZone(index: number, totalSentences: number): SentenceZone {
  if (totalSentences <= 1) return 'EARLY';
  const ratio = index / (totalSentences - 1);
  if (ratio < 0.33) return 'EARLY';
  if (ratio < 0.67) return 'MIDDLE';
  return 'LATE';
}

export function splitIntoZones(sentences: string[]): { early: string[]; middle: string[]; late: string[] } {
  const early: string[] = [];
  const middle: string[] = [];
  const late: string[] = [];
  for (let i = 0; i < sentences.length; i++) {
    const zone = classifyZone(i, sentences.length);
    if (zone === 'EARLY') early.push(sentences[i]);
    else if (zone === 'MIDDLE') middle.push(sentences[i]);
    else late.push(sentences[i]);
  }
  return { early, middle, late };
}

const hasWordChar = (term: string) => /\w/.test(term);
function countInText(text: string, terms: string[]): number {
  return terms.reduce((acc, term) => {
    const pattern = hasWordChar(term) ? new RegExp(`\\b${term}\\b`, 'gi') : new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    return acc + (text.match(pattern)?.length ?? 0);
  }, 0);
}

const ASK_TERMS = ['reply', 'approve', 'confirm', 'schedule', 'review', 'decide', 'submit', 'sign', 'let me know'];
const VALUE_TERMS = ['resolve', 'fix', 'save', 'reduce', 'improve', 'unblock', 'outcome', 'benefit', 'result', 'data shows', 'the fix', 'this will'];
const CONTEXT_TERMS = ['following up', 'as discussed', 'per our', 'regarding', 'based on', 'given the'];
const TENSION_TERMS = ['however', 'the problem', 'the risk', 'the gap', 'the issue', 'at stake', 'if we delay'];
const GENERIC_TERMS = ['hope you are', 'just wanted', 'let me know if you want', 'happy to chat', 'feel free'];

export function computeSequentialSignals(text: string): {
  valueFirstScore: number;
  askFirstPenalty: number;
  continuityProgressionScore: number;
  continuityResetAfterBuildPenalty: number;
  tensionProgressionScore: number;
  prematureOutcomePenalty: number;
  terminalWeakeningPenalty: number;
  lateJustificationPenalty: number;
  sequenceIntegrityScore: number;
} {
  const sentences = text.split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(s => s.length > 0);
  if (sentences.length <= 1) {
    return { valueFirstScore: 0.5, askFirstPenalty: 0, continuityProgressionScore: 0.5, continuityResetAfterBuildPenalty: 0, tensionProgressionScore: 0.5, prematureOutcomePenalty: 0, terminalWeakeningPenalty: 0, lateJustificationPenalty: 0, sequenceIntegrityScore: 0.5 };
  }

  const zones = splitIntoZones(sentences);
  const earlyText = zones.early.join(' ').toLowerCase();
  const middleText = zones.middle.join(' ').toLowerCase();
  const lateText = zones.late.join(' ').toLowerCase();

  const earlyAsk = countInText(earlyText, ASK_TERMS);
  const earlyValue = countInText(earlyText, VALUE_TERMS);
  const lateAsk = countInText(lateText, ASK_TERMS);
  const lateValue = countInText(lateText, VALUE_TERMS);
  const earlyContext = countInText(earlyText, CONTEXT_TERMS);
  const earlyGeneric = countInText(earlyText, GENERIC_TERMS);
  const earlyTension = countInText(earlyText, TENSION_TERMS);
  const middleTension = countInText(middleText, TENSION_TERMS);
  const lateTension = countInText(lateText, TENSION_TERMS);
  const lateGeneric = countInText(lateText, GENERIC_TERMS);

  // Value-first: value in early/middle, ask in late
  const valueFirstScore = Math.max(0, Math.min(1, (earlyValue + lateValue > 0 && lateAsk > 0 ? 0.7 : 0.3) + (earlyValue > earlyAsk ? 0.2 : -0.1)));

  // Ask-first penalty: ask in early before value
  const askFirstPenalty = Math.max(0, Math.min(1, earlyAsk > 0 && earlyValue === 0 ? 0.6 : (earlyAsk > earlyValue ? 0.3 : 0)));

  // Continuity progression: context in early, progression in middle/late
  const continuityProgressionScore = Math.max(0, Math.min(1, earlyContext > 0 ? 0.6 + (middleTension > 0 ? 0.2 : 0) + (lateAsk > 0 ? 0.1 : 0) : 0.2));

  // Continuity reset after build: generic appears after context was established
  const continuityResetAfterBuildPenalty = Math.max(0, Math.min(1, earlyContext > 0 && lateGeneric > 0 ? 0.5 : 0));

  // Tension progression: tension builds across zones
  const tensionProgressionScore = Math.max(0, Math.min(1, (earlyTension > 0 || middleTension > 0) && lateTension >= 0 ? 0.6 : (middleTension > 0 ? 0.4 : 0.2)));

  // Premature outcome: resolution in early without buildup
  const prematureOutcomePenalty = Math.max(0, Math.min(1, earlyAsk > 0 && earlyContext === 0 && earlyTension === 0 ? 0.5 : 0));

  // Terminal weakening: strong middle/early but weak/generic late
  const terminalWeakeningPenalty = Math.max(0, Math.min(1, (earlyValue > 0 || middleTension > 0) && lateGeneric > 0 && lateValue === 0 ? 0.5 : 0));

  // Late justification: context/justification appears only in late zone
  const lateJustificationPenalty = Math.max(0, Math.min(1, earlyContext === 0 && countInText(lateText, CONTEXT_TERMS) > 0 ? 0.4 : 0));

  // Sequence integrity: composite of all the above
  const sequenceIntegrityScore = Math.max(0, Math.min(1,
    valueFirstScore * 0.25 +
    (1 - askFirstPenalty) * 0.20 +
    continuityProgressionScore * 0.20 +
    tensionProgressionScore * 0.15 +
    (1 - terminalWeakeningPenalty) * 0.10 +
    (1 - prematureOutcomePenalty) * 0.10
  ));

  return { valueFirstScore, askFirstPenalty, continuityProgressionScore, continuityResetAfterBuildPenalty, tensionProgressionScore, prematureOutcomePenalty, terminalWeakeningPenalty, lateJustificationPenalty, sequenceIntegrityScore };
}
