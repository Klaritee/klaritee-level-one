import type { NtiDoctrineOutput } from '../contracts/outputs';
export function improvementGuidance(output: NtiDoctrineOutput): string[] {
  const guidance: string[] = [];
  if (output.variables.TP.score <= 0.40) guidance.push('Introduce a real transition point, problem, opportunity, or decision.');
  if (output.variables.TR.score <= 0.40) guidance.push('Align the tension more closely to the reader\'s actual situation.');
  if (output.variables.TM.score <= 0.40) guidance.push('Sustain pressure across the structure instead of dropping it mid-message.');
  if (output.variables.TD.score <= 0.40) guidance.push('Clarify where the tension is leading and what outcome it points toward.');
  if (output.variables.RS.score <= 0.40) guidance.push('Resolve the tension into a clear next step or implication.');
  if (output.variables.FT.score >= 0.45) guidance.push('Remove artificial urgency or manufactured stakes.');
  if (output.variables.TF.score >= 0.45) guidance.push('Maintain the tension once introduced; avoid fragmentation.');
  if (output.variables.TS.score >= 0.45) guidance.push('Stop neutralizing meaningful tension with excessive politeness or avoidance.');
  return guidance;
}
