// OGC numeric authority layer. All formula weights and enforcement constants live here.

export const OGC_DOCTRINE_ID = 'OGC' as const;
export const OGC_DOCTRINE_VERSION = '2026.1.0' as const;

export const OGC_CORE_WEIGHTS = {
  OV: 0.30,
  TR: 0.20,
  DE: 0.20,
  CF: 0.15,
  PS: 0.15,
} as const;

export const OGC_ADJUSTMENT_WEIGHTS = {
  AP: 0.10,
  AM: 0.10,
  OF: 0.10,
} as const;

export const OGC_SCORE_MIN = 0;
export const OGC_SCORE_MAX = 1;

export const OGC_ESCALATORS = {
  VAGUE_OUTCOME_CAP: 0.20,
  HIGH_EFFORT_PENALTY: 0.20,
  TIMING_CEILING_REDUCTION: 0.15,
  ARTIFICIAL_URGENCY_PENALTY: 0.20,
  OPTIONAL_DRIFT_PENALTY: 0.15,
} as const;

export const OGC_IMPORTANCE_BY_PURPOSE = {
  NUDGE: 0.60,
  FOLLOW_UP: 0.80,
  PROPOSAL: 0.90,
  PRICING: 1.00,
  RESOURCE: 0.40,
  RECONNECT: 0.75,
} as const;

export const OGC_REQUIRED_BY_ASK_BURDEN = {
  LOW: 0.45,
  MEDIUM: 0.60,
  HIGH: 0.70,
} as const;
