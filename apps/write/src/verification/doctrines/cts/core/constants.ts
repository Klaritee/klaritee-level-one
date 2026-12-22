// CTS numeric spine. This file is the formula authority layer.

export const CTS_DOCTRINE_ID = 'CTS' as const;
export const CTS_DOCTRINE_VERSION = '2026.1.0' as const;

export const CTS_CORE_WEIGHTS = {
  CC: 0.35,
  RM: 0.25,
  DTC: 0.25,
  TC: 0.15,
} as const;

export const CTS_ADJUSTMENT_WEIGHTS = {
  CR: 0.25,
  GC: 0.15,
  SP: 0.10,
} as const;

export const CTS_SCORE_MIN = 0;
export const CTS_SCORE_MAX = 1;

export const CTS_ESCALATORS = {
  RESET_PERSISTENCE: 0.10,
  THREAD_BREAK_SEVERITY: 0.10,
  DECISION_LOSS: 0.15,
  TEMPORAL_BREAK: 0.10,
  RELATIONAL_AMNESIA: 0.15,
  GENERIC_REENTRY: 0.10,
  PROGRESSION_STALL: 0.10,
  DOWNSTREAM_INSTABILITY: 0.20,
} as const;
