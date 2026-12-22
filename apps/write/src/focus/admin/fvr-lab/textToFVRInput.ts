/**
 * FVR Text-to-Signal Extraction
 *
 * Deterministic extraction bridge from raw text to FvrAlgorithmInputs.
 * Detects friction components (time, cognitive, execution, relational, decision)
 * and value components (informational, relevance, outcome, uncertainty reduction).
 * Also infers purpose, relationship, and edge type from text signals.
 */
import type { FvrAlgorithmInputs } from '../../../verification/doctrines/fvr/contracts/inputs';
import type { FvrPurpose, FvrRelationship, FvrEdgeType } from '../../../verification/doctrines/fvr/core/edgeTypes';

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const hasWordChar = (term: string) => /\w/.test(term);
const count = (text: string, terms: string[]) => terms.reduce((acc, term) => {
  const pattern = hasWordChar(term) ? new RegExp(`\\b${term}\\b`, 'gi') : new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  return acc + (text.match(pattern)?.length ?? 0);
}, 0);
const presence = (text: string, terms: string[]) => (count(text, terms) > 0 ? 1 : 0);

// ==== FRICTION phrase families ====

const TIME_DEMAND_PHRASES = ['30 minutes', '1 hour', 'this week', 'by friday', 'by end of day', 'schedule a call', 'block time', 'set aside', 'dedicate time', 'carve out time', 'lengthy', 'extensive review'];
const SCHEDULING_PHRASES = ['schedule', 'calendar', 'book a time', 'find a slot', 'availability', 'coordinate schedules', 'sync up', 'align calendars'];
const TURNAROUND_PHRASES = ['asap', 'urgent', 'immediately', 'right away', 'by tomorrow', 'today', 'before end of day', 'tight deadline', 'time-sensitive'];
const PACING_PHRASES = ['multiple steps', 'several phases', 'over the next few weeks', 'ongoing', 'extended timeline', 'long-term commitment'];

const CONCEPTUAL_DENSITY_PHRASES = ['framework', 'methodology', 'architecture', 'paradigm', 'ecosystem', 'stack', 'infrastructure', 'multi-layered', 'cross-functional', 'integrated platform'];
const AMBIGUITY_PHRASES = ['might', 'could be', 'potentially', 'it depends', 'hard to say', 'unclear', 'tbd', 'open question', 'remains to be seen'];
const INTERPRETATION_BURDEN_PHRASES = ['what this means', 'in other words', 'to clarify', 'essentially', 'basically', 'the implication is', 'reading between the lines'];
const MULTI_CONCEPT_PHRASES = ['additionally', 'furthermore', 'also', 'on top of that', 'another thing', 'plus', 'not to mention', 'and also'];

const STEPS_REQUIRED_PHRASES = ['step 1', 'step 2', 'first you need to', 'then', 'after that', 'next', 'followed by', 'coordinate across', 'gather your team', 'compile a report', 'fill out', 'multiple steps'];
const COORDINATION_PHRASES = ['coordinate with', 'align with', 'loop in', 'get buy-in from', 'involve', 'cross-department', 'multi-team', 'stakeholder alignment'];
const SETUP_BURDEN_PHRASES = ['set up', 'configure', 'install', 'onboard', 'prepare', 'create an account', 'sign up', 'register'];
const FOLLOW_THROUGH_PHRASES = ['follow up', 'check back', 'monitor', 'track', 'maintain', 'ongoing management', 'keep an eye on'];

const SOCIAL_RISK_PHRASES = ['publicly', 'in front of', 'your reputation', 'visible commitment', 'on record', 'stakeholder visibility'];
const REPUTATIONAL_RISK_PHRASES = ['risk', 'exposure', 'liability', 'accountable', 'responsible if', 'blame', 'at stake professionally'];
const OVERREACH_PHRASES = ['i know this is a lot to ask', 'big favor', 'significant commitment', 'major ask', 'substantial request'];
const AWKWARDNESS_PHRASES = ['awkward', 'uncomfortable', 'sensitive', 'delicate', 'difficult conversation', 'hard to say no'];

const DECISION_SCOPE_PHRASES = ['strategic decision', 'major commitment', 'long-term', 'significant investment', 'enterprise-wide', 'company-wide'];
const CHOICE_COMPLEXITY_PHRASES = ['multiple options', 'several paths', 'trade-offs', 'compare', 'evaluate', 'weigh', 'pros and cons'];
const UNCLEAR_FRAME_PHRASES = ['what do you think', 'how should we proceed', 'your thoughts', 'open-ended', 'no clear direction'];
const COMMITMENT_AMBIGUITY_PHRASES = ['not sure what this entails', 'unclear commitment', 'open-ended obligation', 'undefined scope'];

// ==== VALUE phrase families ====

