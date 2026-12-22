import { NTI_BANDS, type NtiBand } from '../core/bands';
export function classifyNTIBand(score: number): NtiBand {
  const s = Math.max(0, Math.min(1, score));
  const match = NTI_BANDS.find((band) => s >= band.min && s <= band.max);
  if (!match) throw new Error(`NTI band classification failed for score: ${s}`);
  return match;
}
