import { DoctrinePacket } from '../contracts/packets';
import { ILSAlgorithmOutput } from '../contracts/outputs';
import { buildDoctrineRollup } from '../rollup/buildDoctrineRollup';
import { buildExplanationPacket } from './buildExplanationPacket';
import { buildILSBaton } from '../baton/buildILSBaton';
import { buildReasoningPacket } from './buildReasoningPacket';
import { ILS_DOCTRINE_VERSION } from '../core/constants';

export const buildDoctrinePacket = (output: ILSAlgorithmOutput): DoctrinePacket => {
  const rollup = buildDoctrineRollup(output);
  const explanation = buildExplanationPacket(output, rollup.band);
  const baton = buildILSBaton(output, rollup.doctrineReasonCodes, rollup.resolutionClass);
  return {
    doctrineId: 'ILS',
    doctrineVersion: ILS_DOCTRINE_VERSION,
    ilsBase: rollup.ilsBase,
    ilsFinal: rollup.ilsFinal,
    adjustmentMultiplier: rollup.adjustmentMultiplier,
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
