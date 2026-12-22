import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { GEInputs } from '../../contracts/inputs';

export function computeGE(inputs: GEInputs): number {
  return clamp01(
    weightedSum([
      { value: inputs.genericPhraseDensity, weight: 0.30 },
      { value: inputs.reusableAffectDensity, weight: 0.25 },
      { value: inputs.broadPositivityDensity, weight: 0.20 },
      { value: inputs.contextFreeAppreciationDensity, weight: 0.25 },
    ])
  );
}
