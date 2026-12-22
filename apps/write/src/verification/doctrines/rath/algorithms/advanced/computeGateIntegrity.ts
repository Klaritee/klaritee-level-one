export function computeGateIntegrity(input: { rti: number; capped: boolean; }): number { if (input.capped) return Math.max(0, Math.min(1, input.rti)); return 1; }
