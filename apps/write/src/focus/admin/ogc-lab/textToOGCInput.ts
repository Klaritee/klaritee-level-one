/**
 * OGC Text-to-Signal Extraction
 *
 * Deterministic extraction bridge from raw text to OgcAlgorithmInputs.
 * Detects outcome visibility, timing relevance, decision ease, consequence framing,
 * path simplicity, ask proportionality, action momentum, and outcome fit.
 * Also infers purpose, ask burden, and edge type from text signals.
 */
import type { OgcAlgorithmInputs } from '../../../verification/doctrines/ogc/contracts/inputs';
import type { OgcPurpose, OgcAskBurden, OgcEdgeType } from '../../../verification/doctrines/ogc/core/edgeTypes';

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const hasWordChar = (term: string) => /\w/.test(term);
const count = (text: string, terms: string[]) => terms.reduce((acc, term) => {
  const pattern = hasWordChar(term) ? new RegExp(`\\b${term}\\b`, 'gi') : new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  return acc + (text.match(pattern)?.length ?? 0);
}, 0);
const presence = (text: string, terms: string[]) => (count(text, terms) > 0 ? 1 : 0);

// ---- Phrase families ----

const OUTCOME_VISIBLE_PHRASES = [
  'so you can', 'which would let you', 'this would resolve', 'this would help you',
  'to avoid', 'to move forward on', 'this will save', 'this will reduce',
  'this will improve', 'this will fix', 'the result will be', 'you will see',
  'the benefit is', 'the outcome is', 'this gives you', 'this removes',
  'this unblocks', 'this addresses', 'this closes', 'this eliminates',
];

const OUTCOME_MISSING_PHRASES = [
  'let me know', 'happy to chat', 'open to connecting', 'let me know what you think',
  'would love to discuss', 'happy to help', 'feel free to', 'whenever you get a chance',
  'just wanted to share', 'thought you might find this interesting',
];

const VAGUE_OUTCOME_PHRASES = [
  'explore opportunities', 'discuss possibilities', 'synergies', 'alignment',
  'touch base about', 'connect on', 'loop in on', 'get your thoughts',
];

const TIMING_PRESENT_PHRASES = [
  'before the deadline', 'this week', 'by friday', 'now that', 'given where things are',
  'before the launch', 'while the window is open', 'before it closes',
  'the sooner', 'in time for', 'ahead of', 'before we lose',
];

const TIMING_ARTIFICIAL_PHRASES = [
  'asap', 'urgent', 'immediately', 'right away', 'cannot wait',
  'time-sensitive', 'act now', 'limited time', 'do not miss',
];

const DELAY_COST_PHRASES = [
  'if we wait', 'every day we delay', 'the longer we wait', 'risk increases',
  'window closes', 'opportunity narrows', 'cost grows', 'before it expires',
];

const CLEAR_ACTION_PHRASES = [
  'reply with', 'click here', 'reply yes', 'approve this', 'sign here',
  'confirm by', 'just reply', 'one click', 'hit reply', 'schedule here',
  'book a time', 'take a look and', 'review and confirm',
];

const NEXT_STEP_PHRASES = [
  'next step', 'the next thing', 'all you need to do', 'just need your',
  'here is what to do', 'the action is', 'please proceed with',
];

const HIGH_EFFORT_PHRASES = [
  'review the entire', 'read through all', 'compile a report', 'gather your team',
  'fill out the form', 'schedule with multiple', 'coordinate across',
  'create a presentation', 'prepare documentation', 'multiple steps',
];

const CONSEQUENCE_PRESENT_PHRASES = [
  'if you approve', 'if we proceed', 'the impact would be', 'this saves',
  'this prevents', 'this avoids', 'without this', 'if we delay',
  'the cost of waiting', 'the risk of not', 'missing this means',
];

const CONSEQUENCE_ABSENT_PHRASES = [
  'no pressure', 'totally optional', 'whenever works', 'up to you entirely',
  'no rush at all', 'if you feel like it',
];

