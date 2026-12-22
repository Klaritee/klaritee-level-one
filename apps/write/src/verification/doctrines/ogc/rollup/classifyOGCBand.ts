import { OGC_BANDS, type OgcBand } from '../core/bands';

export function classifyOGCBand(score: number): OgcBand {
  const s = Math.max(0, Math.min(1, score));
  const match = OGC_BANDS.find((band) => s >= band.min && s <= band.max);
  if (!match) {
    throw new Error(`OGC band classification failed for score: ${s}`);
  }
  return match;
}
