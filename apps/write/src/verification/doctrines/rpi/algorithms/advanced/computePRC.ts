import { clamp01 } from '../../math/clamp01';
import type { PRCInputs } from '../../contracts/inputs';
export function computePRC(inputs: PRCInputs): number { const d = 1 - inputs.rpiEarly; if (d <= 0) return 0; return clamp01((inputs.rpiLate - inputs.rpiEarly) / d); }
