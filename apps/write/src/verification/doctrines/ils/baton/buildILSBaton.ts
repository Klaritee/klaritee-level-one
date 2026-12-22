import { ILS_DOCTRINE_VERSION } from '../core/constants';
import { ILSBaton } from '../contracts/baton';
import { ILSAlgorithmOutput } from '../contracts/outputs';
import { buildBackwardTraceRefs } from './buildBackwardTraceRefs';

export const buildILSBaton = (
  output: ILSAlgorithmOutput,
  reasonCodes: ILSBaton['doctrineReasonCodeRefs'],
  resolutionClass: ILSBaton['resolutionClass'],
): ILSBaton => {
  const refs = buildBackwardTraceRefs(output);
  return {
    doctrineId: 'ILS',
    doctrineVersion: ILS_DOCTRINE_VERSION,
    contextResetState: output.cr.score,
    timingObscurityState: output.to.score,
    readerContextAnchorState: 1 - output.rg.score,
    carryoverExpectationState: 1 - output.co.score,
    burdenSignal: output.ib.score,
    doctrineReasonCodeRefs: reasonCodes,
    qualifiedAbsenceRefs: refs.qualifiedAbsenceRefs,
    contradictionRefs: refs.contradictionRefs,
    witnessDigest: null,
    reasoningDigest: null,
    receiptDigestRefs: [],
    resolutionClass,
  };
};
