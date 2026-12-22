import type { MciTruthState } from '../contracts/outputs';
export function computeDoctrineTruth(mciFinal: number): MciTruthState { if (mciFinal >= 0.0) return 'TRUE'; return 'FALSE'; }
