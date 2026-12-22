/**
 * NTI Text-to-Signal Extraction
 *
 * Deterministic extraction bridge from raw text to NtiAlgorithmInputs.
 * Detects tension presence, relevance, momentum, directionality, resolution,
 * false tension, fragmentation, and suppression.
 * Also infers purpose, relationship, and edge type from text signals.
 */
import type { NtiAlgorithmInputs } from '../../../verification/doctrines/nti/contracts/inputs';
import type { NtiPurpose, NtiRelationship, NtiEdgeType } from '../../../verification/doctrines/nti/core/edgeTypes';

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const hasWordChar = (term: string) => /\w/.test(term);
const count = (text: string, terms: string[]) => terms.reduce((acc, term) => {
  const pattern = hasWordChar(term) ? new RegExp(`\\b${term}\\b`, 'gi') : new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  return acc + (text.match(pattern)?.length ?? 0);
}, 0);
const presence = (text: string, terms: string[]) => (count(text, terms) > 0 ? 1 : 0);

// ==== Phrase families ====

// TP: Tension Presence
const TRANSITION_INDICATOR_PHRASES = [
  'however', 'but', 'the problem is', 'the challenge is', 'the issue is',
  'what changed is', 'the shift is', 'the risk is', 'the gap is',
  'the question is', 'the concern is', 'the constraint is',
  'on the other hand', 'despite this', 'that said',
];
const PROBLEM_OPPORTUNITY_PHRASES = [
  'the problem', 'the opportunity', 'the risk', 'the gap',
  'the blocker', 'the bottleneck', 'the failure', 'the breakdown',
  'we discovered', 'we found', 'it turns out', 'the data shows',
  'the analysis reveals', 'the audit found',
];
const DECISION_POINT_PHRASES = [
  'the decision is', 'you need to decide', 'the choice is', 'the trade-off is',
  'there are two paths', 'the fork is', 'the options are',
  'this requires a call', 'this needs your decision', 'this is the call',
];
const STAKES_INTRODUCTION_PHRASES = [
  'at stake', 'the cost of', 'the impact is', 'this affects',
  'the consequence is', 'what happens if', 'the downside is',
  'the exposure is', 'the risk to', 'failure means',
  'if we miss this', 'if this fails', 'without action',
];
const NO_TENSION_PHRASES = [
  'hope you are doing well', 'just wanted to share', 'no action needed',
  'fyi', 'for your awareness', 'thought you might find this interesting',
  'no rush', 'whenever you get a chance', 'just checking in',
  'hope all is well', 'happy to chat', 'let me know if you want to connect',
];
const INERT_OPENING_PHRASES = [
  'hope you are doing well', 'hope this finds you well', 'happy monday',
  'good morning', 'just touching base', 'wanted to reach out',
  'thought i would drop a note', 'quick hello',
];

// TR: Tension Relevance
const READER_SITUATION_PHRASES = [
  'your situation', 'your challenge', 'your blocker', 'your constraint',
  'your deadline', 'your timeline', 'your pipeline', 'your team faces',
  'your bottleneck', 'given what you are dealing with', 'your priority',
];
const CONTEXT_MATCHED_TENSION_PHRASES = [
  'because of your', 'given your', 'specific to your', 'for your team',
  'based on your', 'in your case', 'for your workflow', 'your deployment',
  'your architecture', 'your environment',
];
const RELEVANT_DECISION_PHRASES = [
  'this means for you', 'the impact on your', 'how this affects your',
  'what this changes for', 'the consequence for your', 'your exposure to',
];
const GENERIC_PRESSURE_PHRASES = [
  'companies everywhere', 'everyone faces', 'the market demands',
  'industry trend', 'best practice requires', 'standards dictate',
  'competitors are', 'the world is changing', 'digital transformation',
];

// TM: Tension Momentum
const PRESSURE_CONTINUITY_PHRASES = [
  'furthermore', 'moreover', 'additionally', 'on top of that',
  'compounding this', 'making matters worse', 'adding to the pressure',
  'which means', 'as a result', 'consequently', 'therefore',
];
const ESCALATION_PHRASES = [
  'escalating', 'growing', 'accelerating', 'intensifying', 'worsening',
  'the longer we wait', 'every day', 'each passing', 'time is running',
  'the window is closing', 'the gap is widening',
];
const MOMENTUM_DROP_PHRASES = [
  'anyway', 'in any case', 'regardless', 'moving on', 'on another note',
  'separately', 'unrelated', 'by the way', 'on a different topic',
];

