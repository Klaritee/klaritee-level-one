import type { DoctrineId } from './doctrineIds';
import type { EvidenceFamily } from './evidenceFamilies';
import type { LegalResolutionClass } from './truthResolutionClasses';

export const WITNESS_EVENT_TYPES = [
  'recognition_event',
  'context_event',
  'ask_event',
  'value_event',
  'feature_event',
  'outcome_event',
  'timing_event',
  'specificity_event',
  'generic_language_event',
  'pronoun_event',
  'reset_event',
  'target_language_event',
  'continuity_event',
  'sequence_relation_event',
  'absence_event',
  'contradiction_event',
] as const;

export type WitnessEventType = (typeof WITNESS_EVENT_TYPES)[number];

export type WitnessEvent = {
  witnessId: string;
  eventType: WitnessEventType;
  doctrineCandidates: DoctrineId[];
  variableCandidates: string[];
  sentenceIndex: number;
  paragraphIndex: number;
  zone: string;
  startOffset: number;
  endOffset: number;
  sourceText: string;
  evidenceFamily: EvidenceFamily;
  structuralRole: string;
  deterministicDerivationSource: string;
  notes: string[];
};

export const ABSENCE_QUALIFICATIONS = [
  'ABSENT_EXPECTED',
  'ABSENT_ACCEPTABLE',
  'MISALIGNED',
  'SUPPRESSED',
  'INSUFFICIENT_SCOPE',
] as const;

export type QualifiedAbsenceQualification = (typeof ABSENCE_QUALIFICATIONS)[number];

export type QualifiedAbsenceEvent = {
  absenceId: string;
  relatedDoctrine: DoctrineId;
  relatedVariable: string;
  expectedWitnessFamilies: EvidenceFamily[];
  expectedZones: string[];
  whyExpected: string;
  whatWasMissing: string;
  whatWasPresentInstead: string;
  qualification: QualifiedAbsenceQualification;
  evidenceFamily: EvidenceFamily;
  traceLinks: string[];
};

export const CONTRADICTION_TYPES = [
  'sequence_conflict',
  'continuity_conflict',
  'timing_conflict',
  'framing_conflict',
  'ask_conflict',
  'value_conflict',
  'context_conflict',
] as const;

export type ContradictionType = (typeof CONTRADICTION_TYPES)[number];

export type ContradictionEvent = {
  contradictionId: string;
  relatedDoctrine: DoctrineId;
  variableCandidates: string[];
  witnessRefs: string[];
  contradictionType: ContradictionType;
  explanation: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  resolutionImpact: LegalResolutionClass;
};
