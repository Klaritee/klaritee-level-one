import { clamp01 } from '../../math/clamp01';
import type { OgcEdgeType } from '../../core/edgeTypes';
export function computeEdgeAdjustment(edgeType: OgcEdgeType | undefined, currentScore: number): number {
  switch (edgeType) { case 'NO_ASK': return clamp01(currentScore - 0.10); case 'RESOURCE_ONLY': return clamp01(currentScore - 0.08); case 'HIGH_CONTEXT': return clamp01(currentScore + 0.05); case 'NONE': default: return clamp01(currentScore); }
}
