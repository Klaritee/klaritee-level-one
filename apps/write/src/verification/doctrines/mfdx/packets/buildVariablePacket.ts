import type { MfdxVariableOutput, MfdxEvidenceState, MfdxTruthState } from '../contracts/outputs';
export function buildVariablePacket(args: { variableId: string; score: number; evidenceState: MfdxEvidenceState; truthState: MfdxTruthState; reasonCodes: string[]; explanation: string; batonContribution: Record<string, unknown>; }): MfdxVariableOutput { return { ...args }; }