// TD: Tension Directionality
const OUTCOME_DIRECTION_PHRASES = [
  'this leads to', 'the path forward', 'the next step', 'where this goes',
  'the outcome would be', 'this resolves into', 'the destination is',
  'this points toward', 'this moves us toward', 'the goal is',
];
const NEXT_STEP_VECTOR_PHRASES = [
  'reply with', 'approve by', 'confirm before', 'schedule by',
  'review and', 'decide by', 'respond with', 'submit before',
  'take action on', 'move forward with',
];
const DESTINATION_CLARITY_PHRASES = [
  'so you can', 'which will let you', 'enabling you to', 'allowing your team to',
  'this will resolve', 'this will unblock', 'this will fix',
  'the result will be', 'the outcome is',
];
const CIRCULARITY_PHRASES = [
  'let me know your thoughts', 'what do you think', 'happy to discuss',
  'would love to chat', 'open to connecting', 'circle back',
  'touch base', 'connect sometime', 'catch up when you can',
];
const WEAK_DIRECTION_PHRASES = [
  'maybe we could', 'perhaps', 'possibly', 'it might be worth',
  'something to think about', 'food for thought', 'just an idea',
  'no particular direction', 'we will see',
];

// RS: Resolution Structure
const CLEAR_RESOLUTION_PHRASES = [
  'reply approve', 'confirm by', 'approve before', 'sign off on',
  'schedule a call for', 'review and approve', 'submit your',
  'the fix is', 'the solution is', 'here is the resolution',
];
const ACTION_IMPLICATION_PHRASES = [
  'once approved', 'after confirmation', 'when you confirm',
  'upon approval', 'after you decide', 'once you reply',
  'this will trigger', 'this activates', 'this unlocks',
];
const CLOSURE_TO_MOTION_PHRASES = [
  'i will push the patch', 'we will deploy', 'the team will execute',
  'implementation begins', 'we proceed with', 'rollout starts',
  'the change goes live', 'the fix ships',
];
const UNRESOLVED_TENSION_PHRASES = [
  'to be determined', 'tbd', 'we will figure it out', 'remains unclear',
  'pending further discussion', 'no clear next step', 'open question',
  'unresolved', 'still deciding', 'no resolution yet',
];

// FT: False Tension
const ARTIFICIAL_URGENCY_PHRASES = [
  'urgent', 'asap', 'immediately', 'right away', 'cannot wait',
  'time-sensitive', 'act now', 'limited time', 'do not miss',
  'last chance', 'final opportunity', 'expires soon',
  // Masked urgency patterns
  'before this window closes', 'while the opportunity exists', 'before it is too late',
  'the clock is ticking', 'this will not last', 'others are already moving',
  'you do not want to be left behind', 'competitors are ahead',
  'the market waits for no one', 'every day you wait',
  'this offer expires', 'spots are filling', 'do not delay',
  'i would hate for you to miss', 'wanted to make sure you saw this before',
];
const MANUFACTURED_STAKES_PHRASES = [
  'game-changing', 'revolutionary', 'unprecedented', 'once in a lifetime',
  'incredible opportunity', 'massive impact', 'transformative',
  'you cannot afford to miss', 'critical window',
  'absolutely incredible', 'beyond excited', 'this changes everything',
  'never been done before', 'breakthrough', 'paradigm shift',
];
const FALSE_SCARCITY_PHRASES = [
  'only a few spots', 'limited availability', 'filling up fast',
  'almost gone', 'exclusive access', 'running out', 'while supplies last',
  'before it is too late', 'slots are limited',
];

// TF: Tension Fragmentation
const DROPPED_TENSION_PHRASES = [
  'anyway', 'but moving on', 'enough about that', 'on a lighter note',
  'switching gears', 'unrelated but', 'also wanted to mention',
];
const SCATTERED_PRESSURE_PHRASES = [
  'also', 'another thing', 'oh and', 'plus', 'one more thing',
  'i also wanted to', 'while i have you', 'quick aside',
];

