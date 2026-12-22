import type { DraftAnalysis, ConstructName } from '../contracts/api';
import { REWRITE_PRIORITY_ORDER } from '../core/priorityOrder';
export function rankFailureDomains(analysis: DraftAnalysis): ConstructName[] {
  const all = REWRITE_PRIORITY_ORDER.flatMap(tier => [...tier.constructs]);
  return all.filter(c => (analysis.scores[c]?.score ?? 1) < 0.60).sort((a, b) => {
    const tierA = REWRITE_PRIORITY_ORDER.findIndex(t => (t.constructs as readonly string[]).includes(a));
    const tierB = REWRITE_PRIORITY_ORDER.findIndex(t => (t.constructs as readonly string[]).includes(b));
    if (tierA !== tierB) return tierA - tierB;
    return (analysis.scores[a]?.score ?? 1) - (analysis.scores[b]?.score ?? 1);
  });
}
