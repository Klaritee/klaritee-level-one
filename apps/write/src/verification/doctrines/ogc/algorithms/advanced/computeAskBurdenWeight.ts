import { OGC_REQUIRED_BY_ASK_BURDEN } from '../../core/constants';
import type { OgcAskBurden } from '../../core/edgeTypes';
export function computeAskBurdenWeight(askBurden: OgcAskBurden): number { return OGC_REQUIRED_BY_ASK_BURDEN[askBurden]; }
