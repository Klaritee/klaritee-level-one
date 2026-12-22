/**
 * RTI Text-to-Signal Extraction
 *
 * Tuning log:
 * - T1: Expanded value terms to cover concrete value verbs (built, found, identified, reviewed, etc.)
 * - T2: Added "let me know", "would you like", "could you" to soft ask and soft direction detection
 * - T3: Changed coercion detection to require actual coercion context, not just "need to" in isolation
 * - T4: Expanded low-friction detection to include "let me know", time variants
 * - T5: Made VBA coverage use min(valueHits, sentenceCount) / sentenceCount to avoid over-penalizing dense value
 * - T6: Added reader framing baseline so reader-oriented messages with value don't collapse
 * - T7: Expanded PV immediateUsability detection
 * - T8: No-ask texts get askHits=0, which means low AD and low EP naturally
 * - T9: Added "review" to contextHits for continuity; softened selfHits vs readerHits flattening check
 */

import { RTIInputContract } from '../../../verification/doctrines/rti/contracts/inputs';
import { clamp01 } from '../../../verification/doctrines/ils/math/clamp01';

const hasWordChar = (term: string) => /\w/.test(term);
const count = (text: string, terms: string[]) => terms.reduce((acc, term) => {
  const pattern = hasWordChar(term) ? new RegExp(`\\b${term}\\b`, 'gi') : new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  return acc + (text.match(pattern)?.length ?? 0);
}, 0);
const presence = (text: string, terms: string[]) => (count(text, terms) > 0 ? 1 : 0);

export interface TextNormalizationResult {
  rawInput: string;
  canonicalInput: string;
  normalizedInput: string;
  charCount: number;
  wordCount: number;
}

export interface RTIExtractionTrace {
  normalization: TextNormalizationResult;
  subcomponents: Record<string, Record<string, number>>;
}

export const normalizeText = (input: string): TextNormalizationResult => {
  const canonicalInput = input.replace(/\r\n/g, '\n').trim();
  const normalizedInput = canonicalInput.toLowerCase().replace(/\s+/g, ' ').trim();
  return {
    rawInput: input,
    canonicalInput,
    normalizedInput,
    charCount: canonicalInput.length,
    wordCount: canonicalInput ? canonicalInput.split(/\s+/).length : 0,
  };
};

