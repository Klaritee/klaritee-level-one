export function classifyMovementTypes(delta: number) {
  if (delta > 0.20) return 'PRECISION_GAIN';
  if (delta > 0.05) return 'ALIGNMENT_GAIN';
  if (delta < -0.20) return 'GENERIC_DRIFT';
  if (delta < -0.05) return 'EMOTIONAL_FLATTENING';
  return 'STABLE';
}
