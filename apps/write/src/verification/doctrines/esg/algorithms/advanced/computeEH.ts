import { clamp01 } from '../../math/clamp01';
import type { EHInputs } from '../../contracts/inputs';

export function computeEH(inputs: EHInputs): number {
  return clamp01(inputs.genericOpeningTone * inputs.persistenceFactor);
}
