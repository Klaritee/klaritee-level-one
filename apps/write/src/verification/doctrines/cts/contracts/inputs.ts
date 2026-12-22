export type CoreSignalStrength = number; // normalized 0..1
export type CorePenaltyStrength = number; // normalized 0..1

export type CCInputs = {
  priorEventCarryoverPresence: CoreSignalStrength;
  contextualBridgePresence: CoreSignalStrength;
  knownStateReferencePresence: CoreSignalStrength;
  continuityCompressionQuality: CoreSignalStrength;
  stateDropPenalty: CorePenaltyStrength;
  contextGapPenalty: CorePenaltyStrength;
};

export type RMInputs = {
  readerHistoryReferencePresence: CoreSignalStrength;
  sharedContextRecognitionPresence: CoreSignalStrength;
  priorInteractionMemoryPresence: CoreSignalStrength;
  relationshipSpecificAnchorPresence: CoreSignalStrength;
  relationalAmnesiaPenalty: CorePenaltyStrength;
  flatteningPenalty: CorePenaltyStrength;
};

export type DTCInputs = {
  priorDecisionReferencePresence: CoreSignalStrength;
  unresolvedDecisionCarryoverPresence: CoreSignalStrength;
  actionStateContinuityPresence: CoreSignalStrength;
  nextStepContinuationPresence: CoreSignalStrength;
  decisionDropPenalty: CorePenaltyStrength;
  threadRestartPenalty: CorePenaltyStrength;
};

export type TCInputs = {
  temporalMarkerPresence: CoreSignalStrength;
  sequencePlacementPresence: CoreSignalStrength;
  whyNowContinuityPresence: CoreSignalStrength;
  intervalCoherencePresence: CoreSignalStrength;
  temporalGapPenalty: CorePenaltyStrength;
  displacedTimingPenalty: CorePenaltyStrength;
};

export type CRInputs = {
  openerResetSignal: CorePenaltyStrength;
  restartWithoutCarryoverSignal: CorePenaltyStrength;
  genericReentryPattern: CorePenaltyStrength;
  ignoredKnownStatePenalty: CorePenaltyStrength;
};

export type GCInputs = {
  genericFollowupPhraseDensity: CorePenaltyStrength;
  reusableContinuityLanguageDensity: CorePenaltyStrength;
  roleBandContinuityDensity: CorePenaltyStrength;
  contextlessReentryPenalty: CorePenaltyStrength;
  placeholderContinuityPenalty: CorePenaltyStrength;
};

export type SPInputs = {
  stateAdvancePresence: CoreSignalStrength;
  progressionMarkerPresence: CoreSignalStrength;
  decisionMovementPresence: CoreSignalStrength;
  momentumContinuationPresence: CoreSignalStrength;
  progressionStallPenalty: CorePenaltyStrength;
  circularRestatementPenalty: CorePenaltyStrength;
};

export type CTTInputs = { CC: number; RM: number; DTC: number; TC: number; };
export type DCDInputs = { CC: number; RM: number; DTC: number; TC: number; };
export type CCPInputs = { ccDeficit: number; rmDeficit: number; dtcDeficit: number; tcDeficit: number; resetPersistence: number; downstreamInstability: number; };
export type CRCInputs = { priorCTS: number; currentCTS: number; resetSeverity: number; };
export type CRWInputs = { continuityRepairLatency: number; acceptableRepairWindow: number; };
export type CHInputs = { resetSignal: number; persistenceFactor: number; };
export type CSIInputs = { orderedContinuityTransitions: number; totalContinuityTransitions: number; };
export type CDVInputs = { ctsStart: number; ctsEnd: number; unitCount: number; };
export type SCMInputs = { opening: number; bridge: number; memory: number; decision: number; close: number; };
export type CPSInputs = { retainedContinuitySignals: number; originalContinuitySignals: number; };
export type CTDInputs = { preservedContinuity: number; introducedReset: number; };
export type CGEInputs = { deltaCTS: number; editVolume: number; };

export type CtsAlgorithmInputs = {
  CC: CCInputs;
  RM: RMInputs;
  DTC: DTCInputs;
  TC: TCInputs;
  CR: CRInputs;
  GC: GCInputs;
  SP: SPInputs;
  CTT?: Partial<CTTInputs>;
  DCD?: Partial<DCDInputs>;
  CCP?: Partial<CCPInputs>;
  CRC?: Partial<CRCInputs>;
  CRW?: Partial<CRWInputs>;
  CH?: Partial<CHInputs>;
  CSI?: Partial<CSIInputs>;
  CDV?: Partial<CDVInputs>;
  SCM?: Partial<SCMInputs>;
  CPS?: Partial<CPSInputs>;
  CTD?: Partial<CTDInputs>;
  CGE?: Partial<CGEInputs>;
};
