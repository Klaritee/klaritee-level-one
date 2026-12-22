export function classifyImprovement(input: { accepted: boolean; primaryDelta: number; overallMteDelta: number; tradeoffRisk: number; }): 'valid_improvement' | 'cosmetic_improvement' | 'unstable_improvement' | 'regression' | 'structural_recovery' {
  if (!input.accepted && input.primaryDelta < 0) return 'regression';
  if (!input.accepted && input.tradeoffRisk >= 0.30) return 'unstable_improvement';
  if (input.accepted && input.primaryDelta >= 0.12 && input.overallMteDelta >= 0.10) return 'structural_recovery';
  if (input.accepted) return 'valid_improvement';
  return 'cosmetic_improvement';
}
