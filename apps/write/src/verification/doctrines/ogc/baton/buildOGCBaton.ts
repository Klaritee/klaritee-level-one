import type { OgcDoctrineOutput } from '../contracts/outputs';
export function buildOGCBaton(output: OgcDoctrineOutput) {
  return {
    doctrineId: 'OGC', doctrineVersion: '2026.1.0',
    outcomeVisibilityState: output.variables.OV.score, timingRelevanceState: output.variables.TR.score,
    decisionEaseState: output.variables.DE.score, consequenceState: output.variables.CF.score,
    pathSimplicityState: output.variables.PS.score, actionMomentumState: output.variables.AM.score,
    doctrineReasonCodeRefs: output.doctrineReasonCodes, qualifiedAbsenceRefs: [] as string[], contradictionRefs: [] as string[],
    witnessDigest: null, reasoningDigest: null, receiptDigestRefs: null, resolutionClass: output.resolutionClass,
  };
}
