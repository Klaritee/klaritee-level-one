export const RPI_DOCTRINE_ID = 'RPI' as const;
export const RPI_DOCTRINE_VERSION = '2026.1.0' as const;

export const RPI_CORE_WEIGHTS = {
  RA: 0.30,
  CA: 0.25,
  PR: 0.20,
  NP: 0.15,
  TS: 0.10,
} as const;

export const RPI_ADJUSTMENT_WEIGHTS = {
  SF: 0.20,
  FL: 0.20,
  MI: 0.15,
} as const;

export const RPI_SCORE_MIN = 0;
export const RPI_SCORE_MAX = 1;

export const RPI_ESCALATORS = {
  ROLE_MISIDENTIFICATION_CAP: 0.45,
  CONDESCENSION_PENALTY: 0.20,
  TARGET_LANGUAGE_PENALTY: 0.18,
  AUTHORITY_MISMATCH_PENALTY: 0.18,
} as const;

export const RPI_RELATIONSHIP_REQUIREMENT = {
  COLD: 0.70,
  WARM: 0.72,
  ACTIVE: 0.80,
  ESTABLISHED: 0.90,
} as const;

export const RPI_PURPOSE_IMPORTANCE = {
  INTRO: 0.90,
  FOLLOW_UP: 0.80,
  PROPOSAL: 0.82,
  PRICING: 1.00,
  NUDGE: 0.60,
} as const;
