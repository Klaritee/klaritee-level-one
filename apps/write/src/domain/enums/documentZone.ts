export const DOCUMENT_ZONES = [
  'OPENING',
  'MIDDLE',
  'CLOSING',
] as const;

export type DocumentZone = (typeof DOCUMENT_ZONES)[number];
