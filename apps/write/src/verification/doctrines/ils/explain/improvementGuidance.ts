import { ILSAlgorithmOutput } from '../contracts/outputs';

export const improvementGuidance = (output: ILSAlgorithmOutput): string[] => {
  const guidance:string[] = [];
  if (output.rg.score > 0.6) guidance.push('Increase opener specificity with situational and reader anchors.');
  if (output.aa.score > 0.6) guidance.push('Convert ask to a single claimable action with explicit verb + object.');
  if (output.vtf.score > 0.6) guidance.push('Translate proof and features into reader-specific outcomes.');
  if (output.to.score > 0.6) guidance.push('Add legitimate why-now timing logic tied to present context.');
  if (output.cr.score > 0.6) guidance.push('Reference prior thread state before introducing new asks.');
  return guidance;
};