// TS: Tension Suppression
const TENSION_AVOIDANCE_PHRASES = [
  'no pressure', 'totally optional', 'no rush at all', 'whenever works',
  'only if you want', 'completely up to you', 'no obligation',
  'just thought i would mention', 'take it or leave it',
];
const POLITENESS_NEUTRALIZATION_PHRASES = [
  'i hope this is okay', 'sorry to bother', 'i do not want to impose',
  'apologies for', 'if it is not too much trouble', 'i know you are busy',
  'please do not feel obligated', 'no worries if not',
];
const TENSION_DEFLECTION_PHRASES = [
  'it is not a big deal', 'nothing urgent', 'minor thing',
  'small ask', 'tiny favor', 'quick question', 'not important but',
];

// ---- Normalization ----

export interface TextNormalizationResult {
  rawInput: string; canonicalInput: string; normalizedInput: string; charCount: number; wordCount: number;
}

export interface NTIExtractionTrace {
  normalization: TextNormalizationResult;
  subcomponents: Record<string, Record<string, number>>;
}

const normalizeText = (input: string): TextNormalizationResult => {
  const canonicalInput = input.replace(/\r\n/g, '\n').trim();
  const normalizedInput = canonicalInput.toLowerCase().replace(/\s+/g, ' ').trim();
  return { rawInput: input, canonicalInput, normalizedInput, charCount: canonicalInput.length, wordCount: canonicalInput ? canonicalInput.split(/\s+/).length : 0 };
};

// ---- Context inference ----

function inferPurpose(t: string): NtiPurpose {
  if (presence(t, ['pricing', 'cost', 'quote', 'investment', 'budget'])) return 'PRICING';
  if (presence(t, ['proposal', 'recommend', 'suggest we', 'i propose'])) return 'PROPOSAL';
  if (presence(t, ['following up', 'as discussed', 'per our', 'checking in on'])) return 'FOLLOW_UP';
  if (presence(t, ['reconnect', 'been a while', 'long time', 'catching up'])) return 'RECONNECT';
  if (presence(t, ['attached', 'here is the', 'sharing', 'resource', 'fyi'])) return 'RESOURCE';
  return 'NUDGE';
}

function inferRelationship(t: string): NtiRelationship {
  if (presence(t, ['as discussed', 'per our', 'our ongoing', 'our partnership', 'we have been working'])) return 'ESTABLISHED';
  if (presence(t, ['following up', 'per our call', 'after our', 'since our meeting', 'your feedback'])) return 'ACTIVE';
  if (presence(t, ['we met at', 'we spoke at', 'someone mentioned', 'referred by'])) return 'WARM';
  return 'COLD';
}

function inferEdgeType(t: string): NtiEdgeType {
  if (presence(t, ['fyi', 'attached', 'sharing', 'resource', 'no action needed'])) return 'RESOURCE_ONLY';
  if (presence(t, ['status update', 'update on', 'progress report', 'weekly update'])) return 'STATUS_UPDATE';
  if (presence(t, ['critical', 'outage', 'incident', 'emergency', 'p0', 'p1', 'sev1'])) return 'CRISIS_MESSAGE';
  return 'NONE';
}

// ---- Main extraction ----

