import { ESG_IMPORTANCE_BY_PURPOSE } from '../../core/constants';
import type { EsgPurpose } from '../../core/edgeTypes';

export function computePurposeWeight(purpose: EsgPurpose): number {
  return ESG_IMPORTANCE_BY_PURPOSE[purpose];
}
