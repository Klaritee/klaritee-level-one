export type OgcBatonContract = {
  doctrineId: 'OGC'; doctrineVersion: string; outcomeVisibilityState: number; timingRelevanceState: number; decisionEaseState: number; consequenceState: number; pathSimplicityState: number; actionMomentumState: number;
  doctrineReasonCodeRefs: string[]; qualifiedAbsenceRefs: string[]; contradictionRefs: string[]; witnessDigest: string | null; reasoningDigest: string | null; receiptDigestRefs: Record<string, string> | null; resolutionClass: string;
};
