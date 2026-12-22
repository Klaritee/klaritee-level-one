import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { CAInputs } from '../../contracts/inputs';
export function computeCA(inputs: CAInputs): number {
  const presence = weightedSum([{ value: inputs.operationalRealityAlignment, weight: 0.30 },{ value: inputs.situationalConstraintRecognition, weight: 0.25 },{ value: inputs.domainContextSpecificity, weight: 0.20 },{ value: inputs.contextPrecisionPresence, weight: 0.25 }]);
  const penalty = weightedSum([{ value: inputs.genericCategoryPenalty, weight: 0.45 },{ value: inputs.contextFlatteningPenalty, weight: 0.55 }]);
  return clamp01(presence * 0.72 + (1 - penalty) * 0.28);
}
