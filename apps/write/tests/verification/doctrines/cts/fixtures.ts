import type { CtsAlgorithmInputs } from '../../../../src/verification/doctrines/cts/contracts/inputs';

/** Strong continuity — all signals present, no reset */
export const sampleStrongContinuity = (): CtsAlgorithmInputs => ({
  CC: { priorEventCarryoverPresence: 0.9, contextualBridgePresence: 0.8, knownStateReferencePresence: 0.8, continuityCompressionQuality: 0.7, stateDropPenalty: 0.05, contextGapPenalty: 0.05 },
  RM: { readerHistoryReferencePresence: 0.9, sharedContextRecognitionPresence: 0.8, priorInteractionMemoryPresence: 0.8, relationshipSpecificAnchorPresence: 0.7, relationalAmnesiaPenalty: 0.05, flatteningPenalty: 0.05 },
  DTC: { priorDecisionReferencePresence: 0.8, unresolvedDecisionCarryoverPresence: 0.7, actionStateContinuityPresence: 0.8, nextStepContinuationPresence: 0.8, decisionDropPenalty: 0.05, threadRestartPenalty: 0.05 },
  TC: { temporalMarkerPresence: 0.8, sequencePlacementPresence: 0.7, whyNowContinuityPresence: 0.6, intervalCoherencePresence: 0.7, temporalGapPenalty: 0.05, displacedTimingPenalty: 0.05 },
  CR: { openerResetSignal: 0.05, restartWithoutCarryoverSignal: 0.05, genericReentryPattern: 0.05, ignoredKnownStatePenalty: 0.05 },
  GC: { genericFollowupPhraseDensity: 0.05, reusableContinuityLanguageDensity: 0.05, roleBandContinuityDensity: 0.05, contextlessReentryPenalty: 0.05, placeholderContinuityPenalty: 0.05 },
  SP: { stateAdvancePresence: 0.8, progressionMarkerPresence: 0.7, decisionMovementPresence: 0.7, momentumContinuationPresence: 0.8, progressionStallPenalty: 0.05, circularRestatementPenalty: 0.05 },
});

/** Broken continuity — generic reset, no context */
export const sampleBrokenContinuity = (): CtsAlgorithmInputs => ({
  CC: { priorEventCarryoverPresence: 0.05, contextualBridgePresence: 0.05, knownStateReferencePresence: 0.05, continuityCompressionQuality: 0.05, stateDropPenalty: 0.8, contextGapPenalty: 0.8 },
  RM: { readerHistoryReferencePresence: 0.05, sharedContextRecognitionPresence: 0.05, priorInteractionMemoryPresence: 0.05, relationshipSpecificAnchorPresence: 0.05, relationalAmnesiaPenalty: 0.8, flatteningPenalty: 0.7 },
  DTC: { priorDecisionReferencePresence: 0.05, unresolvedDecisionCarryoverPresence: 0.05, actionStateContinuityPresence: 0.05, nextStepContinuationPresence: 0.05, decisionDropPenalty: 0.8, threadRestartPenalty: 0.8 },
  TC: { temporalMarkerPresence: 0.05, sequencePlacementPresence: 0.05, whyNowContinuityPresence: 0.05, intervalCoherencePresence: 0.05, temporalGapPenalty: 0.8, displacedTimingPenalty: 0.7 },
  CR: { openerResetSignal: 0.9, restartWithoutCarryoverSignal: 0.8, genericReentryPattern: 0.7, ignoredKnownStatePenalty: 0.8 },
  GC: { genericFollowupPhraseDensity: 0.8, reusableContinuityLanguageDensity: 0.7, roleBandContinuityDensity: 0.5, contextlessReentryPenalty: 0.8, placeholderContinuityPenalty: 0.7 },
  SP: { stateAdvancePresence: 0.05, progressionMarkerPresence: 0.05, decisionMovementPresence: 0.05, momentumContinuationPresence: 0.05, progressionStallPenalty: 0.8, circularRestatementPenalty: 0.7 },
});
