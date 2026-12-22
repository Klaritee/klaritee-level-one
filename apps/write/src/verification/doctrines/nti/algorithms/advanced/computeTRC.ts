import { clamp01 } from '../../math/clamp01';
import type { TRCInputs } from '../../contracts/inputs';
export function computeTRC(inputs: TRCInputs): number { const d = 1 - inputs.ntiEarly; if (d <= 0) return 0; return clamp01((inputs.ntiLate - inputs.ntiEarly) / d); }
