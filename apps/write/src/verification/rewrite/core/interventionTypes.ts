export const INTERVENTION_TYPES = ['INSERT', 'REPLACE', 'REORDER', 'COMPRESS', 'EXPAND', 'REFRAME', 'REDUCE_ASK', 'SPLIT', 'REMOVE', 'DELAY_ASK'] as const;
export type InterventionType = typeof INTERVENTION_TYPES[number];
