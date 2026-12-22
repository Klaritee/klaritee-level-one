export const EVIDENCE_FAMILIES = [
  'lexical',
  'structural',
  'sequence',
  'zone',
  'ratio',
  'absence',
  'mismatch',
  'contradiction',
  'suppression',
  'fragmentation',
  'carryover',
  'timing',
  'anchoring',
  'pronoun',
  'genericity',
] as const;

export type EvidenceFamily = (typeof EVIDENCE_FAMILIES)[number];
