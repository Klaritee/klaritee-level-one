/**
 * Builds the relay audit packet summarizing the full chain execution.
 */
import type { RelayHop, NormalizedBaton, BackwardTrace } from './contracts';
import type { ReplayEquivalenceResult } from './assertReplayEquivalence';
import type { BatonIntegrityResult } from './assertBatonIntegrity';
import type { TraceIntegrityResult } from './assertTraceIntegrity';

export type RelayAuditPacket = {
  doctrineCount: number;
  doctrineIds: string[];
  batonHopCount: number;
  backwardTraceLength: number;
  replayVerification: ReplayEquivalenceResult;
  batonIntegrity: BatonIntegrityResult;
  traceIntegrity: TraceIntegrityResult;
  allPassed: boolean;
};

export function buildRelayAuditPacket(
  chain: RelayHop[],
  batonLineage: NormalizedBaton[],
  backwardTrace: BackwardTrace,
  replayVerification: ReplayEquivalenceResult,
  batonIntegrity: BatonIntegrityResult,
  traceIntegrity: TraceIntegrityResult,
): RelayAuditPacket {
  return {
    doctrineCount: chain.length,
    doctrineIds: chain.map(h => h.doctrineId),
    batonHopCount: batonLineage.length,
    backwardTraceLength: backwardTrace.chain.length,
    replayVerification,
    batonIntegrity,
    traceIntegrity,
    allPassed: replayVerification.passed && batonIntegrity.passed && traceIntegrity.passed,
  };
}
