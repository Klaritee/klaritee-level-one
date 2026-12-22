import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { TDInputs } from '../../contracts/inputs';
export function computeTD(inputs: TDInputs): number {
  const presence = weightedSum([{ value: inputs.outcomeDirectionPresence, weight: 0.25 },{ value: inputs.nextStepVectorPresence, weight: 0.25 },{ value: inputs.destinationClarityPresence, weight: 0.25 },{ value: inputs.narrativeAimPresence, weight: 0.25 }]);
  const penalty = weightedSum([{ value: inputs.weakDirectionPenalty, weight: 0.55 },{ value: inputs.circularityPenalty, weight: 0.45 }]);
  return clamp01(presence * 0.72 + (1 - penalty) * 0.28);
}
