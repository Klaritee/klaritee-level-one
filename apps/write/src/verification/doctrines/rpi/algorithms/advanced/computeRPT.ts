import { clamp01 } from '../../math/clamp01';
import type { RPTInputs } from '../../contracts/inputs';
export function computeRPT(inputs: RPTInputs) { return { role: clamp01(inputs.RA), context: clamp01(inputs.CA), authority: clamp01(inputs.PR), tone: clamp01(inputs.NP), suppression: clamp01(inputs.TS) }; }
