import type { CtsDoctrineOutput } from '../contracts/outputs';

export function improvementGuidance(output: CtsDoctrineOutput): string[] {
  const guidance: string[] = [];

  if (output.variables.CC.score <= 0.40) guidance.push('Restore explicit context carryover before introducing new motion.');
  if (output.variables.RM.score <= 0.40) guidance.push('Reference the reader\'s prior state or relationship context concretely.');
  if (output.variables.DTC.score <= 0.40) guidance.push('Continue the active decision thread instead of restarting the topic.');
  if (output.variables.TC.score <= 0.40) guidance.push('Clarify timing sequence and why-now continuity.');
  if (output.variables.CR.score >= 0.55) guidance.push('Remove opener reset behavior and bridge from known state instead.');
  if (output.variables.GC.score >= 0.50) guidance.push('Replace generic follow-up language with specific continuity anchors.');
  if (output.variables.SP.score <= 0.35) guidance.push('Advance state visibly; do not merely restate prior context.');

  return guidance;
}
