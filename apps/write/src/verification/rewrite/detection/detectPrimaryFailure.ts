import type { DraftAnalysis, ConstructName } from '../contracts/api';
import { REWRITE_PRIORITY_ORDER } from '../core/priorityOrder';
export function detectPrimaryFailure(analysis: DraftAnalysis): ConstructName {
  const ordered = REWRITE_PRIORITY_ORDER.flatMap(tier => [...tier.constructs]);
  let winner: ConstructName = 'ILS'; let worst = Number.POSITIVE_INFINITY;
  for (const construct of ordered) { const score = analysis.scores[construct]?.score ?? 1; if (score < worst) { worst = score; winner = construct; } }
  return winner;
}
