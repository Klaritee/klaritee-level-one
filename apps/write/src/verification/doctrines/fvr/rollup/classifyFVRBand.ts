import { computeFvrClassification } from '../algorithms/advanced/computeFvrClassification';
import type { FvrBand } from '../core/bands';
import { FVR_BANDS } from '../core/bands';

export function classifyFVRBand(fvr: number): FvrBand {
  const classification = computeFvrClassification(fvr);
  const labelMap = { 'high efficiency': 'High Efficiency', 'acceptable': 'Acceptable', 'inefficient': 'Inefficient', 'rejection likely': 'Rejection Likely' } as const;
  const match = FVR_BANDS.find((band) => band.label === labelMap[classification]);
  if (!match) throw new Error(`Missing FVR band classification for ${classification}`);
  return match;
}
