import { RATH_WEIGHTS } from '../core/constants';
export function computeRATHBase(input: { RTI: number; OGC: number; CTS: number; ESG: number; RPI: number; NTI: number; }) { return input.RTI * RATH_WEIGHTS.RTI + input.OGC * RATH_WEIGHTS.OGC + input.CTS * RATH_WEIGHTS.CTS + input.ESG * RATH_WEIGHTS.ESG + input.RPI * RATH_WEIGHTS.RPI + input.NTI * RATH_WEIGHTS.NTI; }
