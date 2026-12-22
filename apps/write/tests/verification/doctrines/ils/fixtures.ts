import { ILSInputContract } from '../../../../src/verification/doctrines/ils/contracts/inputs';

export const sampleInput = (): ILSInputContract => ({
  rg: { readerSpecificAnchorPresence: 0.3, situationalAnchorPresence: 0.2, priorContextCarryoverPresence: 0.3, openerRelevanceTimingScore: 0.2, genericOpenerPenalty: 0.8, roleOnlyTargetingPenalty: 0.7, categoryOnlyTargetingPenalty: 0.6, selfPositioningBeforeRelevancePenalty: 0.8, lateRelevancePenalty: 0.7 },
  co: { whyMessageExistsPresence: 0.3, situationalBridgePresence: 0.2, followUpCarryoverPresence: 0.2, compressedContextQuality: 0.2, contextDisplacementPenalty: 0.8, missingPriorEventLinkPenalty: 0.7 },
  aa: { explicitActionVerbPresence: 0.2, ctaSpecificity: 0.2, ctaUsability: 0.3, vagueAskPenalty: 0.8, multiAskPenalty: 0.7, conflictingAskPenalty: 0.6, latentAskPenalty: 0.8, optionalityTheaterPenalty: 0.7, orphanedAskPenalty: 0.8 },
  vtf: { featureToOutcomeTranslationPresence: 0.2, proofToReaderFitTranslationPresence: 0.2, outcomeVisibility: 0.3, sellerSideOnlyPenalty: 0.8, borrowedMetricPenalty: 0.8, valueShellPenalty: 0.8, structuralGhostPenalty: 0.8, whatItIsVsWhatItDoesImbalance: 0.8 },
  to: { timingMarkerPresence: 0.2, whyNowRationalePresence: 0.3, presentTenseRelevancePresence: 0.2, urgencyLegitimacy: 0.2, vagueUrgencyPenalty: 0.8, falseUrgencyPenalty: 0.8, temporalDisplacementPenalty: 0.8 },
  sd: { senderPronounWeight: 0.9, senderNounWeight: 0.8, earlyZoneSelfFocusWeight: 0.9, readerPronounOffset: 0.2, readerAnchorOffset: 0.2 },
  gc: { templatePhraseDensity: 0.8, reusableLanguageDensity: 0.8, roleAbstractionDensity: 0.9, stageAbstractionDensity: 0.8, industryAbstractionDensity: 0.9, genericOpenerPenalty: 0.8, genericClosePenalty: 0.8, bodyGenericityDilution: 0.8 },
  cr: { openerRestartSignal: 0.8, failureToContinueKnownContext: 0.8, genericReentryPattern: 0.8, restartBeforeCarryoverPenalty: 0.8 },
});
