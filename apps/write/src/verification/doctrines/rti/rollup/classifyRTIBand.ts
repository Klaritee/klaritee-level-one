import { RTIBand } from '../contracts/outputs';
import { clamp01 } from '../../../../scoring/primitives/rti/computeRTIComponents';

const RTI_BANDS: RTIBand[] = [
  { id: 'extractive', min: 0.00, max: 0.20, label: 'Extractive' },
  { id: 'imbalanced', min: 0.20, max: 0.40, label: 'Imbalanced' },
  { id: 'neutral_exchange', min: 0.40, max: 0.60, label: 'Neutral Exchange' },
  { id: 'reciprocal', min: 0.60, max: 0.80, label: 'Reciprocal' },
  { id: 'high_reciprocity_tension', min: 0.80, max: 1.00, label: 'High Reciprocity' },
];

export const classifyRTIBandStructured = (score: number): RTIBand => {
  const s = clamp01(score);
  const lastIndex = RTI_BANDS.length - 1;
  const band = RTI_BANDS.find((candidate, index) =>
    index === lastIndex
      ? s >= candidate.min && s <= candidate.max
      : s >= candidate.min && s < candidate.max
  );
  if (!band) throw new Error(`RTI band classification failed for score: ${s}`);
  return band;
};
