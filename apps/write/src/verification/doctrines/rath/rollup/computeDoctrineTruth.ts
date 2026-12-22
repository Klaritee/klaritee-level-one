import type { RathTruthState } from '../contracts/outputs';
export function computeDoctrineTruth(rathFinal: number): RathTruthState { if (rathFinal >= 0.60) return 'TRUE'; return 'FALSE'; }
