import { clamp01 } from '../math/clamp01';
import { CTS_ADJUSTMENT_WEIGHTS } from '../core/constants';

export function computeCTSFinal(
  ctsBase: number,
  adjustments: { CR: number; GC: number; SP: number }
): number {
  const multiplier =
    1 -
    adjustments.CR * CTS_ADJUSTMENT_WEIGHTS.CR -
    adjustments.GC * CTS_ADJUSTMENT_WEIGHTS.GC +
    adjustments.SP * CTS_ADJUSTMENT_WEIGHTS.SP;

  return clamp01(ctsBase * multiplier);
}
