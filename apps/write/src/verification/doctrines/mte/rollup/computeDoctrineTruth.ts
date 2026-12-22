import type { MteTruthState, MteVariableOutput } from '../contracts/outputs';
export function computeDoctrineTruth(variables: Record<string, MteVariableOutput>): MteTruthState {
  const truths = [variables.CLARITY, variables.RECIPROCITY, variables.CONTINUITY, variables.EMOTION, variables.ACTION, variables.POSITION, variables.TENSION, variables.EFFICIENCY].map((v) => v.truthState);
  if (truths.includes('BLOCKED')) return 'BLOCKED';
  if (truths.every((state) => state === 'TRUE')) return 'TRUE';
  return 'FALSE';
}
