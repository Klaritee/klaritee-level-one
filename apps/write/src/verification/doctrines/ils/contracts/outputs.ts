import { EvidenceState } from './evidenceContracts';
import { TruthState } from './truthContracts';
import { ILSReasonCode } from '../core/reasonCodes';
import { ILSBand } from '../core/bands';

export interface ThresholdRow {
  key: string;
  crossed: boolean;
  value: number;
  threshold: number;
}

export interface VariableOutput {
  score: number;
  evidenceState: EvidenceState;
  truthState: TruthState;
  reasons: ILSReasonCode[];
  explanation: string;
  subcomponentReadout: Record<string, number>;
  thresholdReadout: ThresholdRow[];
  intermediates: Record<string, number>;
}

export type { ILSTracePacket } from './traceContracts';

export interface ILSAlgorithmOutput {
  rg: VariableOutput;
  co: VariableOutput;
  aa: VariableOutput;
  vtf: VariableOutput;
  to: VariableOutput;
  sd: VariableOutput;
  gc: VariableOutput;
  cr: VariableOutput;
  ib: VariableOutput;
}

export interface IlsDoctrineOutput {
  doctrineId: 'ILS';
  doctrineVersion: string;
  ilsBase: number;
  ilsFinal: number;
  adjustmentMultiplier: number;
  band: ILSBand;
  doctrineTruthState: 'TRUE' | 'FALSE' | 'BLOCKED';
  resolutionClass: 'GREEN' | 'AMBER' | 'RED';
  doctrineReasonCodes: ILSReasonCode[];
  variables: ILSAlgorithmOutput;
  rawInput: string;
  canonicalInput: string;
  normalizedInput: string;
  transformationApplied: boolean;
}
