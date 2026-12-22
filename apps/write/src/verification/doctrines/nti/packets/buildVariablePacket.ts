import type { NtiVariableOutput, NtiEvidenceState, NtiTruthState } from '../contracts/outputs';
export function buildVariablePacket(args: { variableId: NtiVariableOutput['variableId']; score: number; evidenceState: NtiEvidenceState; truthState: NtiTruthState; reasonCodes: string[]; explanation: string; batonContribution: Record<string, unknown>; }): NtiVariableOutput { return { ...args }; }
