import { normalizeRatio } from '../../math/normalizeRatio';
import type { CGEInputs } from '../../contracts/inputs';

export function computeCGE(inputs: CGEInputs): number {
  return normalizeRatio(inputs.deltaCTS, inputs.editVolume);
}
