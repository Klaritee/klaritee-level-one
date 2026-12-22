import { clamp01 } from '../../math/clamp01';
export function computeTradeoffDetector(input: { clarityGain: number; frictionIncrease: number; timingGain: number; optionalityIncrease: number; }): number {
  const tradeoffMagnitude = (input.clarityGain * input.frictionIncrease) + (input.timingGain * input.optionalityIncrease);
  return clamp01(tradeoffMagnitude);
}
