import { clamp01 } from '../../math/clamp01';
import type { EsgEdgeType } from '../../core/edgeTypes';

export function computeEdgeAdjustment(edgeType: EsgEdgeType | undefined, currentScore: number): number {
  switch (edgeType) {
    case 'SPARSE_DRAFT':
      return clamp01(currentScore + 0.05);
    case 'HIGH_CONTEXT':
      return clamp01(currentScore + 0.04);
    case 'TECHNICAL_MESSAGE':
      return clamp01(currentScore + 0.08);
    case 'CRISIS_MESSAGE':
      return clamp01(currentScore - 0.05);
    case 'NONE':
    default:
      return clamp01(currentScore);
  }
}
