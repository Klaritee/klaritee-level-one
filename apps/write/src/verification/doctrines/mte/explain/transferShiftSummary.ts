export function transferShiftSummary(input: { previous: number; current: number; movementType: string }) {
  if (input.current > input.previous) return `The revision improves total meaning transfer through ${input.movementType.toLowerCase().replace(/_/g, ' ')}.`;
  if (input.current < input.previous) return `The revision weakens total meaning transfer through ${input.movementType.toLowerCase().replace(/_/g, ' ')}.`;
  return 'The revision preserves the prior transfer profile without meaningful change.';
}
