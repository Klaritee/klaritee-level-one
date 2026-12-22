export const NTI_DOCTRINE_ID = 'NTI' as const;
export const NTI_DOCTRINE_VERSION = '2026.1.0' as const;

export const NTI_CORE_WEIGHTS = {
  TP: 0.25,
  TR: 0.25,
  TM: 0.20,
  TD: 0.15,
  RS: 0.15,
} as const;

export const NTI_ADJUSTMENT_WEIGHTS = {
  FT: 0.20,
  TF: 0.15,
  TS: 0.15,
} as const;

export const NTI_SCORE_MIN = 0;
export const NTI_SCORE_MAX = 1;

export const NTI_ESCALATORS = {
  NO_TENSION_CAP: 0.20,
  WEAK_DIRECTION_CAP: 0.45,
  FALSE_URGENCY_PENALTY: 0.18,
  UNRESOLVED_TENSION_OGC_PENALTY: 0.15,
} as const;

export const NTI_PURPOSE_IMPORTANCE = {
  NUDGE: 0.60,
  FOLLOW_UP: 0.80,
  PROPOSAL: 0.90,
  PRICING: 1.00,
  RESOURCE: 0.35,
  RECONNECT: 0.75,
} as const;

export const NTI_RELATIONSHIP_EXPECTATION = {
  COLD: 0.55,
  WARM: 0.70,
  ACTIVE: 0.85,
  ESTABLISHED: 0.95,
} as const;
