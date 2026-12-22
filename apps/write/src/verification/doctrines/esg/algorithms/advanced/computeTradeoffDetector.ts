import { clamp01 } from '../../math/clamp01';

export function computeTradeoffDetector(input: {
  precisionGain: number;
  warmthLoss: number;
  alignmentGain: number;
  authenticityLoss: number;
}): number {
  const tradeoffMagnitude =
    (input.precisionGain * input.warmthLoss) +
    (input.alignmentGain * input.authenticityLoss);

  return clamp01(tradeoffMagnitude);
}
