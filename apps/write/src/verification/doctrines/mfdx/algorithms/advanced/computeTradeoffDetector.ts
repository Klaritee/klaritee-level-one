export function computeTradeoffDetector(input: { intentGain: number; frictionGain: number; }): number { return Math.max(0, Math.min(1, input.intentGain * input.frictionGain)); }
