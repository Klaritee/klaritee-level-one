import type { EsgPurpose, EsgRelationship, EsgTemperature, EsgEdgeType } from '../core/edgeTypes';

export type CoreSignalStrength = number;
export type CorePenaltyStrength = number;

export type EPInputs = {
  situationLinkedEmotionPresence: CoreSignalStrength;
  stateSpecificNounPresence: CoreSignalStrength;
  nonAbstractEmotionPresence: CoreSignalStrength;
  contextualEmbeddingPresence: CoreSignalStrength;
  vagueEmotionPenalty: CorePenaltyStrength;
  abstractPositivityPenalty: CorePenaltyStrength;
};

export type SFInputs = {
  toneToMessageTypeAlignment: CoreSignalStrength;
  stakesAlignment: CoreSignalStrength;
  timingAlignment: CoreSignalStrength;
  emotionalAppropriateness: CoreSignalStrength;
  excitementInNegativeContextPenalty: CorePenaltyStrength;
  neutralityInHighStakesPenalty: CorePenaltyStrength;
};

export type RMAInputs = {
  readerConcernReflectionPresence: CoreSignalStrength;
  likelyStateMirroringPresence: CoreSignalStrength;
  pressureRecognitionPresence: CoreSignalStrength;
  internalConditionRecognitionPresence: CoreSignalStrength;
  readerMissPenalty: CorePenaltyStrength;
  wrongStateProjectionPenalty: CorePenaltyStrength;
};

export type NSTInputs = {
  uniquenessOfAffectLanguage: CoreSignalStrength;
  phraseOriginality: CoreSignalStrength;
  nonTemplatedExpressionPresence: CoreSignalStrength;
  groundedTonePresence: CoreSignalStrength;
  templatedPhrasePenalty: CorePenaltyStrength;
  syntheticWarmthPenalty: CorePenaltyStrength;
};

export type GEInputs = {
  genericPhraseDensity: CorePenaltyStrength;
  reusableAffectDensity: CorePenaltyStrength;
  broadPositivityDensity: CorePenaltyStrength;
  contextFreeAppreciationDensity: CorePenaltyStrength;
};

export type EMInputs = {
  toneContextMismatch: CorePenaltyStrength;
  stakesMismatch: CorePenaltyStrength;
  emotionalTemperatureMismatch: CorePenaltyStrength;
  affectiveDisplacementPenalty: CorePenaltyStrength;
};

export type EIInputs = {
  overEnthusiasmDensity: CorePenaltyStrength;
  exaggeratedSignificanceDensity: CorePenaltyStrength;
  inflatedUrgencyAffect: CorePenaltyStrength;
  overstatementPenalty: CorePenaltyStrength;
};

export type ESTInputs = { EP: number; SF: number; RMA: number; NST: number; contextualEmbedding: number; };
export type ECPInputs = { precisionDeficit: number; situationalDeficit: number; readerDeficit: number; authenticityDeficit: number; contextualDeficit: number; };
export type ERCInputs = { esgEarly: number; esgLate: number; };
export type EHInputs = { genericOpeningTone: number; persistenceFactor: number; };
export type EGVInputs = { esgStart: number; esgEnd: number; unitCount: number; };

export type EsgAlgorithmInputs = {
  EP: EPInputs;
  SF: SFInputs;
  RMA: RMAInputs;
  NST: NSTInputs;
  GE: GEInputs;
  EM: EMInputs;
  EI: EIInputs;
  EST?: Partial<ESTInputs>;
  ECP?: Partial<ECPInputs>;
  ERC?: Partial<ERCInputs>;
  EH?: Partial<EHInputs>;
  EGV?: Partial<EGVInputs>;
  purpose: EsgPurpose;
  relationship: EsgRelationship;
  temperature: EsgTemperature;
  edgeType?: EsgEdgeType;
};
