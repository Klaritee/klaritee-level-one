import type { EsgVariableOutput, EsgEvidenceState, EsgTruthState } from '../contracts/outputs';

export function buildVariablePacket(args: {
  variableId: EsgVariableOutput['variableId'];
  score: number;
  evidenceState: EsgEvidenceState;
  truthState: EsgTruthState;
  reasonCodes: string[];
  explanation: string;
  batonContribution: Record<string, unknown>;
}): EsgVariableOutput {
  return {
    variableId: args.variableId,
    score: args.score,
    evidenceState: args.evidenceState,
    truthState: args.truthState,
    reasonCodes: args.reasonCodes,
    explanation: args.explanation,
    batonContribution: args.batonContribution,
  };
}
