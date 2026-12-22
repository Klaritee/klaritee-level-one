import type { TCInputs } from '../../contracts/inputs';
export function computeTC(inputs: TCInputs): number { if (inputs.unitCount <= 0) return 0; return (inputs.ntiEnd - inputs.ntiStart) / inputs.unitCount; }
