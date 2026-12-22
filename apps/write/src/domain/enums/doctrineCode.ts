export const DOCTRINE_CODES = [
  'ILS',
  'RTI',
  'CTS',
  'ESG',
  'OGC',
  'RPI',
  'NTI',
  'FVR',
  'MTE',
  'MFDX',
  'RATH',
  'MCI',
] as const;

export type DoctrineCode = (typeof DOCTRINE_CODES)[number];
