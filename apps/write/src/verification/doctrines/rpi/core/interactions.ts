export type RpiInteraction = { construct: 'RTI' | 'ESG' | 'CTS' | 'ILS' | 'OGC' | 'MTE' | 'NTI'; relationship: 'INCREASES' | 'DECREASES' | 'WEAKENS' | 'REINFORCES' | 'PRIMARY_CONTRIBUTOR'; description: string; };
export const RPI_INTERACTIONS: RpiInteraction[] = [
  { construct: 'RTI', relationship: 'REINFORCES', description: 'Accurate reader positioning strengthens reciprocity legitimacy.' },
  { construct: 'ESG', relationship: 'REINFORCES', description: 'Emotional precision supports proper reader treatment.' },
  { construct: 'CTS', relationship: 'REINFORCES', description: 'Continuity preserves role and context accuracy.' },
  { construct: 'ILS', relationship: 'INCREASES', description: 'Mispositioning raises interpretive burden.' },
  { construct: 'OGC', relationship: 'REINFORCES', description: 'Proper positioning strengthens action pull.' },
  { construct: 'MTE', relationship: 'REINFORCES', description: 'Positioning affects meaning acceptance.' },
  { construct: 'NTI', relationship: 'REINFORCES', description: 'Correct positioning stabilizes tension legitimacy.' },
];