const NEW_INFO_PHRASES = ['new data', 'new finding', 'discovered', 'identified', 'the data shows', 'analysis reveals', 'report shows', 'we found', 'key insight', 'breakthrough'];
const CLARITY_GAIN_PHRASES = ['this clarifies', 'now we know', 'this confirms', 'this resolves the question', 'the answer is', 'clearly', 'specifically'];
const USEFUL_SPECIFICITY_PHRASES = ['the exact', 'specifically', 'the three failure modes', 'the root cause', 'the config change', 'the fix is', 'here is the patch'];
const SIGNAL_DENSITY_PHRASES = ['attached', 'here is the report', 'the dashboard shows', 'metrics indicate', 'the numbers show'];

const READER_NEED_PHRASES = ['your blocker', 'your constraint', 'your deadline', 'your requirement', 'what you asked for', 'your priority', 'your team needs'];
const CONTEXTUAL_FIT_PHRASES = ['for your situation', 'given your context', 'specific to your', 'based on your', 'your workflow', 'your pipeline'];
const SITUATIONAL_RELEVANCE_PHRASES = ['right now', 'at this stage', 'given where things are', 'in your current', 'timely because'];
const ROLE_MATCHED_PHRASES = ['for your role', 'as the lead', 'your responsibility', 'your decision', 'your authority'];

const OUTCOME_CLARITY_PHRASES = ['this will resolve', 'this will fix', 'this will save', 'this will unblock', 'the result will be', 'so you can', 'enabling you to'];
const RESOLUTION_VALUE_PHRASES = ['closes the issue', 'resolves the blocker', 'fixes the failure', 'eliminates the risk', 'removes the bottleneck'];
const PROGRESSION_VALUE_PHRASES = ['moves us forward', 'next phase', 'progress toward', 'advances', 'unlocks the next step'];
const ACTION_BENEFIT_PHRASES = ['once approved', 'after confirmation', 'when you confirm', 'the savings will be', 'the benefit is immediate'];

const UNCERTAINTY_REDUCTION_PHRASES = ['this answers', 'now we know', 'this removes doubt', 'this confirms', 'no longer uncertain', 'the risk is quantified'];
const CONFIDENCE_GAIN_PHRASES = ['you can be confident', 'proven approach', 'tested solution', 'validated', 'verified', 'reliable'];
const AMBIGUITY_REMOVAL_PHRASES = ['clear next step', 'defined path', 'specific plan', 'exact timeline', 'concrete proposal'];
const PREDICTABILITY_PHRASES = ['you will see', 'expect to', 'the timeline is', 'delivery by', 'completion date', 'eta'];

// ---- Normalization ----

export interface TextNormalizationResult {
  rawInput: string; canonicalInput: string; normalizedInput: string; charCount: number; wordCount: number;
}

export interface FVRExtractionTrace {
  normalization: TextNormalizationResult;
  subcomponents: Record<string, Record<string, number>>;
}

const normalizeText = (input: string): TextNormalizationResult => {
  const canonicalInput = input.replace(/\r\n/g, '\n').trim();
  const normalizedInput = canonicalInput.toLowerCase().replace(/\s+/g, ' ').trim();
  return { rawInput: input, canonicalInput, normalizedInput, charCount: canonicalInput.length, wordCount: canonicalInput ? canonicalInput.split(/\s+/).length : 0 };
};

function inferPurpose(t: string): FvrPurpose {
  if (presence(t, ['pricing', 'cost', 'quote', 'investment', 'budget'])) return 'PRICING';
  if (presence(t, ['proposal', 'recommend', 'suggest we', 'i propose'])) return 'PROPOSAL';
  if (presence(t, ['following up', 'as discussed', 'per our', 'checking in on'])) return 'FOLLOW_UP';
  if (presence(t, ['reconnect', 'been a while', 'long time', 'catching up'])) return 'RECONNECT';
  if (presence(t, ['attached', 'here is the', 'sharing', 'resource', 'fyi'])) return 'RESOURCE';
  return 'NUDGE';
}

function inferRelationship(t: string): FvrRelationship {
  if (presence(t, ['as discussed', 'per our', 'our ongoing', 'our partnership'])) return 'ESTABLISHED';
  if (presence(t, ['following up', 'per our call', 'after our', 'since our meeting'])) return 'ACTIVE';
  if (presence(t, ['we met at', 'we spoke at', 'someone mentioned', 'referred by'])) return 'WARM';
  return 'COLD';
}

function inferEdgeType(t: string): FvrEdgeType {
  if (presence(t, ['quick', 'simple', 'just reply', 'one step', 'easy'])) return 'LOW_STAKES';
  if (presence(t, ['complex', 'multi-step', 'enterprise', 'cross-functional', 'architecture'])) return 'HIGH_COMPLEXITY';
  if (presence(t, ['significant commitment', 'major decision', 'high stakes', 'critical', 'irreversible'])) return 'HIGH_RISK_REQUEST';
  return 'NONE';
}

