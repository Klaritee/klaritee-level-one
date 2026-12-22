export const LEGAL_RESOLUTION_CLASSES = [
  'STABLE',
  'DEGRADED',
  'CONTESTED',
  'BLOCKED',
  'CRITICAL',
] as const;

export type LegalResolutionClass = (typeof LEGAL_RESOLUTION_CLASSES)[number];

export const isLegalResolutionClass = (value: unknown): value is LegalResolutionClass =>
  typeof value === 'string' && LEGAL_RESOLUTION_CLASSES.includes(value as LegalResolutionClass);
