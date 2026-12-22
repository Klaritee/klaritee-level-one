import { FVR_PURPOSE_WEIGHT } from '../../core/constants';
import type { FvrPurpose } from '../../core/edgeTypes';
export function computePurposeWeight(purpose: FvrPurpose): number { return FVR_PURPOSE_WEIGHT[purpose]; }
