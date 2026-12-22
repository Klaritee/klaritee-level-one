import { CTS_CORE_WEIGHTS } from '../core/constants';

export function computeCTSBase(scores: {
  CC: number;
  RM: number;
  DTC: number;
  TC: number;
}): number {
  return (
    scores.CC * CTS_CORE_WEIGHTS.CC +
    scores.RM * CTS_CORE_WEIGHTS.RM +
    scores.DTC * CTS_CORE_WEIGHTS.DTC +
    scores.TC * CTS_CORE_WEIGHTS.TC
  );
}
