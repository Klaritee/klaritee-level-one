/**
 * Builds backward trace from the completed relay chain.
 * Traces from OGC final state back through ESG, CTS, RTI, to ILS source.
 */
import type { RelayHop, BackwardTrace } from './contracts';

export function buildBackwardTrace(chain: RelayHop[], sourceInput: string): BackwardTrace {
  return {
    chain: chain.map(hop => ({
      doctrineId: hop.doctrineId,
      scores: hop.result.scores,
      band: hop.result.band,
      doctrineTruthState: hop.result.doctrineTruthState,
      resolutionClass: hop.result.resolutionClass,
      reasonCodes: hop.result.doctrineReasonCodes,
      batonFields: hop.baton.fields,
    })).reverse(),
    sourceInput,
  };
}
