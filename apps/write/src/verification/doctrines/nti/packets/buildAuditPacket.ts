import { buildNTITrace } from '../algorithms/advanced/buildNTITrace';
export function buildAuditPacket(args: { score: number; tensor: { presence: number; relevance: number; momentum: number; direction: number; structure: number; }; dominantDeficit: string; }) { return buildNTITrace(args); }
