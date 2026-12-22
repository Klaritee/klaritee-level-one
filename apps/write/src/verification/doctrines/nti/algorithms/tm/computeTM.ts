import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { TMInputs } from '../../contracts/inputs';
export function computeTM(inputs: TMInputs): number {
  const presence = weightedSum([{ value: inputs.sentenceToSentencePressureContinuity, weight: 0.30 },{ value: inputs.escalationConsistency, weight: 0.25 },{ value: inputs.forwardPressureSustainment, weight: 0.25 },{ value: inputs.transitionCarryoverPresence, weight: 0.20 }]);
  const penalty = weightedSum([{ value: inputs.momentumDropPenalty, weight: 0.55 },{ value: inputs.staticMiddlePenalty, weight: 0.45 }]);
  return clamp01(presence * 0.75 + (1 - penalty) * 0.25);
}
