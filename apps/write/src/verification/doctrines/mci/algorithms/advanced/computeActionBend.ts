export function computeActionBend(input: { NTI: number; OGC: number; }): number { return Math.max(0, Math.min(1, input.NTI * input.OGC)); }