export const extractFVRInputFromText = (input: string): { contract: FvrAlgorithmInputs; trace: FVRExtractionTrace } => {
  const normalization = normalizeText(input);
  const t = normalization.normalizedInput;
  const sentences = t.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const sentenceCount = Math.max(1, sentences.length);
  const wordCount = normalization.wordCount;

  // FRICTION
  const TF = {
    readingTimeDemand: clamp01(wordCount > 100 ? 0.6 : wordCount > 50 ? 0.3 : 0.1),
    schedulingDemand: clamp01(count(t, [...TIME_DEMAND_PHRASES, ...SCHEDULING_PHRASES]) / 2),
    turnaroundDemand: clamp01(count(t, TURNAROUND_PHRASES) / 2),
    pacingBurden: clamp01(count(t, PACING_PHRASES) / 2),
  };
  const CF = {
    conceptualDensity: clamp01(count(t, CONCEPTUAL_DENSITY_PHRASES) / Math.max(1, sentenceCount)),
    ambiguityLoad: clamp01(count(t, AMBIGUITY_PHRASES) / Math.max(1, sentenceCount)),
    interpretationBurden: clamp01(count(t, INTERPRETATION_BURDEN_PHRASES) / Math.max(1, sentenceCount)),
    multiConceptCompressionBurden: clamp01(count(t, MULTI_CONCEPT_PHRASES) / Math.max(1, sentenceCount)),
  };
  const EF = {
    stepsRequired: clamp01(count(t, STEPS_REQUIRED_PHRASES) / 3),
    operationalCoordinationBurden: clamp01(count(t, COORDINATION_PHRASES) / 2),
    setupBurden: clamp01(count(t, SETUP_BURDEN_PHRASES) / 2),
    followThroughBurden: clamp01(count(t, FOLLOW_THROUGH_PHRASES) / 2),
  };
  const RF = {
    socialExposureRisk: clamp01(count(t, SOCIAL_RISK_PHRASES) / 2),
    reputationalRisk: clamp01(count(t, REPUTATIONAL_RISK_PHRASES) / 2),
    relationalOverreachRisk: clamp01(count(t, OVERREACH_PHRASES) / 2),
    awkwardnessPenalty: clamp01(count(t, AWKWARDNESS_PHRASES) / 2),
  };
  const DF = {
    decisionScopeBurden: clamp01(count(t, DECISION_SCOPE_PHRASES) / 2),
    choiceComplexity: clamp01(count(t, CHOICE_COMPLEXITY_PHRASES) / 2),
    unclearDecisionFrame: clamp01(count(t, UNCLEAR_FRAME_PHRASES) / 2),
    commitmentAmbiguityPenalty: clamp01(count(t, COMMITMENT_AMBIGUITY_PHRASES) / 2),
  };

  // VALUE
  const IV = {
    newInformationPresence: clamp01(count(t, NEW_INFO_PHRASES) / 2),
    clarityGainPresence: clamp01(count(t, CLARITY_GAIN_PHRASES) / 2),
    usefulSpecificityPresence: clamp01(count(t, USEFUL_SPECIFICITY_PHRASES) / 2),
    signalDensityPresence: clamp01(count(t, SIGNAL_DENSITY_PHRASES) / 2),
  };
  const RV = {
    readerNeedAlignment: clamp01(count(t, READER_NEED_PHRASES) / 2),
    contextualFit: clamp01(count(t, CONTEXTUAL_FIT_PHRASES) / 2),
    situationalRelevance: clamp01(count(t, SITUATIONAL_RELEVANCE_PHRASES) / 2),
    roleMatchedValuePresence: clamp01(count(t, ROLE_MATCHED_PHRASES) / 2),
  };
  const OV = {
    outcomeClarity: clamp01(count(t, OUTCOME_CLARITY_PHRASES) / 2),
    resolutionValue: clamp01(count(t, RESOLUTION_VALUE_PHRASES) / 2),
    progressionValue: clamp01(count(t, PROGRESSION_VALUE_PHRASES) / 2),
    actionBenefitPresence: clamp01(count(t, ACTION_BENEFIT_PHRASES) / 2),
  };
  const UV = {
    uncertaintyReduction: clamp01(count(t, UNCERTAINTY_REDUCTION_PHRASES) / 2),
    decisionConfidenceGain: clamp01(count(t, CONFIDENCE_GAIN_PHRASES) / 2),
    ambiguityRemoval: clamp01(count(t, AMBIGUITY_REMOVAL_PHRASES) / 2),
    nextStepPredictabilityGain: clamp01(count(t, PREDICTABILITY_PHRASES) / 2),
  };

  return {
    contract: { TF, CF, EF, RF, DF, IV, RV, OV, UV, purpose: inferPurpose(t), relationship: inferRelationship(t), edgeType: inferEdgeType(t) },
    trace: { normalization, subcomponents: { TF, CF, EF, RF, DF, IV, RV, OV, UV } as unknown as Record<string, Record<string, number>> },
  };
};
