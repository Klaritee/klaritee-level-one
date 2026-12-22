import type { RpiVariableOutput, RpiEvidenceState, RpiTruthState } from '../contracts/outputs';
export function buildVariablePacket(args: { variableId: RpiVariableOutput['variableId']; score: number; evidenceState: RpiEvidenceState; truthState: RpiTruthState; reasonCodes: string[]; explanation: string; batonContribution: Record<string, unknown>; }): RpiVariableOutput { return { ...args }; }
