export function buildOGCTrace(input: { score: number; tensor: { outcome: number; timing: number; execution: number; consequence: number; path: number; }; dominantDeficit: string; }) {
  return { score: input.score, tensor: input.tensor, dominant_deficit: input.dominantDeficit };
}
