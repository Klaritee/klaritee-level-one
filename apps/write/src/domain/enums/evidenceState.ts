export const EVIDENCE_STATES = [
  'PRESENT',
  'ABSENT_EXPECTED',
  'ABSENT_ACCEPTABLE',
  'MISALIGNED',
  'SUPPRESSED',
  'FRAGMENTED',
  'CONFLICTING',
  'INSUFFICIENT_SCOPE',
] as const;

export type EvidenceState = (typeof EVIDENCE_STATES)[number];
