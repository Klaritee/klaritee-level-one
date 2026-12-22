import { clamp01 } from '../../math/clamp01';
export function computeTradeoffDetector(input: { roleGain: number; toneLoss: number; contextGain: number; authorityLoss: number; }): number { return clamp01((input.roleGain * input.toneLoss) + (input.contextGain * input.authorityLoss)); }
