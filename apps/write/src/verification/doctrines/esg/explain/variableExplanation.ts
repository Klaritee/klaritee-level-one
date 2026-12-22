import type { EsgVariableOutput } from '../contracts/outputs';

export function variableExplanation(
  variableId: EsgVariableOutput['variableId'],
  score: number
): string {
  switch (variableId) {
    case 'EP':
      return `Emotional Precision score ${score.toFixed(2)} indicates how specifically emotion maps to a real situation.`;
    case 'SF':
      return `Situational Fit score ${score.toFixed(2)} indicates how well tone matches context, stakes, and timing.`;
    case 'RMA':
      return `Reader Mirror Accuracy score ${score.toFixed(2)} indicates how accurately the draft reflects the reader's likely internal state.`;
    case 'NST':
      return `Non-Synthetic Tone score ${score.toFixed(2)} indicates how well the draft avoids templated emotional language.`;
    case 'GE':
      return `Generic Emotion Density score ${score.toFixed(2)} indicates how much reusable emotional filler is present.`;
    case 'EM':
      return `Emotional Mismatch score ${score.toFixed(2)} indicates how misaligned the tone is to the situation.`;
    case 'EI':
      return `Emotional Inflation score ${score.toFixed(2)} indicates how much the emotional layer exaggerates significance or enthusiasm.`;
    case 'ECP':
      return `Emotional Cascade Probability score ${score.toFixed(2)} indicates the likelihood emotional imprecision spreads into downstream construct failures.`;
    default:
      return `${variableId} score ${score.toFixed(2)} has been computed as part of the emotional precision doctrine layer.`;
  }
}
