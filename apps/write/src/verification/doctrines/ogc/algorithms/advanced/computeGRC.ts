import { clamp01 } from '../../math/clamp01';
import type { GRCInputs } from '../../contracts/inputs';
export function computeGRC(inputs: GRCInputs): number { const denominator = 1 - inputs.ogcEarly; if (denominator <= 0) return 0; return clamp01((inputs.ogcLate - inputs.ogcEarly) / denominator); }
