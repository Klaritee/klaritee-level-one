export function computePreservationScore(input: { protectedSignals: string[]; preservedSignals: string[]; }): number {
  if (input.protectedSignals.length === 0) return 1;
  const kept = input.protectedSignals.filter(s => input.preservedSignals.includes(s)).length;
  return kept / input.protectedSignals.length;
}
