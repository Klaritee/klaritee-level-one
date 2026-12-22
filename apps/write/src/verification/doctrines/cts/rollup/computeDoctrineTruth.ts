import type { CtsTruthState, CtsVariableOutput } from '../contracts/outputs';

export function computeDoctrineTruth(variables: Record<string, CtsVariableOutput>): CtsTruthState {
  const truths = [variables.CC, variables.RM, variables.DTC, variables.TC].map((v) => v.truthState);

  if (truths.includes('BLOCKED')) return 'BLOCKED';
  if (truths.every((state) => state === 'TRUE')) return 'TRUE';
  return 'FALSE';
}
