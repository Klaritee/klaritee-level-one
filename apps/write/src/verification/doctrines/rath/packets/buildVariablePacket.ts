import type { RathVariableOutput, RathEvidenceState, RathTruthState } from '../contracts/outputs';
export function buildVariablePacket(args: { variableId: string; score: number; evidenceState: RathEvidenceState; truthState: RathTruthState; reasonCodes: string[]; explanation: string; batonContribution: Record<string, unknown>; }): RathVariableOutput { return { ...args }; }
