import { FVR_VALUE_WEIGHTS } from '../../core/constants';
export function computeValue(scores: { IV: number; RV: number; OV: number; UV: number; }): number { return scores.IV * FVR_VALUE_WEIGHTS.IV + scores.RV * FVR_VALUE_WEIGHTS.RV + scores.OV * FVR_VALUE_WEIGHTS.OV + scores.UV * FVR_VALUE_WEIGHTS.UV; }
