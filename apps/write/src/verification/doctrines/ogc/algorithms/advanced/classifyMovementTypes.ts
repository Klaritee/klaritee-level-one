export function classifyMovementTypes(delta: number) {
  if (delta > 0.20) return 'OUTCOME_CLARITY_GAIN'; if (delta > 0.05) return 'TIMING_ALIGNMENT_GAIN'; if (delta < -0.20) return 'VAGUE_OUTCOME'; if (delta < -0.05) return 'OPTIONAL_DRIFT'; return 'STABLE';
}
