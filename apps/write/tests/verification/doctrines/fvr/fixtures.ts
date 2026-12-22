import type { FvrAlgorithmInputs } from '../../../../src/verification/doctrines/fvr/contracts/inputs';

export const sampleHighEfficiency = (): FvrAlgorithmInputs => ({
  TF: { readingTimeDemand: 0.10, schedulingDemand: 0.05, turnaroundDemand: 0.10, pacingBurden: 0.05 },
  CF: { conceptualDensity: 0.10, ambiguityLoad: 0.05, interpretationBurden: 0.10, multiConceptCompressionBurden: 0.05 },
  EF: { stepsRequired: 0.10, operationalCoordinationBurden: 0.05, setupBurden: 0.05, followThroughBurden: 0.10 },
  RF: { socialExposureRisk: 0.05, reputationalRisk: 0.05, relationalOverreachRisk: 0.05, awkwardnessPenalty: 0.05 },
  DF: { decisionScopeBurden: 0.10, choiceComplexity: 0.05, unclearDecisionFrame: 0.05, commitmentAmbiguityPenalty: 0.05 },
  IV: { newInformationPresence: 0.80, clarityGainPresence: 0.75, usefulSpecificityPresence: 0.80, signalDensityPresence: 0.70 },
  RV: { readerNeedAlignment: 0.80, contextualFit: 0.75, situationalRelevance: 0.80, roleMatchedValuePresence: 0.75 },
  OV: { outcomeClarity: 0.80, resolutionValue: 0.75, progressionValue: 0.75, actionBenefitPresence: 0.70 },
  UV: { uncertaintyReduction: 0.80, decisionConfidenceGain: 0.75, ambiguityRemoval: 0.75, nextStepPredictabilityGain: 0.70 },
  purpose: 'PROPOSAL', relationship: 'ACTIVE',
});

export const sampleRejectionLikely = (): FvrAlgorithmInputs => ({
  TF: { readingTimeDemand: 0.80, schedulingDemand: 0.70, turnaroundDemand: 0.75, pacingBurden: 0.80 },
  CF: { conceptualDensity: 0.80, ambiguityLoad: 0.75, interpretationBurden: 0.80, multiConceptCompressionBurden: 0.70 },
  EF: { stepsRequired: 0.80, operationalCoordinationBurden: 0.75, setupBurden: 0.70, followThroughBurden: 0.80 },
  RF: { socialExposureRisk: 0.70, reputationalRisk: 0.65, relationalOverreachRisk: 0.70, awkwardnessPenalty: 0.65 },
  DF: { decisionScopeBurden: 0.75, choiceComplexity: 0.70, unclearDecisionFrame: 0.70, commitmentAmbiguityPenalty: 0.65 },
  IV: { newInformationPresence: 0.05, clarityGainPresence: 0.05, usefulSpecificityPresence: 0.05, signalDensityPresence: 0.05 },
  RV: { readerNeedAlignment: 0.05, contextualFit: 0.05, situationalRelevance: 0.05, roleMatchedValuePresence: 0.05 },
  OV: { outcomeClarity: 0.05, resolutionValue: 0.05, progressionValue: 0.05, actionBenefitPresence: 0.05 },
  UV: { uncertaintyReduction: 0.05, decisionConfidenceGain: 0.05, ambiguityRemoval: 0.05, nextStepPredictabilityGain: 0.05 },
  purpose: 'NUDGE', relationship: 'COLD',
});
