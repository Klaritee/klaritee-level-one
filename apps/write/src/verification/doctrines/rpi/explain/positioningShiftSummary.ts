export function positioningShiftSummary(input: { previous: number; current: number; movementType: string; }) {
  if (input.current > input.previous) return `The revision improves reader treatment through ${input.movementType.toLowerCase().replace(/_/g, ' ')}.`;
  if (input.current < input.previous) return `The revision weakens reader treatment through ${input.movementType.toLowerCase().replace(/_/g, ' ')}.`;
  return 'The revision preserves the prior positioning profile without meaningful change.';
}
