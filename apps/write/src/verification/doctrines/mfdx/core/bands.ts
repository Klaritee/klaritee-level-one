export type MfdxBandKey = 'FRICTION_DOMINANT' | 'NEUTRAL' | 'MODERATE_TRANSFER' | 'STRONG_TRANSFER';
export type MfdxBand = { key: MfdxBandKey; min: number; max: number; label: string; };
export const MFDX_BANDS: MfdxBand[] = [
  { key: 'FRICTION_DOMINANT', min: -1.0, max: -0.10, label: 'Friction Dominant' },
  { key: 'NEUTRAL', min: -0.10, max: 0.10, label: 'Neutral' },
  { key: 'MODERATE_TRANSFER', min: 0.10, max: 0.40, label: 'Moderate' },
  { key: 'STRONG_TRANSFER', min: 0.40, max: 1.0, label: 'Strong Transfer' },
];
