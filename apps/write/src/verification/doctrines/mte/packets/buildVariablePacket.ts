import type { MteVariableOutput, MteEvidenceState, MteTruthState } from '../contracts/outputs';
export function buildVariablePacket(args: { variableId: MteVariableOutput['variableId']; score: number; evidenceState: MteEvidenceState; truthState: MteTruthState; reasonCodes: string[]; explanation: string; batonContribution: Record<string, unknown>; }): MteVariableOutput { return { ...args }; }
