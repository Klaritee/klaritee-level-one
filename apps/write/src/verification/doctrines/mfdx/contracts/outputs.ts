export type MfdxEvidenceState = 'PRESENT' | 'ABSENT_EXPECTED' | 'MISALIGNED' | 'FRAGMENTED' | 'BLOCKED';
export type MfdxTruthState = 'TRUE' | 'FALSE' | 'BLOCKED';
export type MfdxResolutionClass = 'STRONG' | 'MODERATE' | 'NEUTRAL' | 'FRICTION_DOMINANT' | 'BLOCKED';
export type MfdxVariableOutput = { variableId: string; score: number; evidenceState: MfdxEvidenceState; truthState: MfdxTruthState; reasonCodes: string[]; explanation: string; batonContribution: Record<string, unknown>; };
export type MfdxDoctrineOutput = { doctrineId: 'MFDX'; intentDensity: number; meaningFriction: number; mfdx: number; band: string; doctrineTruthState: MfdxTruthState; resolutionClass: MfdxResolutionClass; doctrineReasonCodes: string[]; variables: Record<string, MfdxVariableOutput>; baton: Record<string, unknown>; explanation: string; audit: Record<string, unknown>; };
