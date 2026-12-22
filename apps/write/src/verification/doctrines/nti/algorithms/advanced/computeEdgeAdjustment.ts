import { clamp01 } from '../../math/clamp01';
import type { NtiEdgeType } from '../../core/edgeTypes';
export function computeEdgeAdjustment(edgeType: NtiEdgeType | undefined, currentScore: number): number { switch (edgeType) { case 'RESOURCE_ONLY': return clamp01(currentScore - 0.08); case 'STATUS_UPDATE': return clamp01(currentScore - 0.03); case 'CRISIS_MESSAGE': return clamp01(currentScore + 0.08); case 'NONE': default: return clamp01(currentScore); } }
