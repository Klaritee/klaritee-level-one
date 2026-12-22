import { clamp01 } from '../../math/clamp01';
import type { RpiEdgeType } from '../../core/edgeTypes';
export function computeEdgeAdjustment(edgeType: RpiEdgeType | undefined, currentScore: number): number { switch (edgeType) { case 'INSIDER_COMMUNICATION': return clamp01(currentScore + 0.04); case 'HIERARCHICAL_MESSAGING': return clamp01(currentScore - 0.03); case 'TECHNICAL_MESSAGE': return clamp01(currentScore + 0.03); case 'EXECUTIVE_BRIEF': return clamp01(currentScore + 0.05); case 'NONE': default: return clamp01(currentScore); } }
