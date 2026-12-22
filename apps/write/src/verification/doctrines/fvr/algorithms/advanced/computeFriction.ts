import { FVR_FRICTION_WEIGHTS } from '../../core/constants';
export function computeFriction(scores: { TF: number; CF: number; EF: number; RF: number; DF: number; }): number { return scores.TF * FVR_FRICTION_WEIGHTS.TF + scores.CF * FVR_FRICTION_WEIGHTS.CF + scores.EF * FVR_FRICTION_WEIGHTS.EF + scores.RF * FVR_FRICTION_WEIGHTS.RF + scores.DF * FVR_FRICTION_WEIGHTS.DF; }
