export function computeCTSApplicability(input: { CTS: number; variancePenalty: number; }) { return Math.max(0, Math.min(1, (input.CTS * 0.80) + ((1 - input.variancePenalty) * 0.20))); }
