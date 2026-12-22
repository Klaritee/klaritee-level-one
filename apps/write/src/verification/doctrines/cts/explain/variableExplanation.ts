import type { CtsVariableOutput } from '../contracts/outputs';

export function variableExplanation(
  variableId: CtsVariableOutput['variableId'],
  score: number
): string {
  switch (variableId) {
    case 'CC':
      return `Context Carryover score ${score.toFixed(2)} indicates how much prior state survives into the current message.`;
    case 'RM':
      return `Relational Memory score ${score.toFixed(2)} indicates whether the reader is treated as someone with prior shared history.`;
    case 'DTC':
      return `Decision Thread Carryover score ${score.toFixed(2)} indicates whether the message continues the active decision path instead of restarting it.`;
    case 'TC':
      return `Temporal Continuity score ${score.toFixed(2)} indicates how coherently the message preserves time-based positioning.`;
    case 'CR':
      return `Context Reset score ${score.toFixed(2)} indicates the degree of restart behavior in the message.`;
    case 'GC':
      return `Generic Continuity Language score ${score.toFixed(2)} indicates how much fake follow-up language replaces real carryover.`;
    case 'SP':
      return `State Progression score ${score.toFixed(2)} indicates whether the message advances shared state rather than restating it.`;
    case 'CCP':
      return `Continuity Cascade Probability score ${score.toFixed(2)} indicates how likely continuity loss spreads into downstream meaning failure.`;
    default:
      return `${variableId} score ${score.toFixed(2)} has been computed as part of the continuity doctrine layer.`;
  }
}
