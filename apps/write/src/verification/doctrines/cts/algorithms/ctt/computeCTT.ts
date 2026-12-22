import { clamp01 } from '../../math/clamp01';
import type { CTTInputs } from '../../contracts/inputs';

export function computeCTT(inputs: CTTInputs) {
  return {
    context: clamp01(inputs.CC),
    relational: clamp01(inputs.RM),
    decision: clamp01(inputs.DTC),
    temporal: clamp01(inputs.TC),
  };
}
