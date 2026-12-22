export interface ThresholdCrossing {
  key: string;
  crossed: boolean;
  value: number;
  threshold: number;
}

export interface ComputeStep {
  inputs: Record<string, number>;
  intermediates: Record<string, number>;
  formula: string;
  preNormalize: number;
  postNormalize: number;
  source: string;
}

export interface EvidenceStep {
  score: number;
  result: string;
  thresholdsCrossed: ThresholdCrossing[];
  source: string;
}

export interface TruthStep {
  score: number;
  result: string;
  thresholdsCrossed: ThresholdCrossing[];
  source: string;
}

export interface ReasonStepCondition {
  reason: string;
  condition: string;
  fired: boolean;
}

export interface ReasonStep {
  evaluatedConditions: ReasonStepCondition[];
  emittedReasons: string[];
  source: string;
}

export interface VariableTrace {
  variableId: string;
  computeStep: ComputeStep;
  evidenceStep: EvidenceStep;
  truthStep: TruthStep;
  reasonStep: ReasonStep;
}

export interface ILSBaseStep {
  inputs: Record<string, number>;
  weights: Record<string, number>;
  rawSum: number;
  ilsBase: number;
  source: string;
}

export interface ILSFinalStep {
  ilsBase: number;
  adjustmentInputs: Record<string, number>;
  adjustmentWeights: Record<string, number>;
  adjustmentMultiplier: number;
  rawProduct: number;
  ilsFinal: number;
  source: string;
}

export interface BandStep {
  ilsFinal: number;
  bandId: string;
  bandMin: number;
  bandMax: number;
  source: string;
}

export interface DoctrineTruthStep {
  ilsFinal: number;
  result: string;
  appliedThresholds: Record<string, number>;
  source: string;
}

export interface ResolutionClassStep {
  ilsFinal: number;
  result: string;
  appliedThresholds: Record<string, number>;
  source: string;
}

export interface DoctrineReasonCodeStep {
  variableReasonSources: Array<{
    variable: string;
    reasons: string[];
  }>;
  doctrineEscalations: Array<{
    reason: string;
    condition: string;
    fired: boolean;
  }>;
  finalCodes: string[];
  source: string;
}

export interface DoctrineTrace {
  ilsBaseStep: ILSBaseStep;
  ilsFinalStep: ILSFinalStep;
  bandStep: BandStep;
  doctrineTruthStep: DoctrineTruthStep;
  resolutionClassStep: ResolutionClassStep;
  doctrineReasonCodeStep: DoctrineReasonCodeStep;
}

export interface ReasonTrace {
  variableReasons: Array<{
    variableId: string;
    reasons: string[];
    conditions: Array<{
      reason: string;
      condition: string;
      fired: boolean;
    }>;
  }>;
  doctrineReasons: Array<{
    reason: string;
    condition: string;
    fired: boolean;
  }>;
  finalDoctrineReasonCodes: string[];
}

export interface BatonFieldEntry {
  derivedFrom: string;
  value: number;
}

export interface BatonFields {
  contextResetState: BatonFieldEntry;
  timingObscurityState: BatonFieldEntry;
  readerContextAnchorState: BatonFieldEntry;
  carryoverExpectationState: BatonFieldEntry;
  burdenSignal: BatonFieldEntry;
}

export interface BackwardTraceRefs {
  qualifiedAbsenceRefs: string[];
  contradictionRefs: string[];
  source: string;
}

export interface CTSBridgeTrace {
  continuityState: {
    formula: string;
    value: number;
  };
  burdenSignal: number;
  reasonCodeRefs: string[];
  resolutionClass: string;
  source: string;
}

export interface BatonTrace {
  batonFields: BatonFields;
  backwardTraceRefs: BackwardTraceRefs;
  ctsBridge: CTSBridgeTrace;
}

export interface ILSTracePacket {
  doctrineTrace: DoctrineTrace;
  variableTraces: Record<string, VariableTrace>;
  reasonTrace: ReasonTrace;
  batonTrace: BatonTrace;
}
