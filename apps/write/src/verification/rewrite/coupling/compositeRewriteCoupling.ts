import type { DraftAnalysis, ConstructName } from '../contracts/api';
export function compositeRewriteCoupling(analysis: DraftAnalysis): ConstructName[] {
  const priorities: ConstructName[] = [];
  if ((analysis.scores.MTE?.score ?? 1) < 0.60) {
    const candidates: ConstructName[] = ['ILS', 'RTI', 'CTS', 'ESG', 'OGC', 'RPI', 'NTI', 'FVR'];
    const ranked = candidates.map(c => ({ c, score: analysis.scores[c]?.score ?? 1 })).sort((a, b) => a.score - b.score).slice(0, 2).map(x => x.c);
    priorities.push(...ranked);
  }
  if ((analysis.scores.MFDX?.score ?? 0) < 0) priorities.push('FVR');
  if ((analysis.scores.RATH?.score ?? 1) < 0.40) priorities.push('RTI', 'OGC', 'NTI');
  if ((analysis.scores.MCI?.score ?? 1) < 0) priorities.push('CTS', 'NTI', 'OGC');
  return [...new Set(priorities)];
}
