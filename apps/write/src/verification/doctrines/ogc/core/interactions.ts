export type OgcInteraction = {
  construct: 'ILS' | 'RTI' | 'CTS' | 'ESG' | 'NTI' | 'FVR' | 'MTE';
  relationship: 'INCREASES' | 'DECREASES' | 'WEAKENS' | 'REINFORCES' | 'INVERSE';
  description: string;
};

export const OGC_INTERACTIONS: OgcInteraction[] = [
  { construct: 'ILS', relationship: 'DECREASES', description: 'High interpretive load suppresses action gravity by increasing reader labor.' },
  { construct: 'RTI', relationship: 'REINFORCES', description: 'Strong reciprocity makes action feel more legitimate and proportionate.' },
  { construct: 'CTS', relationship: 'REINFORCES', description: 'Continuity increases momentum by carrying motion forward from prior context.' },
  { construct: 'ESG', relationship: 'REINFORCES', description: 'Emotional precision increases action legitimacy and timing credibility.' },
  { construct: 'NTI', relationship: 'INCREASES', description: 'Meaningful tension feeds action gravity when paired with visible outcome.' },
  { construct: 'FVR', relationship: 'INVERSE', description: 'Higher friction-to-value reduces outcome gravity.' },
  { construct: 'MTE', relationship: 'REINFORCES', description: 'Better meaning transfer increases the likelihood that visible outcome produces motion.' },
];
