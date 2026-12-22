import type { EGVInputs } from '../../contracts/inputs';

export function computeEGV(inputs: EGVInputs): number {
  if (inputs.unitCount <= 0) return 0;
  return (inputs.esgEnd - inputs.esgStart) / inputs.unitCount;
}
