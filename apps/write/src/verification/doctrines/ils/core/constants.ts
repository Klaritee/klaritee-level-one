export const ILS_DOCTRINE_ID = 'ILS';
export const ILS_DOCTRINE_VERSION = '1.0.0';

export const ILS_BASE_WEIGHTS = {
  rg: 0.25,
  co: 0.2,
  aa: 0.2,
  vtf: 0.2,
  to: 0.15,
} as const;

export const ILS_ADJUSTMENT_WEIGHTS = {
  sd: 0.15,
  gc: 0.1,
  cr: 0.1,
} as const;

export const VARIABLE_SEVERITY_THRESHOLD = {
  low: 0.4,
  medium: 0.6,
  high: 0.75,
  severe: 0.85,
} as const;
