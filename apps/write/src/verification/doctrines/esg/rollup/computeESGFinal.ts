import { clamp01 } from '../math/clamp01';
import { ESG_ADJUSTMENT_WEIGHTS } from '../core/constants';

export function computeESGFinal(
  esgBase: number,
  adjustments: { GE: number; EM: number; EI: number }
): number {
  const multiplier =
    1 -
    adjustments.GE * ESG_ADJUSTMENT_WEIGHTS.GE -
    adjustments.EM * ESG_ADJUSTMENT_WEIGHTS.EM -
    adjustments.EI * ESG_ADJUSTMENT_WEIGHTS.EI;

  return clamp01(esgBase * multiplier);
}
