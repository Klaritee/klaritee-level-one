import { buildESGTrace } from '../algorithms/advanced/buildESGTrace';

export function buildAuditPacket(args: {
  score: number;
  tensor: {
    precision: number;
    situational: number;
    reader: number;
    authenticity: number;
    contextual: number;
  };
  dominantDeficit: string;
}) {
  return buildESGTrace({
    score: args.score,
    tensor: args.tensor,
    dominantDeficit: args.dominantDeficit,
  });
}
