import type { DoctrineId } from './doctrineIds';
import type { LegalResolutionClass } from './truthResolutionClasses';
import type { QualifiedAbsenceEvent, ContradictionEvent } from './witnessTypes';

export type DoctrineBaton = {
  doctrineId: DoctrineId;
  doctrineVersion: string;
  emittedAt: string;
  upstreamBatonRefs: string[];
  backwardTraceKeys: string[];
  witnessDigest: string;
  reasoningDigest: string;
  receiptDigestRefs: {
    inputPrimary: string;
    outputPrimary: string;
    inputSecondary: string;
    outputSecondary: string;
  };
  resolutionClass: LegalResolutionClass;
  payload: {
    contextResetState: 'NONE' | 'DETECTED';
    timingObscurityState: 'CLEAR' | 'OBSCURED';
    readerContextAnchorState: 'ANCHORED' | 'UNANCHORED';
    carryoverExpectationState: 'PRESENT' | 'ABSENT';
    qualifiedAbsenceEvents: QualifiedAbsenceEvent[];
    contradictionEvents: ContradictionEvent[];
  };
};
