export type EsgInteraction = {
  construct: 'ILS' | 'RTI' | 'CTS' | 'RPI' | 'NTI' | 'MTE' | 'OGC';
  relationship: 'INCREASES' | 'DECREASES' | 'WEAKENS' | 'REINFORCES' | 'PRIMARY_CONTRIBUTOR';
  description: string;
};

export const ESG_INTERACTIONS: EsgInteraction[] = [
  { construct: 'ILS', relationship: 'INCREASES', description: 'Low ESG increases interpretive burden by replacing meaning with generic affect.' },
  { construct: 'RTI', relationship: 'REINFORCES', description: 'High ESG strengthens reciprocity by making emotional language reader-relevant.' },
  { construct: 'CTS', relationship: 'PRIMARY_CONTRIBUTOR', description: 'Continuity often supplies the real context that allows emotional precision.' },
  { construct: 'RPI', relationship: 'REINFORCES', description: 'High ESG reinforces reader respect by mirroring the reader\'s state accurately.' },
  { construct: 'NTI', relationship: 'REINFORCES', description: 'Emotionally specific framing strengthens meaningful tension.' },
  { construct: 'MTE', relationship: 'INCREASES', description: 'Emotion tied to reality improves meaning absorption.' },
  { construct: 'OGC', relationship: 'REINFORCES', description: 'Accurate emotional fit strengthens action pull when stakes are real.' },
];
