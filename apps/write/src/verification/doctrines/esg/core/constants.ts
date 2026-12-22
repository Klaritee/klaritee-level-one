// ESG numeric authority layer. All formula weights and enforcement constants live here.

export const ESG_DOCTRINE_ID = 'ESG' as const;
export const ESG_DOCTRINE_VERSION = '2026.1.0' as const;

export const ESG_CORE_WEIGHTS = {
  EP: 0.35,
  SF: 0.25,
  RMA: 0.20,
  NST: 0.20,
} as const;

export const ESG_ADJUSTMENT_WEIGHTS = {
  GE: 0.20,
  EM: 0.15,
  EI: 0.15,
} as const;

export const ESG_SCORE_MIN = 0;
export const ESG_SCORE_MAX = 1;

export const ESG_ESCALATORS = {
  GENERIC_LANGUAGE_CAP: 0.20,
  MISMATCH_CAP: 0.25,
  INFLATION_CAP: 0.20,
  HIGH_STAKES_MINIMUM: 0.55,
  CRISIS_MINIMUM: 0.65,
  TECHNICAL_DEFLATION: 0.10,
} as const;

export const ESG_IMPORTANCE_BY_PURPOSE = {
  NUDGE: 0.60,
  FOLLOW_UP: 0.80,
  PROPOSAL: 0.85,
  PRICING: 1.00,
  RESOURCE_SHARE: 0.55,
  RECONNECT: 0.90,
} as const;

export const ESG_EXPECTATION_BY_RELATIONSHIP = {
  COLD: 0.55,
  WARM: 0.70,
  ACTIVE: 0.85,
  ESTABLISHED: 1.00,
} as const;

export const ESG_REQUIREMENT_BY_TEMPERATURE = {
  COOL: 0.45,
  WARM: 0.65,
  HOT: 0.90,
} as const;
