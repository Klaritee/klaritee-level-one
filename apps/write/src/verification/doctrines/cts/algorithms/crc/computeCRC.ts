import { clamp01 } from '../../math/clamp01';
import type { CRCInputs } from '../../contracts/inputs';

export function computeCRC(inputs: CRCInputs): number {
  const improvement = inputs.currentCTS - inputs.priorCTS;
  const severityCompensation = 1 - inputs.resetSeverity;
  return clamp01((improvement * 0.65) + (severityCompensation * 0.35));
}
