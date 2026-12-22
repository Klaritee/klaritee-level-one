/**
 * Asserts that a replay result is byte-identical to the original under canonical serialization.
 */
import type { RelayHop, NormalizedBaton } from './contracts';

export type ReplayEquivalenceResult = {
  passed: boolean;
  details: string;
};

export function assertReplayEquivalence(
  originalChain: RelayHop[],
  originalBatonLineage: NormalizedBaton[],
  replayChain: RelayHop[],
  replayBatonLineage: NormalizedBaton[],
): ReplayEquivalenceResult {
  const originalCanonical = JSON.stringify({ chain: originalChain.map(h => h.result), batonLineage: originalBatonLineage });
  const replayCanonical = JSON.stringify({ chain: replayChain.map(h => h.result), batonLineage: replayBatonLineage });

  if (originalCanonical === replayCanonical) {
    return { passed: true, details: 'Replay matches original. Deterministic.' };
  }

  // Find first mismatch location
  for (let i = 0; i < Math.max(originalCanonical.length, replayCanonical.length); i++) {
    if (originalCanonical[i] !== replayCanonical[i]) {
      return {
        passed: false,
        details: `REPLAY MISMATCH at character ${i}. Original: "${originalCanonical.substring(i, i + 50)}" vs Replay: "${replayCanonical.substring(i, i + 50)}"`,
      };
    }
  }

  return { passed: false, details: 'REPLAY MISMATCH: length difference.' };
}
