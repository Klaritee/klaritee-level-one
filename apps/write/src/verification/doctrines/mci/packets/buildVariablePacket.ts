import type { MciVariableOutput, MciEvidenceState, MciTruthState } from '../contracts/outputs';
export function buildVariablePacket(args: { variableId: string; score: number; evidenceState: MciEvidenceState; truthState: MciTruthState; reasonCodes: string[]; explanation: string; batonContribution: Record<string, unknown>; }): MciVariableOutput { return { ...args }; }
