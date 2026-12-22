import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { NPInputs } from '../../contracts/inputs';
export function computeNP(inputs: NPInputs): number {
  const presence = weightedSum([{ value: inputs.nonAssumptiveLanguagePresence, weight: 0.25 },{ value: inputs.appropriateDetailLevel, weight: 0.25 },{ value: inputs.dignifiedTonePresence, weight: 0.25 },{ value: inputs.antiPatronizingSpecificity, weight: 0.25 }]);
  const penalty = weightedSum([{ value: inputs.condescensionPenalty, weight: 0.55 },{ value: inputs.overExplainingPenalty, weight: 0.45 }]);
  return clamp01(presence * 0.75 + (1 - penalty) * 0.25);
}
