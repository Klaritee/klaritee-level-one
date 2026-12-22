import { RTI_BASE_WEIGHTS } from '../core/constants';
import { clamp01 } from '../../../../scoring/primitives/rti/computeRTIComponents';

export const computeRTIBase = (vba: number, rr: number, ap: number, lfm: number, ar: number): number =>
  clamp01(
    RTI_BASE_WEIGHTS.VBA * vba +
    RTI_BASE_WEIGHTS.RR * rr +
    RTI_BASE_WEIGHTS.AP * ap +
    RTI_BASE_WEIGHTS.LFM * lfm +
    RTI_BASE_WEIGHTS.AR * ar
  );
