import type { OgcTruthState, OgcVariableOutput } from '../contracts/outputs';
export function computeDoctrineTruth(variables: Record<string, OgcVariableOutput>): OgcTruthState {
  const truths = [variables.OV, variables.TR, variables.DE, variables.CF, variables.PS].map((v) => v.truthState);
  if (truths.includes('BLOCKED')) return 'BLOCKED';
  if (truths.every((state) => state === 'TRUE')) return 'TRUE';
  return 'FALSE';
}
