import type { RpiTruthState, RpiVariableOutput } from '../contracts/outputs';
export function computeDoctrineTruth(variables: Record<string, RpiVariableOutput>): RpiTruthState {
  const truths = [variables.RA, variables.CA, variables.PR, variables.NP, variables.TS].map((v) => v.truthState);
  if (truths.includes('BLOCKED')) return 'BLOCKED';
  if (truths.every((state) => state === 'TRUE')) return 'TRUE';
  return 'FALSE';
}
