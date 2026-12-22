export const DOCTRINE_IDS = ['ILS', 'CTS', 'RTI', 'ESG', 'OGC', 'RPI', 'NTI', 'FVR'] as const;

export type DoctrineId = (typeof DOCTRINE_IDS)[number];

export const isDoctrineId = (value: unknown): value is DoctrineId =>
  typeof value === 'string' && DOCTRINE_IDS.includes(value as DoctrineId);
