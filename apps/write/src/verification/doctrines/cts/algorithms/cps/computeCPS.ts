import { normalizeRatio } from '../../math/normalizeRatio';
import type { CPSInputs } from '../../contracts/inputs';

export function computeCPS(inputs: CPSInputs): number {
  return normalizeRatio(inputs.retainedContinuitySignals, inputs.originalContinuitySignals);
}
