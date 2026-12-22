import { clamp01 } from '../math/clamp01';
import { RPI_ADJUSTMENT_WEIGHTS, RPI_ESCALATORS } from '../core/constants';

export function computeRPIFinal(rpiBase: number, adjustments: { SF: number; FL: number; MI: number }): number {
  const multiplier = 1 - adjustments.SF * RPI_ADJUSTMENT_WEIGHTS.SF - adjustments.FL * RPI_ADJUSTMENT_WEIGHTS.FL - adjustments.MI * RPI_ADJUSTMENT_WEIGHTS.MI;
  let result = clamp01(rpiBase * multiplier);
  if (adjustments.MI >= 0.75) result = Math.min(result, RPI_ESCALATORS.ROLE_MISIDENTIFICATION_CAP);
  return result;
}
