import type { ConstructName } from '../contracts/api';
import type { RewriteIntensity } from '../contracts/plans';
export type DetectionPacket = { primaryFailureDomain: ConstructName; primaryFailureAxis: string; secondaryFailureDomains: ConstructName[]; sentenceTargets: number[]; rewriteIntensity: RewriteIntensity; preserveSignals: string[]; riskFlags: string[]; };
export function buildDetectionPacket(input: DetectionPacket): DetectionPacket { return input; }
