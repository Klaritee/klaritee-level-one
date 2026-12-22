import type { CDVInputs } from '../../contracts/inputs';

export function computeCDV(inputs: CDVInputs): number {
  if (inputs.unitCount <= 0) return 0;
  return (inputs.ctsEnd - inputs.ctsStart) / inputs.unitCount;
}
