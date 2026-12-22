import type { DoctrineBaton } from '../core/doctrineBatonTypes';
import type { DoctrineId } from '../core/doctrineIds';
import type { LegalResolutionClass } from '../core/truthResolutionClasses';
import { buildBackwardTraceKeys } from './buildBackwardTraceKeys';

export type BuildDoctrineBatonSkeletonInput = {
  runId: string;
  doctrineId: DoctrineId;
  doctrineVersion: string;
  variableIds: string[];
  upstreamBatonRefs?: string[];
  witnessDigest: string;
  reasoningDigest: string;
  receiptDigestRefs: DoctrineBaton['receiptDigestRefs'];
  resolutionClass: LegalResolutionClass;
  emittedAt?: string;
};

export const buildDoctrineBatonSkeleton = (input: BuildDoctrineBatonSkeletonInput): DoctrineBaton => ({
  doctrineId: input.doctrineId,
  doctrineVersion: input.doctrineVersion,
  emittedAt: input.emittedAt ?? new Date().toISOString(),
  upstreamBatonRefs: input.upstreamBatonRefs ?? [],
  backwardTraceKeys: buildBackwardTraceKeys(input.runId, input.doctrineId, input.variableIds),
  witnessDigest: input.witnessDigest,
  reasoningDigest: input.reasoningDigest,
  receiptDigestRefs: input.receiptDigestRefs,
  resolutionClass: input.resolutionClass,
  payload: {
    contextResetState: 'NONE',
    timingObscurityState: 'CLEAR',
    readerContextAnchorState: 'UNANCHORED',
    carryoverExpectationState: 'ABSENT',
    qualifiedAbsenceEvents: [],
    contradictionEvents: [],
  },
});
