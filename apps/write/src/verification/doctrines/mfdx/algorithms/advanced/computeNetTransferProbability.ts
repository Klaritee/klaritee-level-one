export function computeNetTransferProbability(mfdx: number): number { return Math.max(0, Math.min(1, (mfdx + 1) / 2)); }
