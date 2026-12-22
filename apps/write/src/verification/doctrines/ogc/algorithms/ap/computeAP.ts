import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { APInputs } from '../../contracts/inputs';
export function computeAP(inputs: APInputs): number {
  const proportionalityPresence = weightedSum([{ value: inputs.askSizeToValueFit, weight: 0.35 },{ value: inputs.burdenMatchPresence, weight: 0.30 },{ value: inputs.proportionalityLegitimacy, weight: 0.35 }]);
  return clamp01(proportionalityPresence * 0.75 + (1 - inputs.oversizedAskPenalty) * 0.25);
}
