import { MTE_PURPOSE_WEIGHT } from '../../core/constants';
import type { MtePurpose } from '../../core/edgeTypes';
export function computePurposeWeight(purpose: MtePurpose): number { return MTE_PURPOSE_WEIGHT[purpose]; }
