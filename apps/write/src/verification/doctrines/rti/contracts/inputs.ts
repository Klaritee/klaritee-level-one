export interface VBAInputs {
  valueBeforeAskCoverage: number;
  valueReaderFit: number;
  valueOutcomeLinkage: number;
  valueAdjacencyToAskSupport: number;
  genericValuePenalty: number;
  borrowedValuePenalty: number;
  lateValuePenalty: number;
  promotionalValuePenalty: number;
}

export interface RRInputs {
  readerSpecificRecognition: number;
  roleAccuracy: number;
  situationalRecognition: number;
  continuitySupportedRecognition: number;
  categoryRecognitionPenalty: number;
  flatteningPenalty: number;
  performedPersonalizationPenalty: number;
  absenceOfRecognitionPenalty: number;
}

export interface APInputs {
  realOptionality: number;
  softDirection: number;
  readerControlPreserved: number;
  falseOptionalityPenalty: number;
  coercionPenalty: number;
  assumedClosePenalty: number;
  relationalPressurePenalty: number;
}

export interface LFMInputs {
  lowFrictionPath: number;
  boundedCommitment: number;
  responseSimplicity: number;
  highEffortPenalty: number;
  branchingPenalty: number;
  reviewBurdenPenalty: number;
  orphanedAskPenalty: number;
}

export interface ARInputs {
  askJustificationSupport: number;
  proportionalitySupport: number;
  sequenceSupport: number;
  continuitySupport: number;
  unsupportedAskPenalty: number;
  supportMisfitPenalty: number;
  sequenceInvalidationPenalty: number;
}

export interface ADInputs {
  requestCount: number;
  valueBearingSentenceCount: number;
  totalSentenceCount: number;
  requestConcentration: number;
}

export interface EPInputs {
  askBurdenScore: number;
  timeDemand: number;
  attentionDemand: number;
  commitmentDemand: number;
  valueSupportScore: number;
  pressureSignals: number;
  urgencyPressure: number;
  relationalPressure: number;
}

export interface OFInputs {
  readerUsefulFraming: number;
  senderPromotionalPenalty: number;
  mixedOfferPenalty: number;
}

export interface PVInputs {
  usefulValueVisibility: number;
  readerFit: number;
  immediateUsability: number;
  borrowedValuePenalty: number;
  genericValuePenalty: number;
  pressureSuppressionPenalty: number;
}

export interface RTIInputContract {
  vba: VBAInputs;
  rr: RRInputs;
  ap: APInputs;
  lfm: LFMInputs;
  ar: ARInputs;
  ad: ADInputs;
  ep: EPInputs;
  of: OFInputs;
  pv: PVInputs;
}
