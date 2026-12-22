/**
 * IGI FULL VERIFICATION SYSTEM
 *
 * This test was previously blocked pending real witness-producing engine adapters.
 * Now unblocked: exercises all 5 doctrine kernels (ILS, RTI, CTS, ESG, OGC) with
 * real inputs and verifies the full chain:
 *   doctrine -> variable -> evidenceState -> truthState -> resolution
 *
 * This test does NOT fabricate outputs or use mocks.
 * It calls the real kernel functions with real structured inputs.
 */

import { runILSKernel } from '../../src/verification/doctrines/ils/engine/runILSKernel';
import { runRTIKernel } from '../../src/verification/doctrines/rti/engine/runRTIKernel';
import { runCTSKernel } from '../../src/verification/doctrines/cts/engine/runCTSKernel';
import { runESGKernel } from '../../src/verification/doctrines/esg/engine/runESGKernel';
import { runOGCKernel } from '../../src/verification/doctrines/ogc/engine/runOGCKernel';
import type { ILSInputContract } from '../../src/verification/doctrines/ils/contracts/inputs';
import type { CtsAlgorithmInputs } from '../../src/verification/doctrines/cts/contracts/inputs';
import type { EsgAlgorithmInputs } from '../../src/verification/doctrines/esg/contracts/inputs';
import type { OgcAlgorithmInputs } from '../../src/verification/doctrines/ogc/contracts/inputs';

// --- Minimal real inputs for each doctrine ---

const ilsInput: ILSInputContract = {
  rg: { readerSpecificAnchorPresence: 0.5, situationalAnchorPresence: 0.5, priorContextCarryoverPresence: 0.5, openerRelevanceTimingScore: 0.5, genericOpenerPenalty: 0.3, roleOnlyTargetingPenalty: 0.2, categoryOnlyTargetingPenalty: 0.2, selfPositioningBeforeRelevancePenalty: 0.2, lateRelevancePenalty: 0.2 },
  co: { whyMessageExistsPresence: 0.6, situationalBridgePresence: 0.5, followUpCarryoverPresence: 0.4, compressedContextQuality: 0.5, contextDisplacementPenalty: 0.3, missingPriorEventLinkPenalty: 0.3 },
  aa: { explicitActionVerbPresence: 0.6, ctaSpecificity: 0.5, ctaUsability: 0.5, vagueAskPenalty: 0.3, multiAskPenalty: 0.2, conflictingAskPenalty: 0.1, latentAskPenalty: 0.2, optionalityTheaterPenalty: 0.2, orphanedAskPenalty: 0.2 },
  vtf: { featureToOutcomeTranslationPresence: 0.5, proofToReaderFitTranslationPresence: 0.4, outcomeVisibility: 0.5, sellerSideOnlyPenalty: 0.3, borrowedMetricPenalty: 0.2, valueShellPenalty: 0.2, structuralGhostPenalty: 0.1, whatItIsVsWhatItDoesImbalance: 0.3 },
  to: { timingMarkerPresence: 0.5, whyNowRationalePresence: 0.4, presentTenseRelevancePresence: 0.5, urgencyLegitimacy: 0.4, vagueUrgencyPenalty: 0.3, falseUrgencyPenalty: 0.2, temporalDisplacementPenalty: 0.3 },
  sd: { senderPronounWeight: 0.4, senderNounWeight: 0.3, earlyZoneSelfFocusWeight: 0.3, readerPronounOffset: 0.5, readerAnchorOffset: 0.4 },
  gc: { templatePhraseDensity: 0.3, reusableLanguageDensity: 0.3, roleAbstractionDensity: 0.2, stageAbstractionDensity: 0.2, industryAbstractionDensity: 0.2, genericOpenerPenalty: 0.3, genericClosePenalty: 0.2, bodyGenericityDilution: 0.3 },
  cr: { openerRestartSignal: 0.2, failureToContinueKnownContext: 0.3, genericReentryPattern: 0.2, restartBeforeCarryoverPenalty: 0.2 },
};

