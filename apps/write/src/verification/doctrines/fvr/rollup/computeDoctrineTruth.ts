import type { FvrTruthState, FvrVariableOutput } from '../contracts/outputs';
export function computeDoctrineTruth(variables: Record<string, FvrVariableOutput>): FvrTruthState {
  const truths = [variables.IV, variables.RV, variables.OV, variables.UV].map((v) => v.truthState);
  if (truths.includes('BLOCKED')) return 'BLOCKED';
  if (truths.every((state) => state === 'TRUE')) return 'TRUE';
  return 'FALSE';
}
