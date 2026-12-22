import { MTE_BANDS, type MteBand } from '../core/bands';
import { clamp01 } from '../math/clamp01';
export function classifyMTEBand(score: number): MteBand {
  const safe = clamp01(score);
  const match = MTE_BANDS.find((band) => safe >= band.min && safe <= band.max);
  if (!match) throw new Error(`Unable to classify MTE band for score ${safe}`);
  return match;
}
