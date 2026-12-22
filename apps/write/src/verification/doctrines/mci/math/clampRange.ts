export function clampRange(value: number, min: number, max: number): number { if (Number.isNaN(value) || !Number.isFinite(value)) return 0; return Math.max(min, Math.min(max, value)); }
