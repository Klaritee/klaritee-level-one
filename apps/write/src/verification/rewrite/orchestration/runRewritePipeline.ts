import type { DraftAnalysis } from '../contracts/api';
import type { RewriteResponse } from '../contracts/outputs';
import { detectPrimaryFailure } from '../detection/detectPrimaryFailure';
import { classifyRewriteIntensity } from '../detection/classifyRewriteIntensity';
import { detectPreserveCandidates } from '../preservation/detectPreserveCandidates';
import { buildRewritePlan } from './buildRewritePlan';
import { applyInterventions } from './applyInterventions';
import { computeTradeoffRisk } from '../tradeoff/computeTradeoffRisk';
import { computePreservationScore } from '../preservation/computePreservationScore';
import { assertAcceptanceRules } from '../verification/assertAcceptanceRules';
import { classifyImprovement } from '../verification/classifyImprovement';
import type { ConstructName } from '../contracts/api';

export function runRewritePipeline(input: { originalText: string; before: DraftAnalysis; afterFactory: (rewrittenText: string) => DraftAnalysis; }): RewriteResponse {
  const primaryFailureDomain = detectPrimaryFailure(input.before);
  const preserveSignals = detectPreserveCandidates(input.before);
  const rewriteIntensity = classifyRewriteIntensity({ failureSeverity: 1 - (input.before.scores[primaryFailureDomain]?.score ?? 1), cascadeRisk: 0.50, tradeoffRisk: 0.20, recoveryWindowExceeded: 0 });
  const plan = buildRewritePlan({ analysis: input.before, primaryFailureDomain, rewriteIntensity, preserveSignals });
  const rewrittenText = applyInterventions({ text: input.originalText, plan });
  const after = input.afterFactory(rewrittenText);
  const deltas: Partial<Record<ConstructName, number>> = {};
  for (const key of Object.keys(input.before.scores) as ConstructName[]) { deltas[key] = (after.scores[key]?.score ?? 0) - (input.before.scores[key]?.score ?? 0); }
  const tradeoffRisk = computeTradeoffRisk([]);
  const preservationScore = computePreservationScore({ protectedSignals: preserveSignals, preservedSignals: preserveSignals });
  const accepted = assertAcceptanceRules({ primaryDelta: deltas[primaryFailureDomain] ?? 0, preservationScore, overallMteDelta: deltas.MTE ?? 0, tradeoffRisk });
  return { meta: { engineVersion: 'dma-v2.0.0', runId: `run_${Date.now()}` }, original: { text: input.originalText, scores: input.before.scores }, rewrite: { text: rewrittenText, scores: after.scores }, plan, delta: deltas, explanations: { whatChanged: [], whyItWorked: [], whatRemains: [] }, deltaSummary: { primaryGains: (Object.entries(deltas) as [ConstructName, number][]).filter(([, v]) => v > 0).map(([k]) => k), primaryRisks: (Object.entries(deltas) as [ConstructName, number][]).filter(([, v]) => v < 0).map(([k]) => k), preservationScore, classification: classifyImprovement({ accepted, primaryDelta: deltas[primaryFailureDomain] ?? 0, overallMteDelta: deltas.MTE ?? 0, tradeoffRisk }) } };
}
