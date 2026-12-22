import { clamp01 } from '../../math/clamp01';
import type { MteEdgeType } from '../../core/edgeTypes';
export function computeEdgeAdjustment(edgeType: MteEdgeType | undefined, currentScore: number) { switch (edgeType) { case 'REPLAY_STRESS': return clamp01(currentScore - 0.03); case 'CHAIN_RECOVERY': return clamp01(currentScore + 0.03); case 'HIGH_DRIFT': return clamp01(currentScore - 0.05); case 'NONE': default: return clamp01(currentScore); } }
