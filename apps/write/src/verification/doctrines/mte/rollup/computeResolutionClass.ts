import type { MteResolutionClass } from '../contracts/outputs';
export function computeResolutionClass(mteFinal: number): MteResolutionClass { if (mteFinal > 0.80) return 'HIGH_INTEGRITY'; if (mteFinal >= 0.60) return 'STABLE'; if (mteFinal >= 0.40) return 'DEGRADED'; return 'FAILURE'; }
