import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { TPInputs } from '../../contracts/inputs';
export function computeTP(inputs: TPInputs): number {
  const presence = weightedSum([{ value: inputs.transitionIndicatorPresence, weight: 0.25 },{ value: inputs.problemOpportunityFraming, weight: 0.25 },{ value: inputs.decisionPointPresence, weight: 0.25 },{ value: inputs.stakesIntroductionPresence, weight: 0.25 }]);
  const penalty = weightedSum([{ value: inputs.noTensionPenalty, weight: 0.60 },{ value: inputs.inertOpeningPenalty, weight: 0.40 }]);
  return clamp01(presence * 0.75 + (1 - penalty) * 0.25);
}
