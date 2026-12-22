import { ESG_BANDS, type EsgBand } from '../core/bands';

export function classifyESGBand(score: number): EsgBand {
  const s = Math.max(0, Math.min(1, score));
  const match = ESG_BANDS.find((band) => s >= band.min && s <= band.max);
  if (!match) {
    throw new Error(`ESG band classification failed for score: ${s}`);
  }
  return match;
}
