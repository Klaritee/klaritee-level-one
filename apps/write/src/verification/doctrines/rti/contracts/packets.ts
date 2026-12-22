import { RTIBand, RTIAlgorithmOutput, ThresholdRow } from './outputs';
import { RTIReasonCode } from '../core/reasonCodes';
import { RTIBaton } from './baton';
import { RTIExplanationPacket } from './explanationContracts';

export interface RTIVariablePacket {
  variable: string;
  score: number;
  evidenceState: string;
  truthState: string;
  reasons: RTIReasonCode[];
  explanation: string;
  subcomponentReadout: Record<string, number>;
  thresholdReadout: ThresholdRow[];
}

export interface RTIDoctrinePacket {
  doctrineId: 'RTI';
  doctrineVersion: string;
  rtiBase: number;
  rtiFinal: number;
  riskModifier: number;
  supportModifier: number;
  band: RTIBand;
  doctrineTruthState: 'TRUE' | 'FALSE' | 'BLOCKED';
  resolutionClass: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  doctrineReasonCodes: RTIReasonCode[];
  variables: RTIAlgorithmOutput;
  explanation: RTIExplanationPacket;
  baton: RTIBaton;
  reasoning: { formula: string; modifierFormula: string };
}
