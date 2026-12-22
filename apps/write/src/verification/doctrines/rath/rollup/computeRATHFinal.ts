import { applyRTICapRule } from '../algorithms/advanced/applyRTICapRule';
export function computeRATHFinal(input: { RTI: number; base: number; }) { return applyRTICapRule({ rti: input.RTI, rathBase: input.base }); }
