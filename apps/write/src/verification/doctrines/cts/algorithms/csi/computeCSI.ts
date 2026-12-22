import { normalizeRatio } from '../../math/normalizeRatio';
import type { CSIInputs } from '../../contracts/inputs';

export function computeCSI(inputs: CSIInputs): number {
  return normalizeRatio(inputs.orderedContinuityTransitions, inputs.totalContinuityTransitions);
}
