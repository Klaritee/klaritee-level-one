import { normalizeFvrToEfficiency } from '../../math/safeComposite';
export function computeEfficiency(fvr: number): number { return normalizeFvrToEfficiency(fvr); }
