import type { ACInputs } from '../../contracts/inputs';
export function computeAC(inputs: ACInputs): number { if (inputs.unitCount <= 0) return 0; return (inputs.ogcEnd - inputs.ogcStart) / inputs.unitCount; }
