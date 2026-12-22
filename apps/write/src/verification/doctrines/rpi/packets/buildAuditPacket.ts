import { buildRPITrace } from '../algorithms/advanced/buildRPITrace';
export function buildAuditPacket(args: { score: number; tensor: { role: number; context: number; authority: number; tone: number; suppression: number; }; dominantDeficit: string; }) { return buildRPITrace(args); }