const rtiInput = {
  vba: { valueBeforeAskCoverage: 0.6, valueReaderFit: 0.5, valueOutcomeLinkage: 0.5, valueAdjacencyToAskSupport: 0.5, genericValuePenalty: 0.2, borrowedValuePenalty: 0.1, lateValuePenalty: 0.2, promotionalValuePenalty: 0.1 },
  rr: { readerSpecificRecognition: 0.5, roleAccuracy: 0.4, situationalRecognition: 0.5, continuitySupportedRecognition: 0.4, categoryRecognitionPenalty: 0.2, flatteningPenalty: 0.2, performedPersonalizationPenalty: 0.1 },
  ap: { realOptionality: 0.5, softDirection: 0.5, readerControlPreserved: 0.6, falseOptionalityPenalty: 0.1, coercionPenalty: 0.1, assumedClosePenalty: 0.1, relationalPressurePenalty: 0.1 },
  lfm: { lowFrictionPath: 0.6, boundedCommitment: 0.5, responseSimplicity: 0.6, highEffortPenalty: 0.2, branchingPenalty: 0.1, reviewBurdenPenalty: 0.2, orphanedAskPenalty: 0.2 },
  ar: { askJustificationSupport: 0.5, proportionalitySupport: 0.5, sequenceSupport: 0.4, continuitySupport: 0.4, unsupportedAskPenalty: 0.2, supportMisfitPenalty: 0.2, sequenceInvalidationPenalty: 0.1 },
  ad: { requestCount: 1, valueBearingSentenceCount: 3, totalSentenceCount: 5, requestConcentration: 0.2 },
  ep: { askBurdenScore: 0.3, timeDemand: 0.2, attentionDemand: 0.2, commitmentDemand: 0.2, valueSupportScore: 0.5, pressureSignals: 0.1, urgencyPressure: 0.1, relationalPressure: 0.1 },
  of: { readerUsefulFraming: 0.5, senderPromotionalPenalty: 0.1, mixedOfferPenalty: 0.1 },
  pv: { usefulValueVisibility: 0.5, readerFit: 0.5, immediateUsability: 0.4, borrowedValuePenalty: 0.1, genericValuePenalty: 0.2, pressureSuppressionPenalty: 0.1 },
};

const ctsInput: CtsAlgorithmInputs = {
  CC: { priorEventCarryoverPresence: 0.6, contextualBridgePresence: 0.5, knownStateReferencePresence: 0.5, continuityCompressionQuality: 0.5, stateDropPenalty: 0.2, contextGapPenalty: 0.2 },
  RM: { readerHistoryReferencePresence: 0.5, sharedContextRecognitionPresence: 0.5, priorInteractionMemoryPresence: 0.4, relationshipSpecificAnchorPresence: 0.4, relationalAmnesiaPenalty: 0.2, flatteningPenalty: 0.2 },
  DTC: { priorDecisionReferencePresence: 0.5, unresolvedDecisionCarryoverPresence: 0.4, actionStateContinuityPresence: 0.4, nextStepContinuationPresence: 0.5, decisionDropPenalty: 0.2, threadRestartPenalty: 0.2 },
  TC: { temporalMarkerPresence: 0.5, sequencePlacementPresence: 0.4, whyNowContinuityPresence: 0.4, intervalCoherencePresence: 0.4, temporalGapPenalty: 0.2, displacedTimingPenalty: 0.2 },
  CR: { openerResetSignal: 0.2, restartWithoutCarryoverSignal: 0.2, genericReentryPattern: 0.2, ignoredKnownStatePenalty: 0.2 },
  GC: { genericFollowupPhraseDensity: 0.2, reusableContinuityLanguageDensity: 0.2, roleBandContinuityDensity: 0.1, contextlessReentryPenalty: 0.2, placeholderContinuityPenalty: 0.2 },
  SP: { forwardMotionSignal: 0.5, nextStepPresence: 0.5, progressionFromPriorState: 0.5, advancementClarity: 0.4, progressionStallPenalty: 0.2, circularRestatementPenalty: 0.1 },
};

