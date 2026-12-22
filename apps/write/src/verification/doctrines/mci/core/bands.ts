export type MciBandKey = 'COLLAPSE' | 'FLATTENING' | 'STABLE' | 'POSITIVE_CURVATURE';
export type MciBand = { key: MciBandKey; min: number; max: number; label: string; };
export const MCI_BANDS: MciBand[] = [
  { key: 'COLLAPSE', min: -1.0, max: -0.20, label: 'Collapse' },
  { key: 'FLATTENING', min: -0.20, max: 0.0, label: 'Flattening' },
  { key: 'STABLE', min: 0.0, max: 0.20, label: 'Stable' },
  { key: 'POSITIVE_CURVATURE', min: 0.20, max: 1.0, label: 'Positive Curvature' },
];
