import type { EsgDoctrineOutput } from '../contracts/outputs';

export function buildESGBaton(output: EsgDoctrineOutput) {
  return {
    doctrineId: 'ESG',
    doctrineVersion: '2026.1.0',
    emotionalPrecisionState: output.variables.EP.score,
    situationalFitState: output.variables.SF.score,
    readerMirrorState: output.variables.RMA.score,
    authenticityState: output.variables.NST.score,
    mismatchState: output.variables.EM.score,
    inflationState: output.variables.EI.score,
    doctrineReasonCodeRefs: output.doctrineReasonCodes,
    qualifiedAbsenceRefs: [] as string[],
    contradictionRefs: [] as string[],
    witnessDigest: null,
    reasoningDigest: null,
    receiptDigestRefs: null,
    resolutionClass: output.resolutionClass,
  };
}
