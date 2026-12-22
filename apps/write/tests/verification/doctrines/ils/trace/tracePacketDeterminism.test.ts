import { runILSKernel } from '../../../../../src/verification/doctrines/ils/engine/runILSKernel';
import { sampleInput } from '../fixtures';
import type { ILSInputContract } from '../../../../../src/verification/doctrines/ils/contracts/inputs';

const minimalInput: ILSInputContract = {
  rg: { readerSpecificAnchorPresence: 0.9, situationalAnchorPresence: 0.9, priorContextCarryoverPresence: 0.9, openerRelevanceTimingScore: 0.9, genericOpenerPenalty: 0.1, roleOnlyTargetingPenalty: 0.1, categoryOnlyTargetingPenalty: 0.1, selfPositioningBeforeRelevancePenalty: 0.1, lateRelevancePenalty: 0.1 },
  co: { whyMessageExistsPresence: 0.9, situationalBridgePresence: 0.9, followUpCarryoverPresence: 0.9, compressedContextQuality: 0.9, contextDisplacementPenalty: 0.1, missingPriorEventLinkPenalty: 0.1 },
  aa: { explicitActionVerbPresence: 0.9, ctaSpecificity: 0.9, ctaUsability: 0.9, vagueAskPenalty: 0.1, multiAskPenalty: 0.1, conflictingAskPenalty: 0.1, latentAskPenalty: 0.1, optionalityTheaterPenalty: 0.1, orphanedAskPenalty: 0.1 },
  vtf: { featureToOutcomeTranslationPresence: 0.9, proofToReaderFitTranslationPresence: 0.9, outcomeVisibility: 0.9, sellerSideOnlyPenalty: 0.1, borrowedMetricPenalty: 0.1, valueShellPenalty: 0.1, structuralGhostPenalty: 0.1, whatItIsVsWhatItDoesImbalance: 0.1 },
  to: { timingMarkerPresence: 0.9, whyNowRationalePresence: 0.9, presentTenseRelevancePresence: 0.9, urgencyLegitimacy: 0.9, vagueUrgencyPenalty: 0.1, falseUrgencyPenalty: 0.1, temporalDisplacementPenalty: 0.1 },
  sd: { senderPronounWeight: 0.1, senderNounWeight: 0.1, earlyZoneSelfFocusWeight: 0.1, readerPronounOffset: 0.9, readerAnchorOffset: 0.9 },
  gc: { templatePhraseDensity: 0.1, reusableLanguageDensity: 0.1, roleAbstractionDensity: 0.1, stageAbstractionDensity: 0.1, industryAbstractionDensity: 0.1, genericOpenerPenalty: 0.1, genericClosePenalty: 0.1, bodyGenericityDilution: 0.1 },
  cr: { openerRestartSignal: 0.1, failureToContinueKnownContext: 0.1, genericReentryPattern: 0.1, restartBeforeCarryoverPenalty: 0.1 },
};

describe('tracePacket determinism', () => {
  it('identical high-burden inputs produce identical trace output', () => {
    const input = sampleInput();
    const r1 = runILSKernel(input);
    const r2 = runILSKernel(input);
    expect(JSON.stringify(r1.tracePacket)).toBe(JSON.stringify(r2.tracePacket));
  });

  it('identical minimal inputs produce identical trace output', () => {
    const r1 = runILSKernel(minimalInput);
    const r2 = runILSKernel(minimalInput);
    expect(JSON.stringify(r1.tracePacket)).toBe(JSON.stringify(r2.tracePacket));
  });
});
