import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { EIInputs } from '../../contracts/inputs';

export function computeEI(inputs: EIInputs): number {
  return clamp01(
    weightedSum([
      { value: inputs.overEnthusiasmDensity, weight: 0.30 },
      { value: inputs.exaggeratedSignificanceDensity, weight: 0.25 },
      { value: inputs.inflatedUrgencyAffect, weight: 0.20 },
      { value: inputs.overstatementPenalty, weight: 0.25 },
    ])
  );
}
