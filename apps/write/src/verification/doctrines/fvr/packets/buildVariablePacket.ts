import type { FvrVariableOutput, FvrEvidenceState, FvrTruthState } from '../contracts/outputs';
export function buildVariablePacket(args: { variableId: FvrVariableOutput['variableId']; score: number; evidenceState: FvrEvidenceState; truthState: FvrTruthState; reasonCodes: string[]; explanation: string; batonContribution: Record<string, unknown>; }): FvrVariableOutput { return { ...args }; }
