import type { FvrDoctrineOutput } from '../contracts/outputs';
export function improvementGuidance(output: FvrDoctrineOutput): string[] {
  const guidance: string[] = [];
  if (output.variables.TF.score >= 0.65) guidance.push('Reduce time demand or make the ask more time-efficient.');
  if (output.variables.CF.score >= 0.65) guidance.push('Reduce ambiguity and interpretation burden.');
  if (output.variables.EF.score >= 0.65) guidance.push('Lower the number of steps or operational burden.');
  if (output.variables.RF.score >= 0.65) guidance.push('Reduce relational exposure or awkwardness risk.');
  if (output.variables.DF.score >= 0.65) guidance.push('Clarify the decision frame and reduce choice complexity.');
  if (output.variables.IV.score <= 0.40) guidance.push('Increase useful informational value.');
  if (output.variables.RV.score <= 0.40) guidance.push('Increase relevance to the reader\'s actual situation.');
  if (output.variables.OV.score <= 0.40) guidance.push('Clarify the concrete outcome or value of moving forward.');
  if (output.variables.UV.score <= 0.40) guidance.push('Reduce uncertainty and improve next-step predictability.');
  return guidance;
}
