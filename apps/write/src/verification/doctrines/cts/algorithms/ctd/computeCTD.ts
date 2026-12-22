import { clamp01 } from '../../math/clamp01';
import type { CTDInputs } from '../../contracts/inputs';

export function computeCTD(inputs: CTDInputs): number {
  return clamp01(inputs.introducedReset - inputs.preservedContinuity + 0.5);
}
