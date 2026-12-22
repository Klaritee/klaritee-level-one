import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { TRInputs } from '../../contracts/inputs';
export function computeTR(inputs: TRInputs): number {
  const presence = weightedSum([{ value: inputs.readerSituationAlignment, weight: 0.25 },{ value: inputs.contextMatchedTension, weight: 0.25 },{ value: inputs.relevantDecisionLinkage, weight: 0.25 },{ value: inputs.readerSpecificPressureAlignment, weight: 0.25 }]);
  const penalty = weightedSum([{ value: inputs.irrelevantTensionPenalty, weight: 0.55 },{ value: inputs.genericPressurePenalty, weight: 0.45 }]);
  return clamp01(presence * 0.75 + (1 - penalty) * 0.25);
}
