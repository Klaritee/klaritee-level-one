import { buildOGCTrace } from '../algorithms/advanced/buildOGCTrace';
export function buildAuditPacket(args: { score: number; tensor: { outcome: number; timing: number; execution: number; consequence: number; path: number; }; dominantDeficit: string; }) {
  return buildOGCTrace({ score: args.score, tensor: args.tensor, dominantDeficit: args.dominantDeficit });
}
