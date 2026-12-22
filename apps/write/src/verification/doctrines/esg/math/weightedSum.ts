export function weightedSum(values: Array<{ value: number; weight: number }>): number {
  return values.reduce((sum, entry) => sum + entry.value * entry.weight, 0);
}
