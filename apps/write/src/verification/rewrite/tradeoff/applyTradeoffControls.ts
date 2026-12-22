export function applyTradeoffControls(input: { tradeoffRisk: number; interventions: string[]; }) {
  if (input.tradeoffRisk < 0.30) return input.interventions;
  const order = ['REORDER', 'REPLACE', 'REDUCE_ASK', 'COMPRESS', 'INSERT', 'EXPAND', 'REFRAME', 'SPLIT', 'REMOVE', 'DELAY_ASK'];
  return [...input.interventions].sort((a, b) => order.indexOf(a) - order.indexOf(b));
}
