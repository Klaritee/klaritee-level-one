import { clamp01 } from '../math/clamp01';
import { NTI_ADJUSTMENT_WEIGHTS, NTI_ESCALATORS } from '../core/constants';

export function computeNTIFinal(ntiBase: number, adjustments: { FT: number; TF: number; TS: number; TP?: number; TD?: number; }): number {
  const multiplier = 1 - adjustments.FT * NTI_ADJUSTMENT_WEIGHTS.FT - adjustments.TF * NTI_ADJUSTMENT_WEIGHTS.TF - adjustments.TS * NTI_ADJUSTMENT_WEIGHTS.TS;
  let result = clamp01(ntiBase * multiplier);
  if ((adjustments.TP ?? 1) <= 0.20) result = Math.min(result, NTI_ESCALATORS.NO_TENSION_CAP);
  if ((adjustments.TD ?? 1) <= 0.20) result = Math.min(result, NTI_ESCALATORS.WEAK_DIRECTION_CAP);
  return result;
}
