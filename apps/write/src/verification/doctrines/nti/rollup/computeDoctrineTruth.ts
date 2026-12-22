import type { NtiTruthState, NtiVariableOutput } from '../contracts/outputs';
export function computeDoctrineTruth(variables: Record<string, NtiVariableOutput>): NtiTruthState {
  const truths = [variables.TP, variables.TR, variables.TM, variables.TD, variables.RS].map((v) => v.truthState);
  if (truths.includes('BLOCKED')) return 'BLOCKED';
  if (truths.every((state) => state === 'TRUE')) return 'TRUE';
  return 'FALSE';
}
