export type RathEvidenceState = 'PRESENT' | 'ABSENT_EXPECTED' | 'MISALIGNED' | 'FRAGMENTED' | 'BLOCKED';
export type RathTruthState = 'TRUE' | 'FALSE' | 'BLOCKED';
export type RathResolutionClass = 'ACTIVATION' | 'CONSIDERATION' | 'ATTENTION' | 'PASSIVE' | 'BLOCKED';
export type RathVariableOutput = { variableId: string; score: number; evidenceState: RathEvidenceState; truthState: RathTruthState; reasonCodes: string[]; explanation: string; batonContribution: Record<string, unknown>; };
export type RathDoctrineOutput = { doctrineId: 'RATH'; rathBase: number; rathFinal: number; gateApplied: boolean; band: string; doctrineTruthState: RathTruthState; resolutionClass: RathResolutionClass; doctrineReasonCodes: string[]; variables: Record<string, RathVariableOutput>; baton: Record<string, unknown>; explanation: string; audit: Record<string, unknown>; };
