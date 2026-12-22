import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { MIInputs } from '../../contracts/inputs';
export function computeMI(inputs: MIInputs): number { return clamp01(weightedSum([{ value: inputs.roleMismatch, weight: 0.30 },{ value: inputs.authorityMisread, weight: 0.25 },{ value: inputs.contextMisread, weight: 0.20 },{ value: inputs.readerPositionMismatchPenalty, weight: 0.25 }])); }
