import { clamp01 } from './clamp01';

export function normalizeRatio(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return clamp01(numerator / denominator);
}
