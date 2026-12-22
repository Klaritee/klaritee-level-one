import { ILSBand } from '../core/bands';
import { ILSReasonCode } from '../core/reasonCodes';
import { ILSBaton } from './baton';
import { DoctrineExplanationPacket } from './explanationContracts';
import { ILSAlgorithmOutput, ThresholdRow } from './outputs';

export interface VariablePacket { variable: string; score:number; evidenceState:string; truthState:string; reasons:ILSReasonCode[]; explanation:string; subcomponentReadout: Record<string, number>; thresholdReadout: ThresholdRow[]; }

export interface DoctrinePacket {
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
  explanation: DoctrineExplanationPacket;
  baton: ILSBaton;
  reasoning: { formula: string; adjustmentFormula: string; };
}
