export function tensionShiftSummary(input: { previous: number; current: number; movementType: string; }) {
  if (input.current > input.previous) return `The revision increases forward pressure through ${input.movementType.toLowerCase().replace(/_/g, ' ')}.`;
  if (input.current < input.previous) return `The revision loses forward pressure through ${input.movementType.toLowerCase().replace(/_/g, ' ')}.`;
  return 'The revision preserves the prior tension profile without meaningful change.';
}
