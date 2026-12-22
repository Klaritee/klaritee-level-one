import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { RSInputs } from '../../contracts/inputs';
export function computeRS(inputs: RSInputs): number {
  const presence = weightedSum([{ value: inputs.clearResolutionPresence, weight: 0.25 },{ value: inputs.actionImplicationPresence, weight: 0.25 },{ value: inputs.closureToMotionPresence, weight: 0.25 },{ value: inputs.resolutionSpecificityPresence, weight: 0.25 }]);
  const penalty = weightedSum([{ value: inputs.unresolvedTensionPenalty, weight: 0.55 },{ value: inputs.noResolutionPenalty, weight: 0.45 }]);
  return clamp01(presence * 0.72 + (1 - penalty) * 0.28);
}
