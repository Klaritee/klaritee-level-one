import { clamp01 } from './clamp01';

export function normalizeFvrToEfficiency(fvr: number): number {
  if (!Number.isFinite(fvr) || Number.isNaN(fvr)) return 0;
  return clamp01(1 / (1 + fvr));
}

export function normalizeIlsToClarity(ils: number): number {
  return clamp01(1 - ils);
}
