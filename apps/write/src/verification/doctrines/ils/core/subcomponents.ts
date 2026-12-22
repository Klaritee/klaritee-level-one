export const ILS_SUBCOMPONENTS = {
  rg: ['readerSpecificAnchorPresence','situationalAnchorPresence','priorContextCarryoverPresence','openerRelevanceTimingScore','genericOpenerPenalty','roleOnlyTargetingPenalty','categoryOnlyTargetingPenalty','selfPositioningBeforeRelevancePenalty','lateRelevancePenalty'],
  co: ['whyMessageExistsPresence','situationalBridgePresence','followUpCarryoverPresence','compressedContextQuality','contextDisplacementPenalty','missingPriorEventLinkPenalty'],
  aa: ['explicitActionVerbPresence','ctaSpecificity','ctaUsability','vagueAskPenalty','multiAskPenalty','conflictingAskPenalty','latentAskPenalty','optionalityTheaterPenalty','orphanedAskPenalty'],
  vtf: ['featureToOutcomeTranslationPresence','proofToReaderFitTranslationPresence','outcomeVisibility','sellerSideOnlyPenalty','borrowedMetricPenalty','valueShellPenalty','structuralGhostPenalty','whatItIsVsWhatItDoesImbalance'],
  to: ['timingMarkerPresence','whyNowRationalePresence','presentTenseRelevancePresence','urgencyLegitimacy','vagueUrgencyPenalty','falseUrgencyPenalty','temporalDisplacementPenalty'],
  sd: ['senderPronounWeight','senderNounWeight','earlyZoneSelfFocusWeight','readerPronounOffset','readerAnchorOffset'],
  gc: ['templatePhraseDensity','reusableLanguageDensity','roleAbstractionDensity','stageAbstractionDensity','industryAbstractionDensity','genericOpenerPenalty','genericClosePenalty','bodyGenericityDilution'],
  cr: ['openerRestartSignal','failureToContinueKnownContext','genericReentryPattern','restartBeforeCarryoverPenalty'],
  ib: ['rgScore','coScore','aaScore','vtfScore','toScore','sdScore','gcScore','crScore','earlyZoneFailureConcentration','contradictionDensity','missingTranslationBurden','missingContextBurden','structuralGhostIntensity','categorySpecificityFraudIntensity','unresolvedActionBurden'],
} as const;
