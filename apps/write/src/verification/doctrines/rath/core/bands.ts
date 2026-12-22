export type RathBandKey = 'PASSIVE' | 'ATTENTION' | 'CONSIDERATION' | 'ACTIVATION';
export type RathBand = { key: RathBandKey; min: number; max: number; label: string; };
export const RATH_BANDS: RathBand[] = [
  { key: 'PASSIVE', min: 0.0, max: 0.40, label: 'Passive' },
  { key: 'ATTENTION', min: 0.40, max: 0.60, label: 'Attention' },
  { key: 'CONSIDERATION', min: 0.60, max: 0.75, label: 'Consideration' },
  { key: 'ACTIVATION', min: 0.75, max: 1.0, label: 'Activation' },
];
