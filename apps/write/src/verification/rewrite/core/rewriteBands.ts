export const REWRITE_BANDS = [
  { key: 'LOW', min: 0, max: 0.35, label: 'Low' },
  { key: 'MODERATE', min: 0.35, max: 0.65, label: 'Moderate' },
  { key: 'HIGH', min: 0.65, max: 0.85, label: 'High' },
  { key: 'FULL_REBUILD', min: 0.85, max: 1.0, label: 'Full Rebuild' },
] as const;
