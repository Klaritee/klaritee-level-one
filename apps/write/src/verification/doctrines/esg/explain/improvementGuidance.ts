import type { EsgDoctrineOutput } from '../contracts/outputs';

export function improvementGuidance(output: EsgDoctrineOutput): string[] {
  const guidance: string[] = [];

  if (output.variables.EP.score <= 0.40) guidance.push('Replace abstract positive tone with situation-linked emotional language.');
  if (output.variables.SF.score <= 0.40) guidance.push('Align emotional tone more closely with the actual stakes and message type.');
  if (output.variables.RMA.score <= 0.40) guidance.push('Mirror the reader\'s likely state or concern more precisely.');
  if (output.variables.NST.score <= 0.40) guidance.push('Remove templated phrases and synthetic warmth.');
  if (output.variables.GE.score >= 0.50) guidance.push('Cut reusable emotional filler and generic appreciation language.');
  if (output.variables.EM.score >= 0.45) guidance.push('Correct the tone-context mismatch before refining warmth.');
  if (output.variables.EI.score >= 0.45) guidance.push('Reduce exaggerated significance or enthusiasm.');

  return guidance;
}
