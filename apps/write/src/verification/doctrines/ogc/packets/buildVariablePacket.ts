import type { OgcVariableOutput, OgcEvidenceState, OgcTruthState } from '../contracts/outputs';
export function buildVariablePacket(args: { variableId: OgcVariableOutput['variableId']; score: number; evidenceState: OgcEvidenceState; truthState: OgcTruthState; reasonCodes: string[]; explanation: string; batonContribution: Record<string, unknown>; }): OgcVariableOutput {
  return { variableId: args.variableId, score: args.score, evidenceState: args.evidenceState, truthState: args.truthState, reasonCodes: args.reasonCodes, explanation: args.explanation, batonContribution: args.batonContribution };
}
