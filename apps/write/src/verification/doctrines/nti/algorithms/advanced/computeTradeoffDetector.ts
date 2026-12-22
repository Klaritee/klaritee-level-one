import { clamp01 } from '../../math/clamp01';
export function computeTradeoffDetector(input: { pressureGain: number; falseUrgencyIncrease: number; directionGain: number; resolutionLoss: number; }): number { return clamp01((input.pressureGain * input.falseUrgencyIncrease) + (input.directionGain * input.resolutionLoss)); }
