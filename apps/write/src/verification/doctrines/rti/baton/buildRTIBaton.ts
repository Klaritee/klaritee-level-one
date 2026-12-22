import { RTI_DOCTRINE_VERSION } from '../core/constants';
import { RTIBaton } from '../contracts/baton';
import { RTIAlgorithmOutput } from '../contracts/outputs';
import { RTIReasonCode } from '../core/reasonCodes';
import { buildBackwardTraceRefs } from './buildBackwardTraceRefs';
import { clamp01 } from '../../../../scoring/primitives/rti/computeRTIComponents';

export const buildRTIBaton = (
  output: RTIAlgorithmOutput,
  reasonCodes: RTIReasonCode[],
  resolutionClass: RTIBaton['resolutionClass'],
): RTIBaton => {
  const refs = buildBackwardTraceRefs(output);

  const exchangeLegitimacyState = clamp01(
    0.35 * output.ar.score +
    0.30 * output.vba.score +
    0.20 * output.ap.score -
    0.15 * output.ep.score
  );

  const askSupportState = clamp01(
    0.35 * output.vba.score +
    0.35 * output.ar.score +
    0.20 * output.lfm.score -
    0.10 * output.ad.score
  );

  const agencyIntegrityState = clamp01(
    0.70 * output.ap.score -
    0.20 * output.ep.score -
    0.10 * output.ad.score
  );

  const frictionProfile = clamp01(
    0.40 * (1 - output.lfm.score) +
    0.25 * output.ep.score +
    0.15 * output.ad.score +
    0.20 * (1 - output.ar.score)
  );

  const reciprocityDebtState = clamp01(
    0.40 * output.ep.score +
    0.30 * output.ad.score +
    0.30 * (1 - output.vba.score)
  );

  return {
    doctrineId: 'RTI',
    doctrineVersion: RTI_DOCTRINE_VERSION,
    exchangeLegitimacyState,
    askSupportState,
    agencyIntegrityState,
    frictionProfile,
    reciprocityDebtState,
    doctrineReasonCodeRefs: reasonCodes,
    qualifiedAbsenceRefs: refs.qualifiedAbsenceRefs,
    contradictionRefs: refs.contradictionRefs,
    witnessDigest: null,
    reasoningDigest: null,
    receiptDigestRefs: [],
    resolutionClass,
  };
};
