export type CtsEvidenceState =
  | 'PRESENT'
  | 'ABSENT_EXPECTED'
  | 'ABSENT_ACCEPTABLE'
  | 'MISALIGNED'
  | 'SUPPRESSED'
  | 'FRAGMENTED'
  | 'CONFLICTING'
  | 'INSUFFICIENT_SCOPE';

export type CtsTruthState = 'TRUE' | 'FALSE' | 'BLOCKED';

export type CtsResolutionClass =
  | 'SEAMLESS'
  | 'STABLE'
  | 'DEGRADED'
  | 'CONTESTED'
  | 'BROKEN'
  | 'BLOCKED';

export type CtsVariableOutput = {
  variableId:
    | 'CC' | 'RM' | 'DTC' | 'TC'
    | 'CR' | 'GC' | 'SP'
    | 'CTT' | 'DCD' | 'CCP' | 'CRC' | 'CRW' | 'CH' | 'CSI' | 'CDV' | 'SCM' | 'CPS' | 'CTD' | 'CGE';
  score: number;
  evidenceState: CtsEvidenceState;
  truthState: CtsTruthState;
  reasonCodes: string[];
  explanation: string;
  batonContribution: Record<string, unknown>;
};

export type CtsDoctrineOutput = {
  doctrineId: 'CTS';
  ctsBase: number;
  ctsFinal: number;
  band: string;
  doctrineTruthState: CtsTruthState;
  resolutionClass: CtsResolutionClass;
  doctrineReasonCodes: string[];
  variables: Record<string, CtsVariableOutput>;
  baton: Record<string, unknown>;
  explanation: string;
};
