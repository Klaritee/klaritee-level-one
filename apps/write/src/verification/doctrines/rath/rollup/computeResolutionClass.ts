import type { RathResolutionClass } from '../contracts/outputs';
export function computeResolutionClass(rathFinal: number): RathResolutionClass { if (rathFinal > 0.75) return 'ACTIVATION'; if (rathFinal > 0.60) return 'CONSIDERATION'; if (rathFinal > 0.40) return 'ATTENTION'; return 'PASSIVE'; }
