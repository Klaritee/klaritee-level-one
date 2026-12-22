import { RTIAlgorithmOutput } from '../contracts/outputs';
import { computeRTIBase } from './computeRTIBase';
import { computeRTIFinal } from './computeRTIFinal';
import { classifyRTIBandStructured } from './classifyRTIBand';
import { computeRTIDoctrineTruth } from './computeDoctrineTruth';
import { computeRTIResolutionClass } from './computeResolutionClass';
import { buildRTIDoctrineReasonCodes } from './buildDoctrineReasonCodes';

export const buildRTIDoctrineRollup = (output: RTIAlgorithmOutput) => {
  const rtiBase = computeRTIBase(
    output.vba.score, output.rr.score, output.ap.score,
    output.lfm.score, output.ar.score
  );
  const { rtiFinal, riskModifier, supportModifier } = computeRTIFinal(
    rtiBase, output.ad.score, output.ep.score,
    output.of.score, output.pv.score
  );
  const band = classifyRTIBandStructured(rtiFinal);
  const doctrineTruthState = computeRTIDoctrineTruth(rtiFinal);
  const resolutionClass = computeRTIResolutionClass(rtiFinal);
  const doctrineReasonCodes = buildRTIDoctrineReasonCodes(output, rtiFinal);

  return {
    rtiBase,
    rtiFinal,
    riskModifier,
    supportModifier,
    band,
    doctrineTruthState,
    resolutionClass,
    doctrineReasonCodes,
  };
};
