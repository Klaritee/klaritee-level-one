import type { PDVInputs } from '../../contracts/inputs';
export function computePDV(inputs: PDVInputs): number { if (inputs.unitCount <= 0) return 0; return (inputs.rpiEnd - inputs.rpiStart) / inputs.unitCount; }
