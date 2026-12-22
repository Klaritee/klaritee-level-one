import type { MteDoctrineOutput } from '../contracts/outputs';
export function improvementGuidance(output: MteDoctrineOutput): string[] {
  const guidance: string[] = [];
  if (output.variables.CLARITY.score <= 0.40) guidance.push('Reduce interpretive burden and improve clarity transfer.');
  if (output.variables.RECIPROCITY.score <= 0.40) guidance.push('Increase exchange legitimacy before expecting acceptance.');
  if (output.variables.CONTINUITY.score <= 0.40) guidance.push('Preserve continuity so meaning survives across state transitions.');
  if (output.variables.EMOTION.score <= 0.40) guidance.push('Improve emotional precision so meaning does not degrade into generic tone.');
  if (output.variables.ACTION.score <= 0.40) guidance.push('Strengthen action pull so meaning bends toward movement.');
  if (output.variables.POSITION.score <= 0.40) guidance.push('Correct reader positioning so the message is received as lawful and aligned.');
  if (output.variables.TENSION.score <= 0.40) guidance.push('Introduce or sustain lawful tension so the message does not go flat.');
  if (output.variables.EFFICIENCY.score <= 0.40) guidance.push('Reduce friction or increase value so meaning transfer remains efficient.');
  if (output.variables.PING.score <= 0.60) guidance.push('Repair replay instability; the chain must survive bounce-back unchanged.');
  if (output.variables.ESCROW.score <= 0.60) guidance.push('Repair baton or trace integrity; transfer cannot be trusted without chain escrow.');
  return guidance;
}
