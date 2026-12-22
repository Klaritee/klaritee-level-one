export const MFDX_DOCTRINE_ID = 'MFDX' as const;
export const MFDX_DOCTRINE_VERSION = '2026.1.0' as const;
export const MFDX_INTENT_WEIGHTS = { RV: 0.30, OV: 0.25, RR: 0.20, AR: 0.15, TR: 0.10 } as const;
export const MFDX_FRICTION_WEIGHTS = { GE: 0.25, SF: 0.20, ILS: 0.20, EP: 0.15, TONE_ARTIFICIALITY: 0.10, CONTEXT_RESET: 0.10 } as const;
export const MFDX_SCORE_MIN = -1;
export const MFDX_SCORE_MAX = 1;
export const MFDX_ESCALATORS = { FRICTION_DOMINANT_CAP: -0.10, HEAVY_MESSAGE_PENALTY: 0.08, CONTEXT_BREAK_PENALTY: 0.06 } as const;
