export type EsgVariablePacket = {
  variableId: string;
  score: number;
  evidenceState: string;
  truthState: string;
  reasonCodes: string[];
  explanation: string;
  batonContribution: Record<string, unknown>;
};

export type EsgDoctrinePacket = {
  doctrineId: 'ESG';
  esgBase: number;
  esgFinal: number;
  band: string;
  doctrineTruthState: string;
  resolutionClass: string;
  doctrineReasonCodes: string[];
  variables: Record<string, EsgVariablePacket>;
  explanation: string;
};

export type EsgAuditPacket = {
  score: number;
  tensor: {
    precision: number;
    situational: number;
    reader: number;
    authenticity: number;
    contextual: number;
  };
  dominant_deficit: string;
};
