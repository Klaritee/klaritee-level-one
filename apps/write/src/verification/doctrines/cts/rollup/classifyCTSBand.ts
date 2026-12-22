import { CTS_BANDS, type CtsBand } from '../core/bands';

export function classifyCTSBand(score: number): CtsBand {
  const s = Math.max(0, Math.min(1, score));
  const match = CTS_BANDS.find((band) => s >= band.min && s <= band.max);
  if (!match) {
    throw new Error(`CTS band classification failed for score: ${s}`);
  }
  return match;
}
