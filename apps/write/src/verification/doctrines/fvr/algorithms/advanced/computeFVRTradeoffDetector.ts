import { clamp01 } from '../../math/clamp01';
export function computeFVRTradeoffDetector(input: { valueGain: number; frictionGain: number; uncertaintyReductionGain: number; relationalRiskGain: number; }): number { return clamp01((input.valueGain * input.frictionGain) + (input.uncertaintyReductionGain * input.relationalRiskGain)); }
