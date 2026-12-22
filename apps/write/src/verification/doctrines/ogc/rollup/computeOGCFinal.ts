import { clamp01 } from '../math/clamp01';
import { OGC_ADJUSTMENT_WEIGHTS } from '../core/constants';
export function computeOGCFinal(ogcBase: number, adjustments: { AP: number; AM: number; OF: number }): number {
  const multiplier = 1 + adjustments.AP * OGC_ADJUSTMENT_WEIGHTS.AP + adjustments.AM * OGC_ADJUSTMENT_WEIGHTS.AM + adjustments.OF * OGC_ADJUSTMENT_WEIGHTS.OF;
  return clamp01(ogcBase * multiplier);
}
