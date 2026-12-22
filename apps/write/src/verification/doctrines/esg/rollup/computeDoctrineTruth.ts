import type { EsgTruthState, EsgVariableOutput } from '../contracts/outputs';

export function computeDoctrineTruth(variables: Record<string, EsgVariableOutput>): EsgTruthState {
  const truths = [variables.EP, variables.SF, variables.RMA, variables.NST].map((v) => v.truthState);

  if (truths.includes('BLOCKED')) return 'BLOCKED';
  if (truths.every((state) => state === 'TRUE')) return 'TRUE';
  return 'FALSE';
}
