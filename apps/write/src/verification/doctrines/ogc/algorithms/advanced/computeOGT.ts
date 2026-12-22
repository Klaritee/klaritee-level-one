import { clamp01 } from '../../math/clamp01';
import type { OGTInputs } from '../../contracts/inputs';
export function computeOGT(inputs: OGTInputs) { return { outcome: clamp01(inputs.OV), timing: clamp01(inputs.TR), execution: clamp01(inputs.DE), consequence: clamp01(inputs.CF), path: clamp01(inputs.PS) }; }
