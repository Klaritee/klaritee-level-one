import { ILS_BANDS } from '../core/bands';
import { clamp01 } from '../math/clamp01';

export const classifyILSBand = (score:number) => {
  const normalizedScore = clamp01(score);
  const lastIndex = ILS_BANDS.length - 1;
  const band = ILS_BANDS.find((candidate, index) => (
    index === lastIndex
      ? normalizedScore >= candidate.min && normalizedScore <= candidate.max
      : normalizedScore >= candidate.min && normalizedScore < candidate.max
  ));

  if (!band) {
    throw new Error(`ILS band classification failed for score: ${normalizedScore}`);
  }
  return band;
};
