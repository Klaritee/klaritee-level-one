export type EsgBatonContract = {
  doctrineId: 'ESG';
  doctrineVersion: string;
  emotionalPrecisionState: number;
  situationalFitState: number;
  readerMirrorState: number;
  authenticityState: number;
  mismatchState: number;
  inflationState: number;
  doctrineReasonCodeRefs: string[];
  qualifiedAbsenceRefs: string[];
  contradictionRefs: string[];
  witnessDigest: string | null;
  reasoningDigest: string | null;
  receiptDigestRefs: Record<string, string> | null;
  resolutionClass: string;
};