const esgInput: EsgAlgorithmInputs = {
  EP: { situationLinkedEmotionPresence: 0.5, stateSpecificNounPresence: 0.4, nonAbstractEmotionPresence: 0.5, contextualEmbeddingPresence: 0.5, vagueEmotionPenalty: 0.2, abstractPositivityPenalty: 0.2 },
  SF: { toneToMessageTypeAlignment: 0.5, stakesAlignment: 0.5, timingAlignment: 0.4, emotionalAppropriateness: 0.5, excitementInNegativeContextPenalty: 0.1, neutralityInHighStakesPenalty: 0.2 },
  RMA: { readerConcernReflectionPresence: 0.5, likelyStateMirroringPresence: 0.4, pressureRecognitionPresence: 0.4, internalConditionRecognitionPresence: 0.3, readerMissPenalty: 0.2, wrongStateProjectionPenalty: 0.1 },
  NST: { uniquenessOfAffectLanguage: 0.5, phraseOriginality: 0.5, nonTemplatedExpressionPresence: 0.5, groundedTonePresence: 0.5, templatedPhrasePenalty: 0.2, syntheticWarmthPenalty: 0.2 },
  GE: { genericPhraseDensity: 0.2, reusableAffectDensity: 0.2, broadPositivityDensity: 0.2, contextFreeAppreciationDensity: 0.2 },
  EM: { toneContextMismatch: 0.1, stakesMismatch: 0.1, emotionalTemperatureMismatch: 0.1, affectiveDisplacementPenalty: 0.1 },
  EI: { overEnthusiasmDensity: 0.1, exaggeratedSignificanceDensity: 0.1, inflatedUrgencyAffect: 0.1, overstatementPenalty: 0.1 },
  purpose: 'FOLLOW_UP', relationship: 'ACTIVE', temperature: 'WARM',
};

const ogcInput: OgcAlgorithmInputs = {
  OV: { readerBenefitStatementPresence: 0.6, resolutionVisibilityPresence: 0.5, gainClarityPresence: 0.5, outcomeSpecificityPresence: 0.5, vagueOutcomePenalty: 0.2, detachedOutcomePenalty: 0.1 },
  TR: { temporalMarkerPresence: 0.5, impliedTimingRelevancePresence: 0.4, delayCostVisibility: 0.4, actionNowLegitimacy: 0.5, noTimingSignalPenalty: 0.2, artificialUrgencyPenalty: 0.1 },
  DE: { nextStepClarityPresence: 0.6, actionInstructionSpecificity: 0.5, executionUsability: 0.5, decisionCompressionPresence: 0.4, unclearActionPenalty: 0.2, cognitiveEffortPenalty: 0.2 },
  CF: { inactionCostPresence: 0.4, actionBenefitPresence: 0.5, consequenceSignalPresence: 0.4, subtlePressureLegitimacy: 0.4, noConsequencePenalty: 0.2, detachedConsequencePenalty: 0.1 },
  PS: { pathClarityPresence: 0.6, pathBrevityPresence: 0.5, lowStepCountPresence: 0.6, frictionlessTransitionPresence: 0.5, highEffortPenalty: 0.2, pathComplexityPenalty: 0.1 },
  AP: { askSizeToValueFit: 0.5, burdenMatchPresence: 0.5, proportionalityLegitimacy: 0.5, oversizedAskPenalty: 0.2 },
  AM: { motionCarryoverPresence: 0.5, contextLinkedMovementPresence: 0.4, activeMomentumPresence: 0.5, inertResetPenalty: 0.2 },
  OF: { outcomeToSituationFit: 0.5, readerNeedAlignment: 0.5, contextSpecificBenefitFit: 0.4, misfitPenalty: 0.2 },
  purpose: 'FOLLOW_UP', askBurden: 'LOW',
};

const LEGAL_EVIDENCE_STATES = ['PRESENT', 'ABSENT_EXPECTED', 'ABSENT_ACCEPTABLE', 'MISALIGNED', 'SUPPRESSED', 'FRAGMENTED', 'CONFLICTING', 'INSUFFICIENT_SCOPE'];
const LEGAL_TRUTH_STATES = ['TRUE', 'FALSE', 'BLOCKED'];

