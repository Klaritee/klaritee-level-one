export type FvrVariablePacket = { variableId: string; score: number; evidenceState: string; truthState: string; reasonCodes: string[]; explanation: string; batonContribution: Record<string, unknown>; };
export type FvrDoctrinePacket = { doctrineId: 'FVR'; friction: number; value: number; fvr: number; band: string; doctrineTruthState: string; resolutionClass: string; doctrineReasonCodes: string[]; variables: Record<string, FvrVariablePacket>; explanation: string; };
export type FvrAuditPacket = { FVR: number; friction: number; value: number; classification: string; };
