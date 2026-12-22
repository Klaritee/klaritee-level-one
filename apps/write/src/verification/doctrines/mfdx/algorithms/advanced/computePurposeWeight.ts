const MFDX_PURPOSE_WEIGHT = { NUDGE: 0.75, FOLLOW_UP: 0.85, PROPOSAL: 0.95, PRICING: 1.00, RESOURCE: 0.60, RECONNECT: 0.70 } as const;
export function computePurposeWeight(purpose: string): number { return (MFDX_PURPOSE_WEIGHT as Record<string, number>)[purpose] ?? 0.75; }
