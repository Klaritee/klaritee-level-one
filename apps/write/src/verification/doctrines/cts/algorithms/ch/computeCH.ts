import { clamp01 } from '../../math/clamp01';
import type { CHInputs } from '../../contracts/inputs';

export function computeCH(inputs: CHInputs): number {
  return clamp01(inputs.resetSignal * inputs.persistenceFactor);
}
