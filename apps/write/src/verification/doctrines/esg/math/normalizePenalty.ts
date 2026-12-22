import { clamp01 } from './clamp01';

export function normalizePenalty(raw: number, maxPenalty = 1): number {
  if (maxPenalty <= 0) return clamp01(raw);
  return clamp01(raw / maxPenalty);
}
