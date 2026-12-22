import { clamp01 } from '../../math/clamp01';
import { normalizeRatio } from '../../math/normalizeRatio';
import type { CRWInputs } from '../../contracts/inputs';

export function computeCRW(inputs: CRWInputs): number {
  return clamp01(1 - normalizeRatio(inputs.continuityRepairLatency, inputs.acceptableRepairWindow));
}
