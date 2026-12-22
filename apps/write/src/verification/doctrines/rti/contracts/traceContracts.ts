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
  score: number;
  source: string;
}

export interface EvidenceStep {
  score: number;
  result: string;
  thresholdsCrossed: ThresholdCrossing[];
  polarity: 'positive' | 'risk';
  source: string;
}

export interface TruthStep {
  score: number;
  result: string;
  thresholdsCrossed: ThresholdCrossing[];
  polarity: 'positive' | 'risk';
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

export interface RTIBaseStep {
  inputs: Record<string, number>;
  weights: Record<string, number>;
  rawSum: number;
  rtiBase: number;
  source: string;
}

export interface RTIFinalStep {
  rtiBase: number;
  riskInputs: Record<string, number>;
  supportInputs: Record<string, number>;
  riskModifier: number;
  supportModifier: number;
  rtiFinal: number;
  source: string;
}

export interface BandStep {
  rtiFinal: number;
  bandId: string;
  bandMin: number;
  bandMax: number;
  source: string;
}

export interface DoctrineTruthStep {
  rtiFinal: number;
  result: string;
  appliedThresholds: Record<string, number>;
  source: string;
}

export interface ResolutionClassStep {
  rtiFinal: number;
  result: string;
  appliedThresholds: Record<string, number>;
  source: string;
}

export interface DoctrineReasonCodeStep {
  variableReasonSources: Array<{ variable: string; reasons: string[] }>;
  doctrineEscalations: Array<{ reason: string; condition: string; fired: boolean }>;
  finalCodes: string[];
  source: string;
}

export interface DoctrineTrace {
  rtiBaseStep: RTIBaseStep;
  rtiFinalStep: RTIFinalStep;
  bandStep: BandStep;
  doctrineTruthStep: DoctrineTruthStep;
  resolutionClassStep: ResolutionClassStep;
  doctrineReasonCodeStep: DoctrineReasonCodeStep;
}

export interface ReasonTrace {
  variableReasons: Array<{
    variableId: string;
    reasons: string[];
    conditions: Array<{ reason: string; condition: string; fired: boolean }>;
  }>;
  doctrineReasons: Array<{ reason: string; condition: string; fired: boolean }>;
  finalDoctrineReasonCodes: string[];
}

export interface BatonFieldEntry { derivedFrom: string; value: number; }

export interface BatonFields {
  exchangeLegitimacyState: BatonFieldEntry;
  askSupportState: BatonFieldEntry;
  agencyIntegrityState: BatonFieldEntry;
  frictionProfile: BatonFieldEntry;
  reciprocityDebtState: BatonFieldEntry;
}

export interface BackwardTraceRefs {
  qualifiedAbsenceRefs: string[];
  contradictionRefs: string[];
  source: string;
}

export interface CTSBridgeTrace {
  exchangeLegitimacyState: number;
  askSupportState: number;
  agencyIntegrityState: number;
  reciprocityDebtState: number;
  reasonCodeRefs: string[];
  resolutionClass: string;
  source: string;
}

export interface BatonTrace {
  batonFields: BatonFields;
  backwardTraceRefs: BackwardTraceRefs;
  ctsBridge: CTSBridgeTrace;
}

export interface RTITracePacket {
  doctrineTrace: DoctrineTrace;
  variableTraces: Record<string, VariableTrace>;
  reasonTrace: ReasonTrace;
  batonTrace: BatonTrace;
}
