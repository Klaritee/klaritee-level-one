import { RTIDoctrinePacket } from '../contracts/packets';
import { RTIAlgorithmOutput } from '../contracts/outputs';
import { buildRTIDoctrineRollup } from '../rollup/buildDoctrineRollup';
import { doctrineExplanation } from '../explain/doctrineExplanation';
import { buildRTIBaton } from '../baton/buildRTIBaton';
import { buildReasoningPacket } from './buildReasoningPacket';
import { RTI_DOCTRINE_VERSION } from '../core/constants';

export const buildRTIDoctrinePacket = (output: RTIAlgorithmOutput): RTIDoctrinePacket => {
  const rollup = buildRTIDoctrineRollup(output);
  const explanation = doctrineExplanation(output, rollup.band);
  const baton = buildRTIBaton(output, rollup.doctrineReasonCodes, rollup.resolutionClass);
  return {
    doctrineId: 'RTI',
    doctrineVersion: RTI_DOCTRINE_VERSION,
    rtiBase: rollup.rtiBase,
    rtiFinal: rollup.rtiFinal,
    riskModifier: rollup.riskModifier,
    supportModifier: rollup.supportModifier,
    band: rollup.band,
    doctrineTruthState: rollup.doctrineTruthState,
    resolutionClass: rollup.resolutionClass,
    doctrineReasonCodes: rollup.doctrineReasonCodes,
    variables: output,
    explanation,
    baton,
    reasoning: buildReasoningPacket(),
  };
};
