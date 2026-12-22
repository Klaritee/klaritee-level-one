import { ILSAlgorithmOutput } from '../contracts/outputs';
import { computeILSBase } from './computeILSBase';
import { computeILSFinal } from './computeILSFinal';
import { classifyILSBand } from './classifyILSBand';
import { computeDoctrineTruth } from './computeDoctrineTruth';
import { buildDoctrineReasonCodes } from './buildDoctrineReasonCodes';
import { computeResolutionClass } from './computeResolutionClass';

export const buildDoctrineRollup = (output: ILSAlgorithmOutput) => {
  const ilsBase = computeILSBase(output.rg.score, output.co.score, output.aa.score, output.vtf.score, output.to.score);
  const { ilsFinal, adjustmentMultiplier } = computeILSFinal(ilsBase, output.sd.score, output.gc.score, output.cr.score);
  const band = classifyILSBand(ilsFinal);
  const doctrineTruthState = computeDoctrineTruth(ilsFinal);
  const resolutionClass = computeResolutionClass(ilsFinal);
  const doctrineReasonCodes = buildDoctrineReasonCodes(output, ilsFinal);
  return { ilsBase, ilsFinal, adjustmentMultiplier, band, doctrineTruthState, resolutionClass, doctrineReasonCodes };
};
