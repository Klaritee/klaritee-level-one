import type { RpiVariableOutput } from '../contracts/outputs';
export function variableExplanation(variableId: RpiVariableOutput['variableId'], score: number): string {
  switch (variableId) {
    case 'RA': return `Role Accuracy score ${score.toFixed(2)} indicates whether the reader is treated as the right kind of actor.`;
    case 'CA': return `Context Alignment score ${score.toFixed(2)} indicates whether the message fits the reader's operational reality.`;
    case 'PR': return `Power Respect score ${score.toFixed(2)} indicates whether authority, responsibility, and constraints are acknowledged correctly.`;
    case 'NP': return `Non-Patronizing Tone score ${score.toFixed(2)} indicates whether the message avoids condescension and over-explaining.`;
    case 'TS': return `Target Suppression score ${score.toFixed(2)} indicates whether the reader is not treated like a generic target.`;
    case 'PCP': return `Position Cascade Probability score ${score.toFixed(2)} indicates the likelihood mispositioning degrades downstream constructs.`;
    default: return `${variableId} score ${score.toFixed(2)} has been computed as part of the positional alignment doctrine layer.`;
  }
}
