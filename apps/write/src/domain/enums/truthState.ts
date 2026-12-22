export const TRUTH_STATES = [
  'TRUE',
  'FALSE',
  'BLOCKED',
] as const;

export type TruthState = (typeof TRUTH_STATES)[number];
