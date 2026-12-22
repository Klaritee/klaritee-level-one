export type NtiInteraction = { construct: 'OGC' | 'ESG' | 'RTI' | 'CTS' | 'ILS' | 'MTE' | 'RPI'; relationship: 'INCREASES' | 'DECREASES' | 'WEAKENS' | 'REINFORCES' | 'PRIMARY_CONTRIBUTOR'; description: string; };
export const NTI_INTERACTIONS: NtiInteraction[] = [
  { construct: 'OGC', relationship: 'PRIMARY_CONTRIBUTOR', description: 'Narrative tension feeds action pull by creating lawful forward pressure.' },
  { construct: 'ESG', relationship: 'REINFORCES', description: 'Emotional precision strengthens tension legitimacy.' },
  { construct: 'RTI', relationship: 'REINFORCES', description: 'Reciprocity legitimizes tension.' },
  { construct: 'CTS', relationship: 'REINFORCES', description: 'Continuity grounds tension in prior motion.' },
  { construct: 'ILS', relationship: 'DECREASES', description: 'High interpretive load suppresses tension.' },
  { construct: 'MTE', relationship: 'REINFORCES', description: 'Tension improves meaning retention.' },
  { construct: 'RPI', relationship: 'REINFORCES', description: 'Correct reader positioning stabilizes forward pressure.' },
];
