import { ILS_ADJUSTMENT_WEIGHTS } from '../core/constants';
import { clamp01 } from '../math/clamp01';

export interface ILSFinalResult {
  ilsFinal: number;
  adjustmentMultiplier: number;
}

export const computeILSFinal = (ilsBase:number,sd:number,gc:number,cr:number): ILSFinalResult => {
  const adjustmentMultiplier = 1 + ILS_ADJUSTMENT_WEIGHTS.sd * sd + ILS_ADJUSTMENT_WEIGHTS.gc * gc + ILS_ADJUSTMENT_WEIGHTS.cr * cr;
  const ilsFinal = clamp01(ilsBase * adjustmentMultiplier);
  return { ilsFinal, adjustmentMultiplier };
};
