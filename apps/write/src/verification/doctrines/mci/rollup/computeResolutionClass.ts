import type { MciResolutionClass } from '../contracts/outputs';
export function computeResolutionClass(mciFinal: number): MciResolutionClass { if (mciFinal >= 0.20) return 'POSITIVE'; if (mciFinal >= 0.0) return 'STABLE'; if (mciFinal >= -0.20) return 'FLATTENING'; return 'COLLAPSE'; }
