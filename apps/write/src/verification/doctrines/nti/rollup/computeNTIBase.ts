import { NTI_CORE_WEIGHTS } from '../core/constants';
export function computeNTIBase(scores: { TP: number; TR: number; TM: number; TD: number; RS: number; }): number {
  return scores.TP * NTI_CORE_WEIGHTS.TP + scores.TR * NTI_CORE_WEIGHTS.TR + scores.TM * NTI_CORE_WEIGHTS.TM + scores.TD * NTI_CORE_WEIGHTS.TD + scores.RS * NTI_CORE_WEIGHTS.RS;
}
