import { clamp01 } from '../../math/clamp01';
import { weightedSum } from '../../math/weightedSum';
import type { TCPInputs } from '../../contracts/inputs';
export function computeTCP(inputs: TCPInputs): number { return clamp01(weightedSum([{ value: inputs.presenceDeficit, weight: 0.25 },{ value: inputs.relevanceDeficit, weight: 0.25 },{ value: inputs.momentumDeficit, weight: 0.20 },{ value: inputs.directionDeficit, weight: 0.15 },{ value: inputs.structureDeficit, weight: 0.15 }])); }
