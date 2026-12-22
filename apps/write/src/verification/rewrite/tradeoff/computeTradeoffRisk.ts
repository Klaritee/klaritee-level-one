export function computeTradeoffRisk(edges: Array<{ positiveGain: number; negativeImpact: number; couplingWeight: number; }>): number {
  return edges.reduce((sum, e) => sum + (e.positiveGain * e.negativeImpact * e.couplingWeight), 0);
}
