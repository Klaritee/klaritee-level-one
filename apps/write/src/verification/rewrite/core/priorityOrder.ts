export const REWRITE_PRIORITY_ORDER = [
  { tier: 1, constructs: ['ILS', 'CTS'] as const },
  { tier: 2, constructs: ['RTI', 'RPI'] as const },
  { tier: 3, constructs: ['ESG', 'NTI'] as const },
  { tier: 4, constructs: ['OGC', 'FVR'] as const },
  { tier: 5, constructs: ['MFDX', 'MTE', 'RATH', 'MCI'] as const },
] as const;
export const PRIORITY_LAWS = ['Never optimize activation before legibility.', 'Never optimize action before legitimacy.', 'Never optimize tone before structure.'] as const;
