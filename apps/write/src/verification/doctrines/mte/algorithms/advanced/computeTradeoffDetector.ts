import { clamp01 } from '../../math/clamp01';
export function computeTradeoffDetector(input: { actionGain: number; continuityLoss: number; tensionGain: number; efficiencyLoss: number; }) { return clamp01((input.actionGain * input.continuityLoss) + (input.tensionGain * input.efficiencyLoss)); }
