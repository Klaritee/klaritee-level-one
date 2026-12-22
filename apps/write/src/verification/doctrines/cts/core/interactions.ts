// CTS interactions affect downstream relational and progression constructs.

export type CtsInteraction = {
  construct: 'ESG' | 'OGC' | 'RPI' | 'NTI' | 'MTE' | 'RATH' | 'ILS' | 'RTI';
  relationship: 'INCREASES' | 'DECREASES' | 'WEAKENS' | 'PRIMARY_CONTRIBUTOR' | 'INVERSE';
  description: string;
};

export const CTS_INTERACTIONS: CtsInteraction[] = [
  { construct: 'ESG', relationship: 'DECREASES', description: 'Weak continuity reduces perceived specificity transfer.' },
  { construct: 'OGC', relationship: 'WEAKENS', description: 'Broken continuity weakens action gravity by resetting momentum.' },
  { construct: 'RPI', relationship: 'DECREASES', description: 'Continuity failure lowers reader-positioning integrity.' },
  { construct: 'NTI', relationship: 'DECREASES', description: 'Narrative tension coherence falls when thread state resets.' },
  { construct: 'MTE', relationship: 'PRIMARY_CONTRIBUTOR', description: 'CTS strongly governs whether meaning survives across turns.' },
  { construct: 'RATH', relationship: 'WEAKENS', description: 'Continuity breaks make action activation feel unearned or mistimed.' },
  { construct: 'ILS', relationship: 'INVERSE', description: 'Low ILS helps CTS when context is preserved cleanly.' },
  { construct: 'RTI', relationship: 'INCREASES', description: 'Healthy reciprocity improves continuity reception in follow-up motion.' },
];
