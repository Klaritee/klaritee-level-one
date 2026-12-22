import { clamp01 } from '../math/clamp01';
import { MTE_ESCALATORS } from '../core/constants';

export function computeMTEFinal(input: { mteBase: number; replayStability: number; escrowIntegrity: number; catalystFactor: number; weakestComponent: number; }) {
  let result = input.mteBase;
  if (input.replayStability < 1) result -= MTE_ESCALATORS.REPLAY_INSTABILITY_PENALTY;
  if (input.escrowIntegrity < 0.75) result -= MTE_ESCALATORS.ESCROW_BREAK_PENALTY;
  result += Math.min(input.catalystFactor * 0.04, MTE_ESCALATORS.CATALYST_MAX_BOOST);
  if (input.weakestComponent <= 0.10) result = Math.min(result, MTE_ESCALATORS.COMPOSITE_COLLAPSE_CAP);
  return clamp01(result);
}
