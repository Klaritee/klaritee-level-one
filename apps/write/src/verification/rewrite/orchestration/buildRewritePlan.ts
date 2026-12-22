import type { DraftAnalysis, ConstructName } from '../contracts/api';
import type { RewritePlan, RewriteIntensity } from '../contracts/plans';
import { detectSecondaryFailures } from '../detection/detectSecondaryFailures';
import { selectInterventionSet } from '../interventions/selectInterventionSet';

export function buildRewritePlan(input: { analysis: DraftAnalysis; primaryFailureDomain: ConstructName; rewriteIntensity: RewriteIntensity; preserveSignals: string[]; }): RewritePlan {
  const secondary = detectSecondaryFailures(input.analysis, input.primaryFailureDomain);
  const domains = [input.primaryFailureDomain, ...secondary.slice(0, 3)];
  const interventions = selectInterventionSet(domains, input.analysis);
  return { primaryFailureDomain: input.primaryFailureDomain, primaryFailureAxis: input.analysis.scores[input.primaryFailureDomain]?.dominantAxis ?? 'general', secondaryDomains: secondary, sentenceTargets: [], rewriteIntensity: input.rewriteIntensity, preserveSignals: input.preserveSignals, riskFlags: [], interventions, preserve: input.preserveSignals, tradeoffRisks: [], expectedDeltas: {} };
}
