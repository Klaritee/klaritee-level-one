import type { MfdxTruthState } from '../contracts/outputs';
export function computeDoctrineTruth(intentDensity: number, meaningFriction: number): MfdxTruthState { if (intentDensity > meaningFriction + 0.10) return 'TRUE'; return 'FALSE'; }