const OPTIONAL_DRIFT_PHRASES = [
  'if you are interested', 'no obligation', 'just an idea', 'thought experiment',
  'food for thought', 'something to consider', 'maybe someday', 'when you get around to it',
];

const MOTION_CARRYOVER_PHRASES = [
  'following up on', 'as discussed', 'per our', 'continuing from',
  'building on', 'picking up where', 'moving forward from',
  'based on our agreement', 'since we decided',
];

const CONTEXT_ANCHOR_TERMS = [
  'following up', 'as discussed', 'regarding', 'per our', 'based on',
  'given the', 'in light of', 'because of', 'since our',
];

const READER_NEED_TERMS = [
  'your team needs', 'your constraint', 'your deadline', 'your bottleneck',
  'your blocker', 'what you asked for', 'your requirement', 'your priority',
];

// ---- Normalization ----

export interface TextNormalizationResult {
  rawInput: string; canonicalInput: string; normalizedInput: string; charCount: number; wordCount: number;
}

export interface OGCExtractionTrace {
  normalization: TextNormalizationResult;
  subcomponents: Record<string, Record<string, number>>;
}

const normalizeText = (input: string): TextNormalizationResult => {
  const canonicalInput = input.replace(/\r\n/g, '\n').trim();
  const normalizedInput = canonicalInput.toLowerCase().replace(/\s+/g, ' ').trim();
  return { rawInput: input, canonicalInput, normalizedInput, charCount: canonicalInput.length, wordCount: canonicalInput ? canonicalInput.split(/\s+/).length : 0 };
};

// ---- Context inference ----

function inferPurpose(t: string): OgcPurpose {
  if (presence(t, ['pricing', 'cost', 'quote', 'investment', 'budget'])) return 'PRICING';
  if (presence(t, ['proposal', 'recommend', 'suggest we', 'i propose'])) return 'PROPOSAL';
  if (presence(t, ['following up', 'as discussed', 'per our', 'checking in on'])) return 'FOLLOW_UP';
  if (presence(t, ['reconnect', 'been a while', 'long time', 'catching up'])) return 'RECONNECT';
  if (presence(t, ['attached', 'here is the', 'sharing', 'resource', 'fyi'])) return 'RESOURCE';
  return 'NUDGE';
}

function inferAskBurden(t: string): OgcAskBurden {
  const highEffort = count(t, HIGH_EFFORT_PHRASES);
  const clearAction = count(t, CLEAR_ACTION_PHRASES);
  const nextStep = count(t, NEXT_STEP_PHRASES);
  if (highEffort >= 2) return 'HIGH';
  if (highEffort >= 1 && clearAction === 0) return 'HIGH';
  if (clearAction > 0 || nextStep > 0) return 'LOW';
  return 'MEDIUM';
}

function inferEdgeType(t: string, wordCount: number): OgcEdgeType {
  const askHits = count(t, [...CLEAR_ACTION_PHRASES, ...NEXT_STEP_PHRASES, 'approve', 'confirm', 'reply', 'schedule']);
  if (askHits === 0 && count(t, OUTCOME_MISSING_PHRASES) === 0) return 'NO_ASK';
  if (askHits === 0 && presence(t, ['attached', 'resource', 'fyi', 'sharing'])) return 'RESOURCE_ONLY';
  if (count(t, CONTEXT_ANCHOR_TERMS) >= 2 && count(t, READER_NEED_TERMS) >= 1) return 'HIGH_CONTEXT';
  return 'NONE';
}

// ---- Main extraction ----

