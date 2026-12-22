import { RPI_BANDS, type RpiBand } from '../core/bands';
export function classifyRPIBand(score: number): RpiBand {
  const s = Math.max(0, Math.min(1, score));
  const match = RPI_BANDS.find((band) => s >= band.min && s <= band.max);
  if (!match) throw new Error(`RPI band classification failed for score: ${s}`);
  return match;
}