export const extractNTIInputFromText = (input: string): { contract: NtiAlgorithmInputs; trace: NTIExtractionTrace } => {
  const normalization = normalizeText(input);
  const t = normalization.normalizedInput;
  const sentences = t.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const sentenceCount = Math.max(1, sentences.length);

  // Signal counts
  const transitionHits = count(t, TRANSITION_INDICATOR_PHRASES);
  const problemHits = count(t, PROBLEM_OPPORTUNITY_PHRASES);
  const decisionPointHits = count(t, DECISION_POINT_PHRASES);
  const stakesHits = count(t, STAKES_INTRODUCTION_PHRASES);
  const noTensionHits = count(t, NO_TENSION_PHRASES);
  const inertHits = count(t, INERT_OPENING_PHRASES);

  const readerSituationHits = count(t, READER_SITUATION_PHRASES);
  const contextMatchedHits = count(t, CONTEXT_MATCHED_TENSION_PHRASES);
  const relevantDecisionHits = count(t, RELEVANT_DECISION_PHRASES);
  const genericPressureHits = count(t, GENERIC_PRESSURE_PHRASES);

  const continuityhits = count(t, PRESSURE_CONTINUITY_PHRASES);
  const escalationHits = count(t, ESCALATION_PHRASES);
  const momentumDropHits = count(t, MOMENTUM_DROP_PHRASES);

  const outcomeDirectionHits = count(t, OUTCOME_DIRECTION_PHRASES);
  const nextStepHits = count(t, NEXT_STEP_VECTOR_PHRASES);
  const destinationHits = count(t, DESTINATION_CLARITY_PHRASES);
  const circularityHits = count(t, CIRCULARITY_PHRASES);
  const weakDirectionHits = count(t, WEAK_DIRECTION_PHRASES);

  const clearResolutionHits = count(t, CLEAR_RESOLUTION_PHRASES);
  const actionImplicationHits = count(t, ACTION_IMPLICATION_PHRASES);
  const closureHits = count(t, CLOSURE_TO_MOTION_PHRASES);
  const unresolvedHits = count(t, UNRESOLVED_TENSION_PHRASES);

  const artificialUrgencyHits = count(t, ARTIFICIAL_URGENCY_PHRASES);
  const manufacturedStakesHits = count(t, MANUFACTURED_STAKES_PHRASES);
  const falseScarcityHits = count(t, FALSE_SCARCITY_PHRASES);

  const droppedTensionHits = count(t, DROPPED_TENSION_PHRASES);
  const scatteredHits = count(t, SCATTERED_PRESSURE_PHRASES);

  const avoidanceHits = count(t, TENSION_AVOIDANCE_PHRASES);
  const neutralizationHits = count(t, POLITENESS_NEUTRALIZATION_PHRASES);
  const deflectionHits = count(t, TENSION_DEFLECTION_PHRASES);

  // ---- TP: Tension Presence ----
  const TP = {
    transitionIndicatorPresence: clamp01(transitionHits / Math.max(1, sentenceCount)),
    problemOpportunityFraming: clamp01(problemHits / Math.max(1, sentenceCount)),
    decisionPointPresence: clamp01(decisionPointHits / 2),
    stakesIntroductionPresence: clamp01(stakesHits / 2),
    noTensionPenalty: clamp01(noTensionHits / Math.max(1, sentenceCount)),
    inertOpeningPenalty: clamp01(inertHits > 0 ? 0.6 : 0.05),
  };

  // ---- TR: Tension Relevance ----
  const TR = {
    readerSituationAlignment: clamp01(readerSituationHits / Math.max(1, sentenceCount)),
    contextMatchedTension: clamp01(contextMatchedHits / Math.max(1, sentenceCount)),
    relevantDecisionLinkage: clamp01(relevantDecisionHits / 2),
    readerSpecificPressureAlignment: clamp01(readerSituationHits > 0 && stakesHits > 0 ? 0.7 : (readerSituationHits > 0 ? 0.3 : 0.1)),
    irrelevantTensionPenalty: clamp01(genericPressureHits / Math.max(1, sentenceCount)),
    genericPressurePenalty: clamp01(genericPressureHits > 0 && readerSituationHits === 0 ? 0.6 : (genericPressureHits / 3)),
  };

  // ---- TM: Tension Momentum ----
  const TM = {
    sentenceToSentencePressureContinuity: clamp01(continuityhits / Math.max(1, sentenceCount)),
    escalationConsistency: clamp01(escalationHits / 2),
    forwardPressureSustainment: clamp01(transitionHits > 0 && (stakesHits > 0 || escalationHits > 0) ? 0.7 : (transitionHits > 0 ? 0.3 : 0.1)),
    transitionCarryoverPresence: clamp01(continuityhits > 0 ? 0.6 : 0.1),
    momentumDropPenalty: clamp01(momentumDropHits / Math.max(1, sentenceCount)),
    staticMiddlePenalty: clamp01(transitionHits === 0 && continuityhits === 0 && escalationHits === 0 ? 0.5 : 0.1),
  };

  // ---- TD: Tension Directionality ----
  const TD = {
    outcomeDirectionPresence: clamp01(outcomeDirectionHits / 2),
    nextStepVectorPresence: clamp01(nextStepHits / 2),
    destinationClarityPresence: clamp01(destinationHits / 2),
    narrativeAimPresence: clamp01(outcomeDirectionHits > 0 && nextStepHits > 0 ? 0.7 : (outcomeDirectionHits > 0 ? 0.4 : 0.1)),
    weakDirectionPenalty: clamp01((weakDirectionHits + circularityHits) / Math.max(1, sentenceCount)),
    circularityPenalty: clamp01(circularityHits > 0 && nextStepHits === 0 ? 0.6 : (circularityHits / 3)),
  };

  // ---- RS: Resolution Structure ----
  const RS = {
    clearResolutionPresence: clamp01(clearResolutionHits / 2),
    actionImplicationPresence: clamp01(actionImplicationHits / 2),
    closureToMotionPresence: clamp01(closureHits / 2),
    resolutionSpecificityPresence: clamp01(clearResolutionHits > 0 && closureHits > 0 ? 0.7 : (clearResolutionHits > 0 ? 0.3 : 0.1)),
    unresolvedTensionPenalty: clamp01(unresolvedHits / Math.max(1, sentenceCount)),
    noResolutionPenalty: clamp01(clearResolutionHits === 0 && actionImplicationHits === 0 && closureHits === 0 ? 0.6 : 0.1),
  };

  // MUSD: Masked-Urgency Structural Detector
  // Detects urgency from structure/implication rather than overt keywords
  const consequenceHits = count(t, ['if we wait', 'if we delay', 'cost grows', 'risk increases', 'window closes', 'opportunity narrows', 'before it is too late', 'every day', 'the longer we wait']);
  const hasConcreteTimingBasis = presence(t, ['following up', 'as discussed', 'per our', 'your deadline', 'your timeline', 'your blocker']) > 0;
  const hasEscalationPattern = count(t, ESCALATION_PHRASES) > 0;
  const hasTransitionJustification = transitionHits > 0 && readerSituationHits > 0;
  const maskedUrgencyScore = clamp01(
    (consequenceHits > 0 && !hasConcreteTimingBasis ? 0.35 : 0) +
    (hasEscalationPattern && !hasTransitionJustification ? 0.25 : 0) +
    (artificialUrgencyHits > 0 && readerSituationHits === 0 ? 0.20 : 0)
  );

  // ---- FT: False Tension ----
  const FT = {
    artificialUrgencyDensity: clamp01(Math.max(artificialUrgencyHits / Math.max(1, Math.ceil(sentenceCount / 2)), maskedUrgencyScore)),
    manufacturedStakesDensity: clamp01(manufacturedStakesHits / Math.max(1, Math.ceil(sentenceCount / 2))),
    falseScarcityPenalty: clamp01(falseScarcityHits / Math.max(1, Math.ceil(sentenceCount / 2))),
    forcedPressurePenalty: clamp01(Math.max(
      artificialUrgencyHits > 0 && readerSituationHits === 0 ? 0.55 : (artificialUrgencyHits > 0 ? 0.25 : 0.05),
      maskedUrgencyScore * 0.8
    )),
  };

  // ---- TF: Tension Fragmentation ----
  const TF = {
    introducedButDroppedTension: clamp01(droppedTensionHits / Math.max(1, sentenceCount)),
    scatteredPressureDensity: clamp01(scatteredHits / Math.max(1, sentenceCount)),
    brokenThreadPenalty: clamp01(droppedTensionHits > 0 && transitionHits > 0 ? 0.5 : 0.05),
    unresolvedBranchPenalty: clamp01(scatteredHits > 1 ? 0.4 : (scatteredHits > 0 ? 0.2 : 0.05)),
  };

  // ---- TS: Tension Suppression ----
  const TS = {
    avoidedStakesDensity: clamp01(avoidanceHits / Math.max(1, sentenceCount)),
    politenessNeutralizationDensity: clamp01(neutralizationHits / Math.max(1, sentenceCount)),
    tensionDeflectionPenalty: clamp01(deflectionHits / Math.max(1, sentenceCount)),
    lowConsequenceSuppressionPenalty: clamp01(avoidanceHits > 0 && stakesHits === 0 ? 0.5 : 0.05),
  };

  const purpose = inferPurpose(t);
  const relationship = inferRelationship(t);
  const edgeType = inferEdgeType(t);

  return {
    contract: { TP, TR, TM, TD, RS, FT, TF, TS, purpose, relationship, edgeType },
    trace: {
      normalization,
      subcomponents: { TP, TR, TM, TD, RS, FT, TF, TS } as unknown as Record<string, Record<string, number>>,
    },
  };
};
