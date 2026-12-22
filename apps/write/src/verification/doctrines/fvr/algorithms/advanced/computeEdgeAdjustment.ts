import type { FvrEdgeType } from '../../core/edgeTypes';
export function computeEdgeAdjustment(edgeType: FvrEdgeType | undefined, currentRatio: number): number { switch (edgeType) { case 'LOW_STAKES': return currentRatio + 0.05; case 'HIGH_COMPLEXITY': return currentRatio + 0.12; case 'HIGH_RISK_REQUEST': return currentRatio + 0.15; case 'NONE': default: return currentRatio; } }
