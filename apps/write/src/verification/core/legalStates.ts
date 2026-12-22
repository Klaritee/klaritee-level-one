export const LEGAL_EVIDENCE_STATES = [
  'PRESENT',
  'ABSENT_EXPECTED',
  'ABSENT_ACCEPTABLE',
  'MISALIGNED',
  'SUPPRESSED',
  'FRAGMENTED',
  'CONFLICTING',
  'INSUFFICIENT_SCOPE',
] as const;

export type LegalEvidenceState = (typeof LEGAL_EVIDENCE_STATES)[number];

export type LegalEvidenceStateDetail = {
  state: LegalEvidenceState;
  doctrineNote: string;
  witnessRefs?: string[];
  absenceRefs?: string[];
  contradictionRefs?: string[];
};

export const LEGAL_TRUTH_STATES = ['TRUE', 'FALSE', 'BLOCKED'] as const;

export type LegalTruthState = (typeof LEGAL_TRUTH_STATES)[number];

export const isLegalEvidenceState = (value: unknown): value is LegalEvidenceState =>
  typeof value === 'string' && LEGAL_EVIDENCE_STATES.includes(value as LegalEvidenceState);

export const isLegalTruthState = (value: unknown): value is LegalTruthState =>
  typeof value === 'string' && LEGAL_TRUTH_STATES.includes(value as LegalTruthState);
