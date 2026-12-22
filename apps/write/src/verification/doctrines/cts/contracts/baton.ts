export type CtsBatonContract = {
  doctrineId: 'CTS';
  doctrineVersion: string;
  continuityIntegrityState: number;
  relationalMemoryState: number;
  decisionCarryoverState: number;
  temporalContinuityState: number;
  contextResetState: number;
  progressionState: number;
  doctrineReasonCodeRefs: string[];
  qualifiedAbsenceRefs: string[];
  contradictionRefs: string[];
  witnessDigest: string | null;
  reasoningDigest: string | null;
  receiptDigestRefs: Record<string, string> | null;
  resolutionClass: string;
};
