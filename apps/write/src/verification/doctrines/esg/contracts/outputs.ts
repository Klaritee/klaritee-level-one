export type EsgEvidenceState =
  | 'PRESENT'
  | 'ABSENT_EXPECTED'
  | 'ABSENT_ACCEPTABLE'
  | 'MISALIGNED'
  | 'SUPPRESSED'
  | 'FRAGMENTED'
  | 'CONFLICTING'
  | 'INSUFFICIENT_SCOPE';

export type EsgTruthState = 'TRUE' | 'FALSE' | 'BLOCKED';

export type EsgResolutionClass =
  | 'PRECISE'
  | 'GROUNDED'
  | 'PARTIAL'
  | 'WEAK'
  | 'GENERIC'
  | 'BLOCKED';

export type EsgVariableOutput = {
  variableId:
    | 'EP' | 'SF' | 'RMA' | 'NST'
    | 'GE' | 'EM' | 'EI'
    | 'EST' | 'DED' | 'ECP' | 'ERC' | 'EH' | 'EGV' | 'DELTA' | 'TRADEOFF';
  score: number;
  evidenceState: EsgEvidenceState;
  truthState: EsgTruthState;
  reasonCodes: string[];
  explanation: string;
  batonContribution: Record<string, unknown>;
};

export type EsgDoctrineOutput = {
  doctrineId: 'ESG';
  esgBase: number;
  esgFinal: number;
  band: string;
  doctrineTruthState: EsgTruthState;
  resolutionClass: EsgResolutionClass;
  doctrineReasonCodes: string[];
  variables: Record<string, EsgVariableOutput>;
  baton: Record<string, unknown>;
  explanation: string;
  audit: Record<string, unknown>;
};
