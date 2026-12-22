import { ESG_CORE_WEIGHTS } from '../core/constants';

export function computeESGBase(scores: {
  EP: number;
  SF: number;
  RMA: number;
  NST: number;
}): number {
  return (
    scores.EP * ESG_CORE_WEIGHTS.EP +
    scores.SF * ESG_CORE_WEIGHTS.SF +
    scores.RMA * ESG_CORE_WEIGHTS.RMA +
    scores.NST * ESG_CORE_WEIGHTS.NST
  );
}
