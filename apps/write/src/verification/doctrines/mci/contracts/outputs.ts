export type MciEvidenceState = 'PRESENT' | 'ABSENT_EXPECTED' | 'MISALIGNED' | 'FRAGMENTED' | 'BLOCKED';
export type MciTruthState = 'TRUE' | 'FALSE' | 'BLOCKED';
export type MciResolutionClass = 'POSITIVE' | 'STABLE' | 'FLATTENING' | 'COLLAPSE' | 'BLOCKED';
export type MciVariableOutput = { variableId: string; score: number; evidenceState: MciEvidenceState; truthState: MciTruthState; reasonCodes: string[]; explanation: string; batonContribution: Record<string, unknown>; };
export type MciDoctrineOutput = {
  doctrineId: 'MCI'; mciBase: number; mciFinal: number; band: string;
  doctrineTruthState: MciTruthState; resolutionClass: MciResolutionClass; doctrineReasonCodes: string[];
  variables: Record<string, MciVariableOutput>;
  applicability: { ILS: number; RTI: number; CTS: number; ESG: number; OGC: number; RPI: number; NTI: number; FVR: number; MTE: number; MFDX: number; RATH: number; };
  overlays: { resonanceEcho: number; sabrinaDiscipline: number; serviceFunctionality: number; gauntletStress: number; dscpDrift: number; overlayEnvelope: number; };
  baton: Record<string, unknown>; explanation: string; audit: Record<string, unknown>;
};
