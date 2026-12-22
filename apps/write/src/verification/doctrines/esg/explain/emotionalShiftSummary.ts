export function emotionalShiftSummary(input: {
  previous: number;
  current: number;
  movementType: string;
}) {
  if (input.current > input.previous) {
    return `The revision improves emotional specificity through ${input.movementType.toLowerCase().replace(/_/g, ' ')}.`;
  }
  if (input.current < input.previous) {
    return `The revision loses emotional specificity through ${input.movementType.toLowerCase().replace(/_/g, ' ')}.`;
  }
  return 'The revision preserves the prior emotional specificity profile without meaningful change.';
}
