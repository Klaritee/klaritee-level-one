import type { NtiVariableOutput } from '../contracts/outputs';
export function variableExplanation(variableId: NtiVariableOutput['variableId'], score: number): string {
  switch (variableId) {
    case 'TP': return `Tension Presence score ${score.toFixed(2)} indicates whether a meaningful transition, issue, or decision is introduced.`;
    case 'TR': return `Tension Relevance score ${score.toFixed(2)} indicates whether the tension aligns with the reader's situation.`;
    case 'TM': return `Tension Momentum score ${score.toFixed(2)} indicates whether pressure is sustained across the message structure.`;
    case 'TD': return `Tension Directionality score ${score.toFixed(2)} indicates whether the tension leads toward an outcome or next step.`;
    case 'RS': return `Resolution Structure score ${score.toFixed(2)} indicates whether tension resolves into clear action or implication.`;
    case 'TCP': return `Tension Cascade Probability score ${score.toFixed(2)} indicates how likely weak tension degrades downstream constructs.`;
    default: return `${variableId} score ${score.toFixed(2)} has been computed as part of the forward-pressure doctrine layer.`;
  }
}
