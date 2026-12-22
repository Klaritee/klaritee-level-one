import type { NtiAlgorithmInputs } from '../../../../src/verification/doctrines/nti/contracts/inputs';

export const sampleHighTension = (): NtiAlgorithmInputs => ({
  TP: { transitionIndicatorPresence: 0.85, problemOpportunityFraming: 0.80, decisionPointPresence: 0.80, stakesIntroductionPresence: 0.75, noTensionPenalty: 0.05, inertOpeningPenalty: 0.05 },
  TR: { readerSituationAlignment: 0.80, contextMatchedTension: 0.75, relevantDecisionLinkage: 0.80, readerSpecificPressureAlignment: 0.75, irrelevantTensionPenalty: 0.05, genericPressurePenalty: 0.05 },
  TM: { sentenceToSentencePressureContinuity: 0.80, escalationConsistency: 0.75, forwardPressureSustainment: 0.80, transitionCarryoverPresence: 0.70, momentumDropPenalty: 0.05, staticMiddlePenalty: 0.05 },
  TD: { outcomeDirectionPresence: 0.80, nextStepVectorPresence: 0.75, destinationClarityPresence: 0.80, narrativeAimPresence: 0.75, weakDirectionPenalty: 0.05, circularityPenalty: 0.05 },
  RS: { clearResolutionPresence: 0.80, actionImplicationPresence: 0.75, closureToMotionPresence: 0.80, resolutionSpecificityPresence: 0.75, unresolvedTensionPenalty: 0.05, noResolutionPenalty: 0.05 },
  FT: { artificialUrgencyDensity: 0.05, manufacturedStakesDensity: 0.05, falseScarcityPenalty: 0.05, forcedPressurePenalty: 0.05 },
  TF: { introducedButDroppedTension: 0.05, scatteredPressureDensity: 0.05, brokenThreadPenalty: 0.05, unresolvedBranchPenalty: 0.05 },
  TS: { avoidedStakesDensity: 0.05, politenessNeutralizationDensity: 0.05, tensionDeflectionPenalty: 0.05, lowConsequenceSuppressionPenalty: 0.05 },
  purpose: 'PROPOSAL',
  relationship: 'ACTIVE',
});

export const sampleFlat = (): NtiAlgorithmInputs => ({
  TP: { transitionIndicatorPresence: 0.05, problemOpportunityFraming: 0.05, decisionPointPresence: 0.05, stakesIntroductionPresence: 0.05, noTensionPenalty: 0.80, inertOpeningPenalty: 0.70 },
  TR: { readerSituationAlignment: 0.05, contextMatchedTension: 0.05, relevantDecisionLinkage: 0.05, readerSpecificPressureAlignment: 0.05, irrelevantTensionPenalty: 0.80, genericPressurePenalty: 0.70 },
  TM: { sentenceToSentencePressureContinuity: 0.05, escalationConsistency: 0.05, forwardPressureSustainment: 0.05, transitionCarryoverPresence: 0.05, momentumDropPenalty: 0.80, staticMiddlePenalty: 0.70 },
  TD: { outcomeDirectionPresence: 0.05, nextStepVectorPresence: 0.05, destinationClarityPresence: 0.05, narrativeAimPresence: 0.05, weakDirectionPenalty: 0.80, circularityPenalty: 0.70 },
  RS: { clearResolutionPresence: 0.05, actionImplicationPresence: 0.05, closureToMotionPresence: 0.05, resolutionSpecificityPresence: 0.05, unresolvedTensionPenalty: 0.80, noResolutionPenalty: 0.70 },
  FT: { artificialUrgencyDensity: 0.80, manufacturedStakesDensity: 0.70, falseScarcityPenalty: 0.75, forcedPressurePenalty: 0.80 },
  TF: { introducedButDroppedTension: 0.80, scatteredPressureDensity: 0.70, brokenThreadPenalty: 0.75, unresolvedBranchPenalty: 0.80 },
  TS: { avoidedStakesDensity: 0.80, politenessNeutralizationDensity: 0.70, tensionDeflectionPenalty: 0.75, lowConsequenceSuppressionPenalty: 0.80 },
  purpose: 'NUDGE',
  relationship: 'COLD',
});
