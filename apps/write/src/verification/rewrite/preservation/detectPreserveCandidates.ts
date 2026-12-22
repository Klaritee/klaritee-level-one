import type { DraftAnalysis } from '../contracts/api';
export function detectPreserveCandidates(analysis: DraftAnalysis): string[] {
  const preserve: string[] = [];
  const topConstruct = Object.entries(analysis.scores).sort((a, b) => (b[1]?.score ?? 0) - (a[1]?.score ?? 0))[0]?.[0];
  if (topConstruct) preserve.push(topConstruct);
  const topSentence = [...analysis.sentenceScores].sort((a, b) => { const sa = Object.values(a.constructScores).reduce((x, y) => x + (y ?? 0), 0); const sb = Object.values(b.constructScores).reduce((x, y) => x + (y ?? 0), 0); return sb - sa; })[0];
  if (topSentence) preserve.push(`sentence_${topSentence.index}`);
  return [...new Set(preserve)];
}
