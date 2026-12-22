import { OGC_IMPORTANCE_BY_PURPOSE } from '../../core/constants';
import type { OgcPurpose } from '../../core/edgeTypes';
export function computePurposeWeight(purpose: OgcPurpose): number { return OGC_IMPORTANCE_BY_PURPOSE[purpose]; }
