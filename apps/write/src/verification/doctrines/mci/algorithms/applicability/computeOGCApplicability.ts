export function computeOGCApplicability(input: { OGC: number; endStrength: number; }) { return Math.max(0, Math.min(1, (input.OGC * 0.75) + (input.endStrength * 0.25))); }
