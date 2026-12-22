import { OGC_CORE_WEIGHTS } from '../core/constants';
export function computeOGCBase(scores: { OV: number; TR: number; DE: number; CF: number; PS: number; }): number {
  return scores.OV * OGC_CORE_WEIGHTS.OV + scores.TR * OGC_CORE_WEIGHTS.TR + scores.DE * OGC_CORE_WEIGHTS.DE + scores.CF * OGC_CORE_WEIGHTS.CF + scores.PS * OGC_CORE_WEIGHTS.PS;
}
