export function computeDragCoefficient(friction: number, intent: number): number { if (intent <= 0) return 1; return Math.max(0, Math.min(1, friction / intent)); }
