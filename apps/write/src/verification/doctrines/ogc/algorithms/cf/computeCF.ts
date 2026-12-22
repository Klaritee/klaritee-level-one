import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { CFInputs } from '../../contracts/inputs';
export function computeCF(inputs: CFInputs): number {
  const consequencePresence = weightedSum([{ value: inputs.inactionCostPresence, weight: 0.30 },{ value: inputs.actionBenefitPresence, weight: 0.25 },{ value: inputs.consequenceSignalPresence, weight: 0.25 },{ value: inputs.subtlePressureLegitimacy, weight: 0.20 }]);
  const consequencePenalty = weightedSum([{ value: inputs.noConsequencePenalty, weight: 0.55 },{ value: inputs.detachedConsequencePenalty, weight: 0.45 }]);
  return clamp01(consequencePresence * 0.70 + (1 - consequencePenalty) * 0.30);
}
