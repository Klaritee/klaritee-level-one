import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { TRInputs } from '../../contracts/inputs';
export function computeTR(inputs: TRInputs): number {
  const timingPresence = weightedSum([{ value: inputs.temporalMarkerPresence, weight: 0.25 },{ value: inputs.impliedTimingRelevancePresence, weight: 0.25 },{ value: inputs.delayCostVisibility, weight: 0.25 },{ value: inputs.actionNowLegitimacy, weight: 0.25 }]);
  const timingPenalty = weightedSum([{ value: inputs.noTimingSignalPenalty, weight: 0.45 },{ value: inputs.artificialUrgencyPenalty, weight: 0.55 }]);
  return clamp01(timingPresence * 0.70 + (1 - timingPenalty) * 0.30);
}
