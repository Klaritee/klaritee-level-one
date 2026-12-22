import type { FvrResolutionClass } from '../contracts/outputs';
export function computeResolutionClass(fvr: number): FvrResolutionClass { if (fvr < 0.50) return 'HIGH_EFFICIENCY'; if (fvr <= 1.00) return 'ACCEPTABLE'; if (fvr <= 1.50) return 'INEFFICIENT'; return 'REJECTION_LIKELY'; }
