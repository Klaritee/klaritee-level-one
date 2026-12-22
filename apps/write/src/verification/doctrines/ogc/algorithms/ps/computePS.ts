import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { PSInputs } from '../../contracts/inputs';
export function computePS(inputs: PSInputs): number {
  const pathPresence = weightedSum([{ value: inputs.pathClarityPresence, weight: 0.30 },{ value: inputs.pathBrevityPresence, weight: 0.20 },{ value: inputs.lowStepCountPresence, weight: 0.20 },{ value: inputs.frictionlessTransitionPresence, weight: 0.30 }]);
  const pathPenalty = weightedSum([{ value: inputs.highEffortPenalty, weight: 0.55 },{ value: inputs.pathComplexityPenalty, weight: 0.45 }]);
  return clamp01(pathPresence * 0.75 + (1 - pathPenalty) * 0.25);
}
