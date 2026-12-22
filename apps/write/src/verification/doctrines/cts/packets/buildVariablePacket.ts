import type { CtsVariableOutput, CtsEvidenceState, CtsTruthState } from '../contracts/outputs';

export function buildVariablePacket(args: {
  variableId: CtsVariableOutput['variableId'];
  score: number;
  evidenceState: CtsEvidenceState;
  truthState: CtsTruthState;
  reasonCodes: string[];
  explanation: string;
  batonContribution: Record<string, unknown>;
}): CtsVariableOutput {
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
