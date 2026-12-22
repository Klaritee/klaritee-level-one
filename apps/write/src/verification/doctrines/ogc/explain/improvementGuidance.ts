import type { OgcDoctrineOutput } from '../contracts/outputs';
export function improvementGuidance(output: OgcDoctrineOutput): string[] {
  const guidance: string[] = [];
  if (output.variables.OV.score <= 0.40) guidance.push('Make the outcome visible and specific enough that acting produces an obvious gain or resolution.');
  if (output.variables.TR.score <= 0.40) guidance.push('Clarify why acting now matters relative to delay.');
  if (output.variables.DE.score <= 0.40) guidance.push('Reduce the cognitive burden of deciding and acting.');
  if (output.variables.CF.score <= 0.40) guidance.push('Make consequence visible without artificial urgency.');
  if (output.variables.PS.score <= 0.40) guidance.push('Simplify the action path and reduce friction.');
  if (output.variables.AP.score <= 0.45) guidance.push('Resize the ask so it feels proportionate to the value delivered.');
  if (output.variables.AM.score <= 0.40) guidance.push('Carry momentum forward from context instead of making the ask feel newly optional.');
  if (output.variables.OF.score <= 0.45) guidance.push('Align the outcome more closely to the reader\'s actual situation.');
  return guidance;
}
