export const FVR_DOCTRINE_ID = 'FVR' as const;
export const FVR_DOCTRINE_VERSION = '2026.1.0' as const;

export const FVR_FRICTION_WEIGHTS = { TF: 0.25, CF: 0.20, EF: 0.20, RF: 0.20, DF: 0.15 } as const;
export const FVR_VALUE_WEIGHTS = { IV: 0.30, RV: 0.30, OV: 0.25, UV: 0.15 } as const;

export const FVR_EPSILON = 0.000001;
export const FVR_SCORE_MIN = 0;
export const FVR_SCORE_MAX = 3.5;

export const FVR_ESCALATORS = { HIGH_FRICTION_REJECTION: 1.50, ACCEPTABLE_MAX: 1.00, HIGH_EFFICIENCY_MAX: 0.50, VIABLE_COMMUNICATION_MAX: 1.00 } as const;

export const FVR_PURPOSE_WEIGHT = { NUDGE: 0.75, FOLLOW_UP: 0.85, PROPOSAL: 0.95, PRICING: 1.00, RESOURCE: 0.60, RECONNECT: 0.70 } as const;
export const FVR_RELATIONSHIP_WEIGHT = { COLD: 0.95, WARM: 0.85, ACTIVE: 0.80, ESTABLISHED: 0.75 } as const;
