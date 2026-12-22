import { weightedSum } from '../../math/weightedSum';
import type { IVInputs } from '../../contracts/inputs';
export function computeIV(inputs: IVInputs): number { return weightedSum([{ value: inputs.newInformationPresence, weight: 0.30 },{ value: inputs.clarityGainPresence, weight: 0.25 },{ value: inputs.usefulSpecificityPresence, weight: 0.25 },{ value: inputs.signalDensityPresence, weight: 0.20 }]); }
