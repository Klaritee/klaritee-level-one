export function efficiencyShiftSummary(input: { previous: number; current: number; movementType: string; }) {
  if (input.current < input.previous) return `The revision improves communication efficiency through ${input.movementType.toLowerCase().replace(/_/g, ' ')}.`;
  if (input.current > input.previous) return `The revision worsens communication efficiency through ${input.movementType.toLowerCase().replace(/_/g, ' ')}.`;
  return 'The revision preserves the prior efficiency profile without meaningful change.';
}
