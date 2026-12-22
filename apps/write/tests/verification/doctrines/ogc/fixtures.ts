import type { OgcAlgorithmInputs } from '../../../../src/verification/doctrines/ogc/contracts/inputs';

export const sampleHighGravity = (): OgcAlgorithmInputs => ({
  OV: { readerBenefitStatementPresence: 0.85, resolutionVisibilityPresence: 0.80, gainClarityPresence: 0.75, outcomeSpecificityPresence: 0.80, vagueOutcomePenalty: 0.05, detachedOutcomePenalty: 0.05 },
  TR: { temporalMarkerPresence: 0.80, impliedTimingRelevancePresence: 0.75, delayCostVisibility: 0.70, actionNowLegitimacy: 0.75, noTimingSignalPenalty: 0.05, artificialUrgencyPenalty: 0.05 },
  DE: { nextStepClarityPresence: 0.80, actionInstructionSpecificity: 0.75, executionUsability: 0.80, decisionCompressionPresence: 0.70, unclearActionPenalty: 0.05, cognitiveEffortPenalty: 0.05 },
  CF: { inactionCostPresence: 0.75, actionBenefitPresence: 0.80, consequenceSignalPresence: 0.70, subtlePressureLegitimacy: 0.65, noConsequencePenalty: 0.05, detachedConsequencePenalty: 0.05 },
  PS: { pathClarityPresence: 0.85, pathBrevityPresence: 0.75, lowStepCountPresence: 0.80, frictionlessTransitionPresence: 0.80, highEffortPenalty: 0.05, pathComplexityPenalty: 0.05 },
  AP: { askSizeToValueFit: 0.80, burdenMatchPresence: 0.75, proportionalityLegitimacy: 0.80, oversizedAskPenalty: 0.05 },
  AM: { motionCarryoverPresence: 0.80, contextLinkedMovementPresence: 0.75, activeMomentumPresence: 0.80, inertResetPenalty: 0.05 },
  OF: { outcomeToSituationFit: 0.80, readerNeedAlignment: 0.75, contextSpecificBenefitFit: 0.75, misfitPenalty: 0.05 },
  purpose: 'PROPOSAL', askBurden: 'MEDIUM',
});

export const sampleInert = (): OgcAlgorithmInputs => ({
  OV: { readerBenefitStatementPresence: 0.05, resolutionVisibilityPresence: 0.05, gainClarityPresence: 0.05, outcomeSpecificityPresence: 0.05, vagueOutcomePenalty: 0.80, detachedOutcomePenalty: 0.70 },
  TR: { temporalMarkerPresence: 0.05, impliedTimingRelevancePresence: 0.05, delayCostVisibility: 0.05, actionNowLegitimacy: 0.05, noTimingSignalPenalty: 0.80, artificialUrgencyPenalty: 0.10 },
  DE: { nextStepClarityPresence: 0.05, actionInstructionSpecificity: 0.05, executionUsability: 0.05, decisionCompressionPresence: 0.05, unclearActionPenalty: 0.80, cognitiveEffortPenalty: 0.70 },
  CF: { inactionCostPresence: 0.05, actionBenefitPresence: 0.05, consequenceSignalPresence: 0.05, subtlePressureLegitimacy: 0.05, noConsequencePenalty: 0.80, detachedConsequencePenalty: 0.70 },
  PS: { pathClarityPresence: 0.05, pathBrevityPresence: 0.05, lowStepCountPresence: 0.05, frictionlessTransitionPresence: 0.05, highEffortPenalty: 0.80, pathComplexityPenalty: 0.70 },
  AP: { askSizeToValueFit: 0.10, burdenMatchPresence: 0.10, proportionalityLegitimacy: 0.10, oversizedAskPenalty: 0.70 },
  AM: { motionCarryoverPresence: 0.05, contextLinkedMovementPresence: 0.05, activeMomentumPresence: 0.05, inertResetPenalty: 0.80 },
  OF: { outcomeToSituationFit: 0.10, readerNeedAlignment: 0.10, contextSpecificBenefitFit: 0.10, misfitPenalty: 0.70 },
  purpose: 'NUDGE', askBurden: 'LOW',
});
