import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { OFInputs } from '../../contracts/inputs';
export function computeOF(inputs: OFInputs): number {
  const fitPresence = weightedSum([{ value: inputs.outcomeToSituationFit, weight: 0.35 },{ value: inputs.readerNeedAlignment, weight: 0.35 },{ value: inputs.contextSpecificBenefitFit, weight: 0.30 }]);
  return clamp01(fitPresence * 0.75 + (1 - inputs.misfitPenalty) * 0.25);
}