export const extractOGCInputFromText = (input: string): { contract: OgcAlgorithmInputs; trace: OGCExtractionTrace } => {
  const normalization = normalizeText(input);
  const t = normalization.normalizedInput;
  const sentences = t.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const sentenceCount = Math.max(1, sentences.length);

  // Signal detection
  const outcomeVisibleHits = count(t, OUTCOME_VISIBLE_PHRASES);
  const outcomeMissingHits = count(t, OUTCOME_MISSING_PHRASES);
  const vagueOutcomeHits = count(t, VAGUE_OUTCOME_PHRASES);
  const timingPresentHits = count(t, TIMING_PRESENT_PHRASES);
  const timingArtificialHits = count(t, TIMING_ARTIFICIAL_PHRASES);
  const delayCostHits = count(t, DELAY_COST_PHRASES);
  const clearActionHits = count(t, CLEAR_ACTION_PHRASES);
  const nextStepHits = count(t, NEXT_STEP_PHRASES);
  const highEffortHits = count(t, HIGH_EFFORT_PHRASES);
  const consequencePresentHits = count(t, CONSEQUENCE_PRESENT_PHRASES);
  const consequenceAbsentHits = count(t, CONSEQUENCE_ABSENT_PHRASES);
  const optionalDriftHits = count(t, OPTIONAL_DRIFT_PHRASES);
  const motionCarryoverHits = count(t, MOTION_CARRYOVER_PHRASES);
  const contextAnchorHits = count(t, CONTEXT_ANCHOR_TERMS);
  const readerNeedHits = count(t, READER_NEED_TERMS);
  const readerHits = count(t, ['you', 'your']);

  // ---- OV: Outcome Visibility ----
  const OV = {
    readerBenefitStatementPresence: clamp01(outcomeVisibleHits / Math.max(1, sentenceCount)),
    resolutionVisibilityPresence: clamp01(presence(t, ['resolve', 'fix', 'unblock', 'close', 'eliminate', 'address']) * 0.7),
    gainClarityPresence: clamp01(presence(t, ['save', 'reduce', 'improve', 'increase', 'gain', 'benefit']) * 0.7),
    outcomeSpecificityPresence: clamp01(outcomeVisibleHits > 0 && readerHits > 0 ? 0.7 : (outcomeVisibleHits > 0 ? 0.3 : 0.1)),
    vagueOutcomePenalty: clamp01((vagueOutcomeHits + outcomeMissingHits) / Math.max(1, sentenceCount)),
    detachedOutcomePenalty: clamp01(outcomeMissingHits > 0 && outcomeVisibleHits === 0 ? 0.6 : 0.05),
  };

  // ---- TR: Timing Relevance ----
  const TR = {
    temporalMarkerPresence: clamp01(timingPresentHits / 2),
    impliedTimingRelevancePresence: clamp01(presence(t, ['now that', 'given where', 'before the', 'while']) * 0.6),
    delayCostVisibility: clamp01(delayCostHits / 2),
    actionNowLegitimacy: clamp01(timingPresentHits > 0 && contextAnchorHits > 0 ? 0.7 : (timingPresentHits > 0 ? 0.3 : 0.1)),
    noTimingSignalPenalty: clamp01(timingPresentHits === 0 && delayCostHits === 0 ? 0.6 : 0.1),
    artificialUrgencyPenalty: clamp01(timingArtificialHits > 0 && contextAnchorHits === 0 ? 0.7 : (timingArtificialHits / 3)),
  };

  // ---- DE: Decision Ease ----
  const DE = {
    nextStepClarityPresence: clamp01((clearActionHits + nextStepHits) / 2),
    actionInstructionSpecificity: clamp01(clearActionHits > 0 ? 0.7 : (nextStepHits > 0 ? 0.4 : 0.1)),
    executionUsability: clamp01(clearActionHits > 0 && highEffortHits === 0 ? 0.7 : 0.2),
    decisionCompressionPresence: clamp01(presence(t, ['just', 'simply', 'all you need', 'one step', 'quick']) * 0.6),
    unclearActionPenalty: clamp01(clearActionHits === 0 && nextStepHits === 0 ? 0.6 : 0.1),
    cognitiveEffortPenalty: clamp01(highEffortHits / 2),
  };

  // ---- CF: Consequence Framing ----
  const CF = {
    inactionCostPresence: clamp01(delayCostHits / 2),
    actionBenefitPresence: clamp01(consequencePresentHits / 2),
    consequenceSignalPresence: clamp01((consequencePresentHits + delayCostHits) / Math.max(1, sentenceCount)),
    subtlePressureLegitimacy: clamp01(consequencePresentHits > 0 && contextAnchorHits > 0 ? 0.6 : 0.1),
    noConsequencePenalty: clamp01(consequencePresentHits === 0 && delayCostHits === 0 ? 0.6 : 0.1),
    detachedConsequencePenalty: clamp01(consequenceAbsentHits / 2),
  };

  // ---- PS: Path Simplicity ----
  const PS = {
    pathClarityPresence: clamp01(clearActionHits > 0 ? 0.7 : (nextStepHits > 0 ? 0.4 : 0.1)),
    pathBrevityPresence: clamp01(presence(t, ['one step', 'single', 'just reply', 'quick', 'simple']) * 0.7),
    lowStepCountPresence: clamp01(clearActionHits > 0 && highEffortHits === 0 ? 0.7 : 0.2),
    frictionlessTransitionPresence: clamp01(presence(t, ['click here', 'reply yes', 'hit reply', 'one click', 'book a time']) * 0.8),
    highEffortPenalty: clamp01(highEffortHits / 2),
    pathComplexityPenalty: clamp01(highEffortHits > 1 ? 0.6 : (highEffortHits > 0 ? 0.3 : 0.05)),
  };

  // ---- AP: Ask Proportionality ----
  const AP = {
    askSizeToValueFit: clamp01(outcomeVisibleHits > 0 && clearActionHits > 0 ? 0.7 : (outcomeVisibleHits > 0 ? 0.4 : 0.15)),
    burdenMatchPresence: clamp01(highEffortHits === 0 && clearActionHits > 0 ? 0.7 : (highEffortHits === 0 ? 0.3 : 0.1)),
    proportionalityLegitimacy: clamp01(outcomeVisibleHits >= clearActionHits ? 0.7 : 0.25),
    oversizedAskPenalty: clamp01(highEffortHits > 0 && outcomeVisibleHits === 0 ? 0.7 : (highEffortHits > outcomeVisibleHits ? 0.4 : 0.05)),
  };

  // ---- AM: Action Momentum ----
  const AM = {
    motionCarryoverPresence: clamp01(motionCarryoverHits / 2),
    contextLinkedMovementPresence: clamp01(contextAnchorHits > 0 && clearActionHits > 0 ? 0.7 : (contextAnchorHits > 0 ? 0.3 : 0.1)),
    activeMomentumPresence: clamp01(motionCarryoverHits > 0 && outcomeVisibleHits > 0 ? 0.7 : (motionCarryoverHits > 0 ? 0.3 : 0.1)),
    inertResetPenalty: clamp01(optionalDriftHits > 0 ? 0.6 : (motionCarryoverHits === 0 && contextAnchorHits === 0 ? 0.5 : 0.1)),
  };

  // ---- OF: Outcome Fit ----
  const OF = {
    outcomeToSituationFit: clamp01(outcomeVisibleHits > 0 && contextAnchorHits > 0 ? 0.7 : (outcomeVisibleHits > 0 ? 0.3 : 0.1)),
    readerNeedAlignment: clamp01(readerNeedHits / 2),
    contextSpecificBenefitFit: clamp01(readerHits > 0 && outcomeVisibleHits > 0 ? 0.6 : 0.15),
    misfitPenalty: clamp01(outcomeMissingHits > 0 && readerNeedHits === 0 ? 0.5 : 0.05),
  };

  const purpose = inferPurpose(t);
  const askBurden = inferAskBurden(t);
  const edgeType = inferEdgeType(t, normalization.wordCount);

  return {
    contract: { OV, TR, DE, CF, PS, AP, AM, OF, purpose, askBurden, edgeType },
    trace: {
      normalization,
      subcomponents: { OV, TR, DE, CF, PS, AP, AM, OF } as unknown as Record<string, Record<string, number>>,
    },
  };
};
