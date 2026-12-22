export type FvrInteraction = { construct: 'RTI' | 'OGC' | 'MTE' | 'RATH' | 'NTI' | 'ILS'; relationship: 'INCREASES' | 'DECREASES' | 'WEAKENS' | 'REINFORCES' | 'INVERSE'; description: string; };
export const FVR_INTERACTIONS: FvrInteraction[] = [
  { construct: 'RTI', relationship: 'INVERSE', description: 'Higher FVR weakens reciprocity activation because cost exceeds value.' },
  { construct: 'OGC', relationship: 'INVERSE', description: 'Higher FVR suppresses action pull.' },
  { construct: 'MTE', relationship: 'REINFORCES', description: 'Lower FVR improves total meaning transfer efficiency.' },
  { construct: 'RATH', relationship: 'REINFORCES', description: 'Lower FVR increases activation likelihood.' },
  { construct: 'NTI', relationship: 'REINFORCES', description: 'Strong tension still fails if friction outweighs value.' },
  { construct: 'ILS', relationship: 'INCREASES', description: 'Interpretive burden directly increases cognitive friction.' },
];
