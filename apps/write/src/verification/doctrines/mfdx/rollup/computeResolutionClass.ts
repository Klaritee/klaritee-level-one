import type { MfdxResolutionClass } from '../contracts/outputs';
export function computeResolutionClass(mfdx: number): MfdxResolutionClass { if (mfdx > 0.40) return 'STRONG'; if (mfdx > 0.10) return 'MODERATE'; if (mfdx >= -0.10) return 'NEUTRAL'; return 'FRICTION_DOMINANT'; }
