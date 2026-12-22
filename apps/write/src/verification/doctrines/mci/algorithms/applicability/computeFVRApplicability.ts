export function computeFVRApplicability(fvr: number) { return Math.max(0, Math.min(1, 1 / (1 + fvr))); }
