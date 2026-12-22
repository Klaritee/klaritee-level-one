export function buildESGTrace(input: {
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
  return {
    score: input.score,
    tensor: input.tensor,
    dominant_deficit: input.dominantDeficit,
  };
}
