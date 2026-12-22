/**
 * Deterministically selects one sentence from a pool based on
 * the engine response's source input hash.
 * Same message = same sentence. Different message = different sentence.
 * This preserves the deterministic nature of the engine.
 */
export function selectSentence(pool: string[], seedHash: string): string {
  if (!pool || pool.length === 0) return '';
  if (!seedHash || seedHash.length === 0) return pool[0];
  // Take first 8 chars of hash, convert to number, mod by pool length
  const hashSlice = seedHash.slice(0, 8);
  const hashNum = parseInt(hashSlice, 16);
  const index = isNaN(hashNum) ? 0 : hashNum % pool.length;
  return pool[index];
}
