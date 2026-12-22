/**
 * Reconstructs replay input from backward trace lineage.
 */
import type { BackwardTrace } from './contracts';

export function buildForwardReplayInput(trace: BackwardTrace): { sourceInput: string } {
  return { sourceInput: trace.sourceInput };
}