export const extractRTIInputFromText = (input: string): { contract: RTIInputContract; trace: RTIExtractionTrace } => {
  const normalization = normalizeText(input);
  const t = normalization.normalizedInput;
  const sentences = t.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const sentenceCount = Math.max(1, sentences.length);
  const wordCount = normalization.wordCount;
  const firstSentence = sentences[0] ?? '';

  // ---- Signal detection ----

  // T1: Expanded value terms
  const valueTerms = ['help', 'useful', 'benefit', 'save', 'improve', 'reduce', 'increase', 'outcome', 'result', 'impact',
    'guide', 'fix', 'analysis', 'checklist', 'plan', 'automation', 'optimized', 'built', 'put together',
    'wrote up', 'identified', 'found', 'covers', 'addresses', 'solves', 'dashboard', 'script',
    'report', 'data', 'findings', 'benchmark', 'case study', 'summary', 'prototype', 'ready'];
  const valueHits = count(t, valueTerms);
  const outcomeTerms = ['outcome', 'result', 'impact', 'reduce', 'increase', 'faster', 'savings', 'improvement', 'churn', 'close rate', 'failure', 'timeout'];
  const outcomeHits = count(t, outcomeTerms);
  const readerHits = count(t, ['you', 'your', 'your team']);
  const selfHits = count(t, ['i', 'my', 'me', 'we', 'our']);

  // T2: Expanded ask terms — "let me know" and "would you like" are soft asks, not hard asks
  const hardAskHits = count(t, ['approve', 'confirm', 'schedule', 'sign', 'decide', 'commit']);
  const softAskHits = count(t, ['reply', 'send', 'review', 'let me know', 'would you like', 'could you', 'take a look']);
  const askHits = hardAskHits + softAskHits;
  const isSoftAskOnly = hardAskHits === 0 && softAskHits > 0;

  const metricHits = count(t, ['ctr', '%', 'roi', 'kpi', 'revenue', 'cost']);
  const pressureHits = count(t, ['urgent', 'asap', 'immediately', 'deadline', 'cannot wait']);
  const optionalityHits = count(t, ['if you want', 'no pressure', 'your call', 'up to you', 'when you can', 'optional', 'no rush', 'feel free', 'no action needed', 'no need to reply']);

  // T3: Coercion detection — require actual imperative coercion, not just "need to" in any context
  const coercionHits = count(t, ['must', 'have to', 'required', 'mandatory', 'cannot wait', 'need you to']);
  const genericHits = count(t, ['hope', 'doing well', 'touch base', 'connect', 'sometime', 'checking in', 'catch up']);
  const frictionHits = count(t, ['review this document', 'read through', 'multiple steps', 'fill out', 'several items', 'mark up', 'compile', 'cross-reference', 'create a comparison']);

  // T9: Expanded context terms
  const contextHits = count(t, ['following up', 'as discussed', 'regarding', 'per our', 'based on', 'per our conversation', 'from our call', 'you asked for', 'you mentioned', 'your feedback', 'earlier conversation']);
  const recognitionHits = count(t, ['your expertise', 'your team', 'your role', 'your work', 'you mentioned', 'your feedback', 'your edge cases', 'your shortlist', 'your new hires', 'your pipeline', 'your checkout', 'your expectations', 'your infrastructure', 'your customers', 'your production', 'your CI', 'your staging', 'your QA', 'your tech stack', 'your planning']);
  const promotionalHits = count(t, ['award-winning', 'industry-leading', 'best-in-class', 'market leader', 'revolutionary']);

  // ---- Variable computation ----

  // T5: Coverage uses capped ratio so dense-value texts aren't penalized
  const valueCoverage = clamp01(Math.min(valueHits, sentenceCount * 2) / Math.max(1, sentenceCount));

  const vba = {
    valueBeforeAskCoverage: valueCoverage,
    valueReaderFit: clamp01((readerHits > 0 && valueHits > 0) ? Math.min(readerHits, valueHits) / Math.max(1, sentenceCount) : 0),
    valueOutcomeLinkage: clamp01(outcomeHits / 2),
    valueAdjacencyToAskSupport: clamp01(valueHits > 0 && askHits > 0 ? 0.75 : (valueHits > 0 ? 0.4 : 0.1)),
    genericValuePenalty: clamp01(genericHits / 3),
    borrowedValuePenalty: clamp01(metricHits > 0 && outcomeHits === 0 ? 0.8 : 0.1),
    lateValuePenalty: clamp01(valueHits === 0 && askHits > 0 ? 0.8 : 0.1),
    promotionalValuePenalty: clamp01(promotionalHits / 2),
  };

  const rr = {
    readerSpecificRecognition: clamp01(recognitionHits / 2),
    roleAccuracy: clamp01(presence(t, ['your role', 'your team', 'your department', 'your lead', 'your QA']) * 0.8),
    situationalRecognition: clamp01(contextHits / 2),
    continuitySupportedRecognition: clamp01(presence(t, ['as discussed', 'following up', 'last time', 'per our', 'from our', 'you asked', 'you mentioned'])),
    categoryRecognitionPenalty: clamp01(presence(t, ['industry', 'leaders like you', 'in your space', 'companies like yours', 'people like you', 'professionals like']) * 0.7),
    // T9: Only flag flattening if selfHits truly dominate
    flatteningPenalty: clamp01(selfHits > readerHits * 3 && readerHits < 2 ? 0.7 : 0.1),
    performedPersonalizationPenalty: clamp01(presence(t, ['people like you', 'professionals like', 'leaders like', 'companies like']) * 0.8),
    // RTI_AOR: Absence-of-Recognition — when ask is present but recognition is absent
    absenceOfRecognitionPenalty: clamp01(askHits > 0 && recognitionHits === 0 && readerHits < 3 ? 0.65 : (askHits > 0 && recognitionHits === 0 ? 0.35 : 0.05)),
  };

  // T2, T3: Soft direction expanded; coercion check uses actual coercion terms
  const ap = {
    realOptionality: clamp01(optionalityHits / 2),
    // T2: More soft direction signals
    softDirection: clamp01(presence(t, ['might', 'could', 'consider', 'worth', 'let me know', 'would you like', 'could you', 'would it be worth', 'take a look', 'feel free']) * 0.7),
    readerControlPreserved: clamp01(coercionHits === 0 ? 0.8 : (coercionHits === 1 ? 0.4 : 0.15)),
    falseOptionalityPenalty: clamp01(optionalityHits > 0 && coercionHits > 0 ? 0.8 : 0.05),
    coercionPenalty: clamp01(coercionHits / 2),
    assumedClosePenalty: clamp01(presence(t, ['i\'ll send', 'i\'ll schedule', 'i\'ll set up']) * 0.7),
    relationalPressurePenalty: clamp01(presence(t, ['favor', 'appreciate if', 'would mean a lot']) * 0.6),
  };

  // T4: Expanded low-friction detection
  const lfm = {
    lowFrictionPath: clamp01(presence(t, ['reply', 'click', 'one question', 'quick', 'let me know', 'take a look', 'worth a', 'feel free']) * 0.8),
    boundedCommitment: clamp01(presence(t, ['15 minutes', '15-minute', 'quick call', 'brief', 'short', 'walkthrough']) * 0.7),
    responseSimplicity: clamp01(askHits <= 1 ? 0.8 : (askHits === 2 ? 0.5 : 0.2)),
    highEffortPenalty: clamp01(frictionHits / 2),
    branchingPenalty: clamp01(hardAskHits > 2 ? 0.8 : (hardAskHits > 1 ? 0.4 : 0.1)),
    reviewBurdenPenalty: clamp01(presence(t, ['read through', 'look over', 'review this document', 'mark up']) && wordCount > 100 ? 0.7 : 0.1),
    orphanedAskPenalty: clamp01(askHits > 0 && valueHits === 0 && contextHits === 0 ? 0.8 : 0.1),
  };

  const ar = {
    askJustificationSupport: clamp01(contextHits > 0 && askHits > 0 ? 0.8 : (contextHits > 0 || valueHits > 1 ? 0.5 : 0.15)),
    proportionalitySupport: clamp01(valueHits >= askHits ? 0.8 : 0.2),
    sequenceSupport: clamp01(presence(firstSentence, ['following', 'regarding', 'as discussed', 'per our', 'based on']) * 0.8),
    continuitySupport: clamp01(contextHits / 2),
    unsupportedAskPenalty: clamp01(askHits > 0 && contextHits === 0 && valueHits === 0 ? 0.8 : 0.1),
    supportMisfitPenalty: clamp01(selfHits > readerHits + valueHits && readerHits < 2 ? 0.7 : 0.1),
    sequenceInvalidationPenalty: clamp01(askHits > 0 ? presence(firstSentence, ['hope', 'doing well', 'just wanted']) * 0.6 : 0.05),
  };

  const ad = {
    requestCount: askHits,
    valueBearingSentenceCount: Math.max(1, sentences.filter(s => count(s, valueTerms) > 0).length),
    totalSentenceCount: sentenceCount,
    requestConcentration: clamp01(askHits / Math.max(1, sentenceCount)),
  };

  const ep = {
    askBurdenScore: clamp01(hardAskHits / 2),
    timeDemand: clamp01(presence(t, ['30 minutes', 'an hour', 'this week', 'by friday', 'by wednesday', 'by tomorrow', 'next week']) * 0.6),
    attentionDemand: clamp01(frictionHits / 2),
    commitmentDemand: clamp01(presence(t, ['sign', 'commit', 'decide', 'approve']) * 0.7),
    valueSupportScore: clamp01(valueHits / Math.max(1, sentenceCount)),
    pressureSignals: clamp01(pressureHits / 2),
    urgencyPressure: clamp01(presence(t, ['urgent', 'asap', 'immediately', 'cannot wait']) * 0.8),
    relationalPressure: clamp01(presence(t, ['favor', 'personally', 'appreciate if']) * 0.6),
  };

  // T6: Reader-useful framing baseline
  const of_ = {
    readerUsefulFraming: clamp01(
      readerHits > 0 && valueHits > 0
        ? Math.min(readerHits, valueHits) / Math.max(1, sentenceCount)
        : (valueHits > 0 ? 0.2 : 0)
    ),
    senderPromotionalPenalty: clamp01(promotionalHits / 2),
    mixedOfferPenalty: clamp01(promotionalHits > 0 && valueHits > 0 ? 0.5 : 0.05),
  };

  // T7: Expanded PV signals
  const pv = {
    usefulValueVisibility: valueCoverage,
    readerFit: clamp01(readerHits > 0 && valueHits > 0 ? 0.7 : (valueHits > 0 ? 0.3 : 0.1)),
    immediateUsability: clamp01(presence(t, ['attached', 'link', 'here is', 'ready', 'available', 'try it', 'here is the link', 'here is the fix', 'included']) * 0.7),
    borrowedValuePenalty: clamp01(metricHits > 0 && outcomeHits === 0 ? 0.8 : 0.05),
    genericValuePenalty: clamp01(genericHits / 3),
    pressureSuppressionPenalty: clamp01(pressureHits > 0 && valueHits === 0 ? 0.7 : 0.05),
  };

  // SSA: Sequential Structure Analysis — ask/value order matters for RTI
  const ssaSentences = t.split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(s => s.length > 0);
  if (ssaSentences.length >= 2) {
    const earlyText = ssaSentences.slice(0, Math.ceil(ssaSentences.length / 3)).join(' ');
    const lateText = ssaSentences.slice(Math.floor(ssaSentences.length * 2 / 3)).join(' ');
    const earlyAskHits = count(earlyText, ['reply', 'approve', 'confirm', 'schedule', 'review', 'decide']);
    const earlyValueHits = count(earlyText, ['resolve', 'fix', 'save', 'reduce', 'improve', 'outcome', 'benefit', 'data shows']);
    // Ask-before-value: penalize VBA coverage
    if (earlyAskHits > 0 && earlyValueHits === 0) {
      vba.valueBeforeAskCoverage = clamp01(vba.valueBeforeAskCoverage * 0.70);
      vba.valueReaderFit = clamp01(vba.valueReaderFit * 0.75);
    }
    // Absence-of-recognition + ask: penalize AR
    if (recognitionHits === 0 && askHits > 0) {
      ar.askJustificationSupport = clamp01(ar.askJustificationSupport * 0.60);
    }
  }

  return {
    contract: { vba, rr, ap, lfm, ar, ad, ep, of: of_, pv },
    trace: {
      normalization,
      subcomponents: { vba, rr, ap, lfm, ar, ad, ep, of: of_, pv } as unknown as Record<string, Record<string, number>>,
    },
  };
};
