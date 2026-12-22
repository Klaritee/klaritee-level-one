export function computeNTIApplicability(input: { NTI: number; OGC: number; }) { return Math.max(0, Math.min(1, (input.NTI * 0.70) + ((input.NTI * input.OGC) * 0.30))); }
