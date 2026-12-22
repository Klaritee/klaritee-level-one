import { safeDivide } from '../math/safeDivide';
import { FVR_EPSILON } from '../core/constants';
export function computeFVRBase(friction: number, value: number): number { return safeDivide(friction, value, FVR_EPSILON); }
