/**
 * CTS Text-to-Signal Extraction
 * Detects continuity signals: context carryover, relational memory,
 * decision thread carryover, temporal continuity, context reset,
 * generic continuity language, and state progression.
 */
import type { CtsAlgorithmInputs } from '../../../verification/doctrines/cts/contracts/inputs';

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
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

export interface CTSExtractionTrace {
  normalization: TextNormalizationResult;
  subcomponents: Record<string, Record<string, number>>;
}

export const normalizeText = (input: string): TextNormalizationResult => {
  const canonicalInput = input.replace(/\r\n/g, '\n').trim();
  const normalizedInput = canonicalInput.toLowerCase().replace(/\s+/g, ' ').trim();
  return { rawInput: input, canonicalInput, normalizedInput, charCount: canonicalInput.length, wordCount: canonicalInput ? canonicalInput.split(/\s+/).length : 0 };
};

export const extractCTSInputFromText = (input: string): { contract: CtsAlgorithmInputs; trace: CTSExtractionTrace } => {
  const normalization = normalizeText(input);
  const t = normalization.normalizedInput;

  const priorEventHits = count(t, ['following up', 'as discussed', 'per our', 'from our', 'based on', 'regarding', 'after our', 'since our', 'in our last', 'you mentioned', 'you asked', 'you suggested', 'we discussed', 'we agreed', 'we decided']);
  const sharedStateHits = count(t, ['as you know', 'you are aware', 'the issue', 'the blocker', 'the project', 'the pipeline', 'the prototype', 'the report', 'the analysis', 'the plan', 'the data', 'the requirements']);
  const contextBridgeHits = count(t, ['building on', 'continuing from', 'picking up where', 'next step', 'moving forward', 'the next phase']);
  const contextSpecificityHits = count(t, ['last monday', 'last week', 'thursday', 'our call', 'our meeting', 'our sync', 'our session', 'the standup', 'sprint']);
  const resetHits = count(t, ['hope you are doing well', 'hope this finds you', 'wanted to reach out', 'wanted to introduce', 'my name is', 'i represent', 'just checking in', 'touching base']);
  const reintroductionHits = count(t, ['let me introduce', 'in case you do not know', 'for those who', 'i am reaching out for the first time']);
  const genericFollowUpHits = count(t, ['just following up', 'checking in', 'touching base', 'wanted to connect', 'circling back', 'looping back']);
  const templatePhraseHits = count(t, ['hope all is well', 'hope you are well', 'hope this message', 'i hope you', 'trust you are']);
  const decisionRefHits = count(t, ['the decision', 'we decided', 'you approved', 'the agreement', 'the proposal', 'the contract', 'the terms', 'the plan we', 'the approach']);
  const threadProgressionHits = count(t, ['next step', 'moving forward', 'the next thing', 'now that', 'since then', 'after that', 'following that']);
  const nextStepHits = count(t, ['next step', 'action item', 'the plan is', 'we will', 'i will', 'please proceed', 'go ahead']);
  const temporalMarkerHits = count(t, ['last week', 'yesterday', 'this morning', 'last month', 'since monday', 'on thursday', 'after our', 'before the', 'last sprint', 'this quarter']);
  const sequenceHits = count(t, ['since then', 'after that', 'now that', 'following', 'subsequently', 'as a result', 'based on that']);
  const timeProgressionHits = count(t, ['has changed', 'has improved', 'has progressed', 'is now', 'updated', 'new data', 'latest']);
  const forwardMotionHits = count(t, ['progress', 'advance', 'move forward', 'next phase', 'ready to', 'prepared', 'completed', 'finished', 'done with']);
  const advancementHits = count(t, ['here is the', 'attached', 'ready for', 'the updated', 'the revised', 'the new', 'i have completed', 'i built', 'i prepared']);
  const selfHits = count(t, ['i', 'my', 'me', 'we', 'our']);
  const readerHits = count(t, ['you', 'your']);

  const CC = {
    priorEventCarryoverPresence: clamp01(priorEventHits / 2),
    contextualBridgePresence: clamp01(contextBridgeHits / 2),
    knownStateReferencePresence: clamp01(sharedStateHits / 3),
    continuityCompressionQuality: clamp01(contextSpecificityHits / 2),
    stateDropPenalty: clamp01(resetHits / 2),
    contextGapPenalty: clamp01(priorEventHits === 0 && sharedStateHits > 0 ? 0.4 : 0.05),
  };

  const RM = {
    readerHistoryReferencePresence: clamp01(readerHits > 0 && priorEventHits > 0 ? 0.7 : (readerHits > 0 ? 0.2 : 0.05)),
    sharedContextRecognitionPresence: clamp01(priorEventHits / 2),
    priorInteractionMemoryPresence: clamp01(presence(t, ['your team', 'your work', 'your feedback', 'your input', 'you mentioned', 'you asked', 'you suggested'])),
    relationshipSpecificAnchorPresence: clamp01(readerHits > 0 && priorEventHits > 0 ? 0.6 : 0.1),
    relationalAmnesiaPenalty: clamp01(genericFollowUpHits / 2),
    flatteningPenalty: clamp01(templatePhraseHits > 0 && priorEventHits === 0 ? 0.6 : 0.05),
  };

  const DTC = {
    priorDecisionReferencePresence: clamp01(decisionRefHits / 2),
    unresolvedDecisionCarryoverPresence: clamp01(threadProgressionHits / 2),
    actionStateContinuityPresence: clamp01(forwardMotionHits / 2),
    nextStepContinuationPresence: clamp01(nextStepHits / 2),
    decisionDropPenalty: clamp01(resetHits > 0 && decisionRefHits === 0 ? 0.6 : 0.1),
    threadRestartPenalty: clamp01(reintroductionHits > 0 ? 0.7 : (resetHits > 0 && priorEventHits === 0 ? 0.5 : 0.05)),
  };

  const TC = {
    temporalMarkerPresence: clamp01(temporalMarkerHits / 2),
    sequencePlacementPresence: clamp01(sequenceHits / 2),
    whyNowContinuityPresence: clamp01(timeProgressionHits / 2),
    intervalCoherencePresence: clamp01(contextSpecificityHits > 0 ? 0.6 : 0.1),
    temporalGapPenalty: clamp01(temporalMarkerHits === 0 && priorEventHits === 0 ? 0.6 : 0.1),
    displacedTimingPenalty: clamp01(presence(t, ['sometime', 'at some point', 'when you get a chance', 'eventually']) * 0.5),
  };

  const CR = {
    openerResetSignal: clamp01(presence(t.split(/[.!?]/)[0] ?? '', ['hope', 'just wanted', 'checking in', 'touching base']) * 0.7),
    restartWithoutCarryoverSignal: clamp01(resetHits / 2),
    genericReentryPattern: clamp01(genericFollowUpHits / 2),
    ignoredKnownStatePenalty: clamp01(priorEventHits === 0 && selfHits > 3 ? 0.6 : 0.1),
  };

  const GC = {
    genericFollowupPhraseDensity: clamp01(genericFollowUpHits / 2),
    reusableContinuityLanguageDensity: clamp01(templatePhraseHits / 2),
    roleBandContinuityDensity: clamp01(presence(t, ['in your role', 'leaders like you']) * 0.5),
    contextlessReentryPenalty: clamp01(genericFollowUpHits > 0 && priorEventHits === 0 && contextSpecificityHits === 0 ? 0.7 : 0.05),
    placeholderContinuityPenalty: clamp01(genericFollowUpHits > 0 && sharedStateHits === 0 && decisionRefHits === 0 ? 0.6 : 0.05),
  };

  const SP = {
    stateAdvancePresence: clamp01(forwardMotionHits / 2),
    progressionMarkerPresence: clamp01(advancementHits / 2),
    decisionMovementPresence: clamp01(nextStepHits / 2),
    momentumContinuationPresence: clamp01(contextBridgeHits > 0 || threadProgressionHits > 0 ? 0.7 : 0.1),
    progressionStallPenalty: clamp01(forwardMotionHits === 0 && advancementHits === 0 ? 0.5 : 0.1),
    circularRestatementPenalty: clamp01(genericFollowUpHits > 0 && forwardMotionHits === 0 ? 0.5 : 0.05),
  };

  // SSA: Detect temporal markers without real progression
  const ssaSentences = t.split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(s => s.length > 0);
  if (ssaSentences.length >= 2) {
    const hasTemporalMarker = temporalMarkerHits > 0;
    const hasProgression = forwardMotionHits > 0 || advancementHits > 0;
    // Temporal specificity without content progression
    if (hasTemporalMarker && !hasProgression) {
      SP.stateAdvancePresence = clamp01(SP.stateAdvancePresence * 0.60);
      CR.genericReentryPattern = clamp01(Math.max(CR.genericReentryPattern, 0.45));
    }
  }

  return {
    contract: { CC, RM, DTC, TC, CR, GC, SP },
    trace: {
      normalization,
      subcomponents: { CC, RM, DTC, TC, CR, GC, SP } as unknown as Record<string, Record<string, number>>,
    },
  };
};