describe('IGI FULL VERIFICATION SYSTEM', () => {

  // --- ILS ---
  describe('ILS doctrine chain', () => {
    const result = runILSKernel(ilsInput);

    it('produces doctrine packet with doctrineId ILS', () => {
      expect(result.doctrinePacket.doctrineId).toBe('ILS');
    });

    it('all variables have legal evidence states', () => {
      for (const v of Object.values(result.variables)) {
        expect(LEGAL_EVIDENCE_STATES).toContain(v.evidenceState);
      }
    });

    it('all variables have legal truth states', () => {
      for (const v of Object.values(result.variables)) {
        expect(LEGAL_TRUTH_STATES).toContain(v.truthState);
      }
    });

    it('doctrine truth state is legal', () => {
      expect(LEGAL_TRUTH_STATES).toContain(result.doctrinePacket.doctrineTruthState);
    });

    it('resolution class is legal', () => {
      expect(['GREEN', 'AMBER', 'RED']).toContain(result.doctrinePacket.resolutionClass);
    });

    it('baton is present', () => {
      expect(result.doctrinePacket.baton.doctrineId).toBe('ILS');
    });

    it('trace packet is present', () => {
      expect(result.tracePacket).toBeDefined();
      expect(result.tracePacket.doctrineTrace).toBeDefined();
    });

    it('is deterministic', () => {
      const r2 = runILSKernel(ilsInput);
      expect(JSON.stringify(result)).toBe(JSON.stringify(r2));
    });
  });

  // --- RTI ---
  describe('RTI doctrine chain', () => {
    const result = runRTIKernel(rtiInput);

    it('produces doctrine packet with doctrineId RTI', () => {
      expect(result.doctrinePacket.doctrineId).toBe('RTI');
    });

    it('all variables have legal evidence and truth states', () => {
      for (const v of Object.values(result.variables)) {
        expect(LEGAL_EVIDENCE_STATES).toContain(v.evidenceState);
        expect(LEGAL_TRUTH_STATES).toContain(v.truthState);
      }
    });

    it('baton is present with doctrine-specific fields', () => {
      expect(result.doctrinePacket.baton.doctrineId).toBe('RTI');
    });

    it('is deterministic', () => {
      expect(JSON.stringify(result)).toBe(JSON.stringify(runRTIKernel(rtiInput)));
    });
  });

  // --- CTS ---
  describe('CTS doctrine chain', () => {
    const result = runCTSKernel(ctsInput);

    it('produces doctrine packet with doctrineId CTS', () => {
      expect(result.doctrineId).toBe('CTS');
    });

    it('all core variables have legal evidence and truth states', () => {
      for (const key of ['CC', 'RM', 'DTC', 'TC', 'CR', 'GC', 'SP']) {
        expect(LEGAL_EVIDENCE_STATES).toContain(result.variables[key].evidenceState);
        expect(LEGAL_TRUTH_STATES).toContain(result.variables[key].truthState);
      }
    });

    it('baton is present', () => {
      expect((result.baton as Record<string, unknown>).doctrineId).toBe('CTS');
    });

    it('is deterministic', () => {
      expect(JSON.stringify(result)).toBe(JSON.stringify(runCTSKernel(ctsInput)));
    });
  });

  // --- ESG ---
  describe('ESG doctrine chain', () => {
    const result = runESGKernel(esgInput);

    it('produces doctrine packet with doctrineId ESG', () => {
      expect(result.doctrineId).toBe('ESG');
    });

    it('all core variables have legal evidence and truth states', () => {
      for (const key of ['EP', 'SF', 'RMA', 'NST', 'GE', 'EM', 'EI']) {
        expect(LEGAL_EVIDENCE_STATES).toContain(result.variables[key].evidenceState);
        expect(LEGAL_TRUTH_STATES).toContain(result.variables[key].truthState);
      }
    });

    it('baton is present', () => {
      expect((result.baton as Record<string, unknown>).doctrineId).toBe('ESG');
    });

    it('audit packet is present', () => {
      expect((result.audit as Record<string, unknown>).tensor).toBeDefined();
    });

    it('is deterministic', () => {
      expect(JSON.stringify(result)).toBe(JSON.stringify(runESGKernel(esgInput)));
    });
  });

  // --- OGC ---
  describe('OGC doctrine chain', () => {
    const result = runOGCKernel(ogcInput);

    it('produces doctrine packet with doctrineId OGC', () => {
      expect(result.doctrineId).toBe('OGC');
    });

    it('all core variables have legal evidence and truth states', () => {
      for (const key of ['OV', 'TR', 'DE', 'CF', 'PS', 'AP', 'AM', 'OF']) {
        expect(LEGAL_EVIDENCE_STATES).toContain(result.variables[key].evidenceState);
        expect(LEGAL_TRUTH_STATES).toContain(result.variables[key].truthState);
      }
    });

    it('baton is present', () => {
      expect((result.baton as Record<string, unknown>).doctrineId).toBe('OGC');
    });

    it('audit packet is present', () => {
      expect((result.audit as Record<string, unknown>).tensor).toBeDefined();
    });

    it('is deterministic', () => {
      expect(JSON.stringify(result)).toBe(JSON.stringify(runOGCKernel(ogcInput)));
    });
  });
});
