import { NTI_PURPOSE_IMPORTANCE } from '../../core/constants';
import type { NtiPurpose } from '../../core/edgeTypes';
export function computePurposeWeight(purpose: NtiPurpose): number { return NTI_PURPOSE_IMPORTANCE[purpose]; }
