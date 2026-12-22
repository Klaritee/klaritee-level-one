export function actionShiftSummary(input: { previous: number; current: number; movementType: string; }) {
  if (input.current > input.previous) return `The revision strengthens action pull through ${input.movementType.toLowerCase().replace(/_/g, ' ')}.`;
  if (input.current < input.previous) return `The revision weakens action pull through ${input.movementType.toLowerCase().replace(/_/g, ' ')}.`;
  return 'The revision preserves the prior action-gravity profile without meaningful change.';
}
