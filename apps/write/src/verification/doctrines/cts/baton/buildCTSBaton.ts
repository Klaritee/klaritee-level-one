import type { CtsDoctrineOutput } from '../contracts/outputs';

export function buildCTSBaton(output: CtsDoctrineOutput) {
  return {
    doctrineId: 'CTS',
    doctrineVersion: '2026.1.0',
    continuityIntegrityState:
      (output.variables.CC.score + output.variables.RM.score + output.variables.DTC.score + output.variables.TC.score) / 4,
    relationalMemoryState: output.variables.RM.score,
    decisionCarryoverState: output.variables.DTC.score,
    temporalContinuityState: output.variables.TC.score,
    contextResetState: output.variables.CR.score,
    progressionState: output.variables.SP.score,
    doctrineReasonCodeRefs: output.doctrineReasonCodes,
    qualifiedAbsenceRefs: [] as string[],
    contradictionRefs: [] as string[],
    witnessDigest: null,
    reasoningDigest: null,
    receiptDigestRefs: null,
    resolutionClass: output.resolutionClass,
  };
}
