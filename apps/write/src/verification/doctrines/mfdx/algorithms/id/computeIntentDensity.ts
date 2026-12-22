import { MFDX_INTENT_WEIGHTS } from '../../core/constants';
export function computeIntentDensity(input: { RV: number; OV: number; RR: number; AR: number; TR: number; }): number { return input.RV * MFDX_INTENT_WEIGHTS.RV + input.OV * MFDX_INTENT_WEIGHTS.OV + input.RR * MFDX_INTENT_WEIGHTS.RR + input.AR * MFDX_INTENT_WEIGHTS.AR + input.TR * MFDX_INTENT_WEIGHTS.TR; }
