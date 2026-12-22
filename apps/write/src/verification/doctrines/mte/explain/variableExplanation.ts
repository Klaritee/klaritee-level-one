import type { MteVariableOutput } from '../contracts/outputs';
export function variableExplanation(variableId: MteVariableOutput['variableId'], score: number): string {
  switch (variableId) {
    case 'CLARITY': return `Clarity score ${score.toFixed(2)} indicates how much meaning survives interpretive burden.`;
    case 'RECIPROCITY': return `Reciprocity score ${score.toFixed(2)} indicates how fairly the exchange supports acceptance.`;
    case 'CONTINUITY': return `Continuity score ${score.toFixed(2)} indicates how well state survives across the message.`;
    case 'EMOTION': return `Emotion score ${score.toFixed(2)} indicates how emotionally precise the transfer remains.`;
    case 'ACTION': return `Action score ${score.toFixed(2)} indicates whether meaning bends toward movement.`;
    case 'POSITION': return `Position score ${score.toFixed(2)} indicates whether the reader is treated lawfully and accurately.`;
    case 'TENSION': return `Tension score ${score.toFixed(2)} indicates how much lawful forward pressure survives.`;
    case 'EFFICIENCY': return `Efficiency score ${score.toFixed(2)} indicates how much friction does not overpower value.`;
    case 'PING': return `Ping stability score ${score.toFixed(2)} indicates whether the chain survives backward-forward replay.`;
    case 'ESCROW': return `Escrow integrity score ${score.toFixed(2)} indicates whether baton and trace integrity survived the chain.`;
    default: return `${variableId} score ${score.toFixed(2)} has been computed as part of the transfer doctrine layer.`;
  }
}
