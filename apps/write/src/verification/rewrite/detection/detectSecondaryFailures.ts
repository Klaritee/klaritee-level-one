import type { DraftAnalysis, ConstructName } from '../contracts/api';
import { REWRITE_PRIORITY_ORDER } from '../core/priorityOrder';
export function detectSecondaryFailures(analysis: DraftAnalysis, primary: ConstructName): ConstructName[] {
  const ordered = REWRITE_PRIORITY_ORDER.flatMap(tier => [...tier.constructs]);
  return ordered.filter(c => c !== primary && (analysis.scores[c]?.score ?? 1) < 0.50);
}
