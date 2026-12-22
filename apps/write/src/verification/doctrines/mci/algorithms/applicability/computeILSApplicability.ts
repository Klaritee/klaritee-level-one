function clamp01(v: number) { return Math.max(0, Math.min(1, v)); }
export function computeILSApplicability(input: { ILS: number; startStrength: number; endStrength: number; }) { const burdenRelief = Math.max(0, input.endStrength - input.startStrength); return clamp01(((1 - input.ILS) * 0.70) + (burdenRelief * 0.30)); }
