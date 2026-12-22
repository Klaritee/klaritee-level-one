import { ILS_BASE_WEIGHTS } from '../core/constants';
import { clamp01 } from '../math/clamp01';

export const computeILSBase = (rg:number,co:number,aa:number,vtf:number,to:number):number =>
  clamp01(
    ILS_BASE_WEIGHTS.rg * rg +
    ILS_BASE_WEIGHTS.co * co +
    ILS_BASE_WEIGHTS.aa * aa +
    ILS_BASE_WEIGHTS.vtf * vtf +
    ILS_BASE_WEIGHTS.to * to,
  );
