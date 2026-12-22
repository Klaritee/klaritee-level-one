import { RTIAlgorithmOutput } from '../contracts/outputs';

export const improvementGuidance = (output: RTIAlgorithmOutput): string[] => {
  const guidance: string[] = [];
  if (output.vba.score < 0.40) guidance.push('Strengthen value-before-ask coverage: provide reader-relevant value before introducing any request.');
  if (output.rr.score < 0.40) guidance.push('Improve reader recognition: reference specific reader context, role, or situation.');
  if (output.ap.score < 0.40) guidance.push('Preserve reader agency: ensure real optionality and avoid coercive framing.');
  if (output.lfm.score < 0.40) guidance.push('Reduce friction: simplify the response path and bound the commitment required.');
  if (output.ar.score < 0.40) guidance.push('Support the ask with justification: link the request to prior context or shared value.');
  if (output.ep.score > 0.60) guidance.push('Reduce extraction pressure: lower ask burden and remove urgency/pressure signals.');
  if (output.ad.score > 0.60) guidance.push('Reduce ask density: spread requests across more value-bearing content.');
  if (output.of.score < 0.40) guidance.push('Reframe the offer: shift from sender-promotional to reader-useful framing.');
  if (output.pv.score < 0.40) guidance.push('Increase perceived value: make the value visible, immediately usable, and reader-fit.');
  return guidance;
};
