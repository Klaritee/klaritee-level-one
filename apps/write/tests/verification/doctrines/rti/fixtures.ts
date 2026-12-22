import { RTIInputContract } from '../../../../src/verification/doctrines/rti/contracts/inputs';

/** High-burden extractive input — most variables signal poor reciprocity */
export const sampleExtractiveInput = (): RTIInputContract => ({
  vba: { valueBeforeAskCoverage: 0.1, valueReaderFit: 0.1, valueOutcomeLinkage: 0.1, valueAdjacencyToAskSupport: 0.1, genericValuePenalty: 0.8, borrowedValuePenalty: 0.8, lateValuePenalty: 0.8, promotionalValuePenalty: 0.8 },
  rr: { readerSpecificRecognition: 0.1, roleAccuracy: 0.1, situationalRecognition: 0.1, continuitySupportedRecognition: 0.1, categoryRecognitionPenalty: 0.8, flatteningPenalty: 0.8, performedPersonalizationPenalty: 0.8 },
  ap: { realOptionality: 0.1, softDirection: 0.1, readerControlPreserved: 0.1, falseOptionalityPenalty: 0.8, coercionPenalty: 0.8, assumedClosePenalty: 0.8, relationalPressurePenalty: 0.8 },
  lfm: { lowFrictionPath: 0.1, boundedCommitment: 0.1, responseSimplicity: 0.1, highEffortPenalty: 0.8, branchingPenalty: 0.8, reviewBurdenPenalty: 0.8, orphanedAskPenalty: 0.8 },
  ar: { askJustificationSupport: 0.1, proportionalitySupport: 0.1, sequenceSupport: 0.1, continuitySupport: 0.1, unsupportedAskPenalty: 0.8, supportMisfitPenalty: 0.8, sequenceInvalidationPenalty: 0.8 },
  ad: { requestCount: 5, valueBearingSentenceCount: 2, totalSentenceCount: 8, requestConcentration: 0.8 },
  ep: { askBurdenScore: 0.9, timeDemand: 0.8, attentionDemand: 0.7, commitmentDemand: 0.8, valueSupportScore: 0.1, pressureSignals: 0.8, urgencyPressure: 0.7, relationalPressure: 0.6 },
  of: { readerUsefulFraming: 0.1, senderPromotionalPenalty: 0.8, mixedOfferPenalty: 0.7 },
  pv: { usefulValueVisibility: 0.1, readerFit: 0.1, immediateUsability: 0.1, borrowedValuePenalty: 0.8, genericValuePenalty: 0.8, pressureSuppressionPenalty: 0.7 },
});

/** Reciprocal healthy input — strong positive signals, low risk */
export const sampleReciprocalInput = (): RTIInputContract => ({
  vba: { valueBeforeAskCoverage: 0.9, valueReaderFit: 0.8, valueOutcomeLinkage: 0.8, valueAdjacencyToAskSupport: 0.7, genericValuePenalty: 0.1, borrowedValuePenalty: 0.1, lateValuePenalty: 0.1, promotionalValuePenalty: 0.1 },
  rr: { readerSpecificRecognition: 0.9, roleAccuracy: 0.8, situationalRecognition: 0.8, continuitySupportedRecognition: 0.7, categoryRecognitionPenalty: 0.1, flatteningPenalty: 0.1, performedPersonalizationPenalty: 0.1 },
  ap: { realOptionality: 0.9, softDirection: 0.8, readerControlPreserved: 0.8, falseOptionalityPenalty: 0.1, coercionPenalty: 0.1, assumedClosePenalty: 0.1, relationalPressurePenalty: 0.1 },
  lfm: { lowFrictionPath: 0.9, boundedCommitment: 0.8, responseSimplicity: 0.8, highEffortPenalty: 0.1, branchingPenalty: 0.1, reviewBurdenPenalty: 0.1, orphanedAskPenalty: 0.1 },
  ar: { askJustificationSupport: 0.9, proportionalitySupport: 0.8, sequenceSupport: 0.8, continuitySupport: 0.7, unsupportedAskPenalty: 0.1, supportMisfitPenalty: 0.1, sequenceInvalidationPenalty: 0.1 },
  ad: { requestCount: 1, valueBearingSentenceCount: 8, totalSentenceCount: 10, requestConcentration: 0.1 },
  ep: { askBurdenScore: 0.1, timeDemand: 0.1, attentionDemand: 0.1, commitmentDemand: 0.1, valueSupportScore: 0.8, pressureSignals: 0.1, urgencyPressure: 0.1, relationalPressure: 0.1 },
  of: { readerUsefulFraming: 0.9, senderPromotionalPenalty: 0.1, mixedOfferPenalty: 0.1 },
  pv: { usefulValueVisibility: 0.9, readerFit: 0.8, immediateUsability: 0.8, borrowedValuePenalty: 0.1, genericValuePenalty: 0.1, pressureSuppressionPenalty: 0.1 },
});
