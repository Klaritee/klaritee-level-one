import { RPI_PURPOSE_IMPORTANCE } from '../../core/constants';
import type { RpiPurpose } from '../../core/edgeTypes';
export function computePurposeWeight(purpose: RpiPurpose): number { return RPI_PURPOSE_IMPORTANCE[purpose]; }
