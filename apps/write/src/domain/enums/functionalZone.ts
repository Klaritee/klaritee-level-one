export const FUNCTIONAL_ZONES = [
  'OPENER',
  'CONTEXT_BRIDGE',
  'VALUE_BLOCK',
  'ASK_BLOCK',
  'CLOSE',
  'MIXED',
] as const;

export type FunctionalZone = (typeof FUNCTIONAL_ZONES)[number];
