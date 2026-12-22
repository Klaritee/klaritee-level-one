import type { RpiDoctrineOutput } from '../contracts/outputs';
export function improvementGuidance(output: RpiDoctrineOutput): string[] {
  const guidance: string[] = [];
  if (output.variables.RA.score <= 0.40) guidance.push('Address the reader as the actual actor they are, not a generic lead or prospect.');
  if (output.variables.CA.score <= 0.40) guidance.push('Increase operational and situational alignment with the reader\'s real context.');
  if (output.variables.PR.score <= 0.40) guidance.push('Acknowledge authority, decisions, and constraints more accurately.');
  if (output.variables.NP.score <= 0.40) guidance.push('Remove patronizing or over-explaining constructs.');
  if (output.variables.TS.score <= 0.40) guidance.push('Replace target-like framing with actor-respecting language.');
  if (output.variables.SF.score >= 0.45) guidance.push('Reduce sender-centering and re-anchor on the reader.');
  if (output.variables.FL.score >= 0.45) guidance.push('Stop flattening the reader into a generic category.');
  if (output.variables.MI.score >= 0.40) guidance.push('Correct misidentification of role, authority, or context.');
  return guidance;
}
