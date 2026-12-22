import type { OgcVariableOutput } from '../contracts/outputs';
export function variableExplanation(variableId: OgcVariableOutput['variableId'], score: number): string {
  switch (variableId) {
    case 'OV': return `Outcome Visibility score ${score.toFixed(2)} indicates how clearly the reader can see the gain or resolution created by action.`;
    case 'TR': return `Timing Relevance score ${score.toFixed(2)} indicates whether acting now matters relative to delay.`;
    case 'DE': return `Decision Ease score ${score.toFixed(2)} indicates how easy it is to understand and execute the next step.`;
    case 'CF': return `Consequence Framing score ${score.toFixed(2)} indicates whether action versus inaction carries meaningful consequence.`;
    case 'PS': return `Path Simplicity score ${score.toFixed(2)} indicates how frictionless the action pathway feels.`;
    case 'AP': return `Ask Proportionality score ${score.toFixed(2)} indicates whether the ask size matches the value delivered.`;
    case 'AM': return `Action Momentum score ${score.toFixed(2)} indicates whether the message carries motion forward from prior context.`;
    case 'OF': return `Outcome Fit score ${score.toFixed(2)} indicates whether the outcome aligns to the reader's actual situation.`;
    case 'GCP': return `Gravity Cascade Probability score ${score.toFixed(2)} indicates how likely weak action gravity spreads into downstream construct failure.`;
    default: return `${variableId} score ${score.toFixed(2)} has been computed as part of the action dynamics doctrine layer.`;
  }
}
