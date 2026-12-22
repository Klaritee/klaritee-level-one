import type { DCDInputs } from '../../contracts/inputs';

export function computeDCD(inputs: DCDInputs) {
  const deficits = {
    CC: 1 - inputs.CC,
    RM: 1 - inputs.RM,
    DTC: 1 - inputs.DTC,
    TC: 1 - inputs.TC,
  } as const;

  return Object.entries(deficits).sort((a, b) => b[1] - a[1])[0][0] as keyof typeof deficits;
}
