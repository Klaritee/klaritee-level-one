import { normalizeIlsToClarity } from '../../math/safeComposite';
export function computeClarity(ils: number): number { return normalizeIlsToClarity(ils); }
