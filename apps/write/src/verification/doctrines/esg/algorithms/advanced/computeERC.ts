import { clamp01 } from '../../math/clamp01';
import type { ERCInputs } from '../../contracts/inputs';

export function computeERC(inputs: ERCInputs): number {
  const denominator = 1 - inputs.esgEarly;
  if (denominator <= 0) return 0;
  return clamp01((inputs.esgLate - inputs.esgEarly) / denominator);
}
