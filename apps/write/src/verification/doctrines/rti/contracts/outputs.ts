import { EvidenceState } from './evidenceContracts';
import { TruthState } from './truthContracts';
import { RTIReasonCode } from '../core/reasonCodes';

export interface ThresholdRow {
  key: string;
  crossed: boolean;
  value: number;
  threshold: number;
}

export interface RTIVariableOutput {
  variableId: string;
  label: string;
  score: number;
  evidenceState: EvidenceState;
  truthState: TruthState;
  reasons: RTIReasonCode[];
  explanation: string;
  subcomponentReadout: Record<string, number>;
  thresholdReadout: ThresholdRow[];
  intermediates: Record<string, number>;
  witnessRefs: string[];
  absenceRefs: string[];
  contradictionRefs: string[];
  batonContribution: string;
  legalClaim: boolean;
  blockingReason: string | null;
}

export interface RTIAlgorithmOutput {
  vba: RTIVariableOutput;
  rr: RTIVariableOutput;
  ap: RTIVariableOutput;
  lfm: RTIVariableOutput;
  ar: RTIVariableOutput;
  ad: RTIVariableOutput;
  ep: RTIVariableOutput;
  of: RTIVariableOutput;
  pv: RTIVariableOutput;
}

export type RTIBandId = 'extractive' | 'imbalanced' | 'neutral_exchange' | 'reciprocal' | 'high_reciprocity_tension';

export interface RTIBand {
  id: RTIBandId;
  min: number;
  max: number;
  label: string;
}
