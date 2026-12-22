import type { RewriteIntervention } from '../contracts/plans';
export function fvrRewriteCoupling(input: { highTimeFriction: boolean; highCognitiveFriction: boolean; highDecisionFriction: boolean; lowRelevanceValue: boolean; lowOutcomeValue: boolean; }): RewriteIntervention[] {
  const r: RewriteIntervention[] = [];
  if (input.highTimeFriction) r.push({ type: 'REDUCE_ASK', targetZone: 'request', purpose: 'reduce_time_demand', reasonCode: 'FVR_HIGH_TIME_FRICTION' });
  if (input.highCognitiveFriction) r.push({ type: 'COMPRESS', targetZone: 'dense_or_ambiguous_block', purpose: 'reduce_interpretation_burden', reasonCode: 'FVR_HIGH_COGNITIVE_FRICTION' });
  if (input.highDecisionFriction) r.push({ type: 'REPLACE', targetZone: 'cta', purpose: 'make_next_step_binary_or_obvious', reasonCode: 'FVR_HIGH_DECISION_FRICTION' });
  if (input.lowRelevanceValue) r.push({ type: 'INSERT', targetZone: 'value_block', purpose: 'reader_fit_value', reasonCode: 'FVR_LOW_RELEVANCE_VALUE' });
  if (input.lowOutcomeValue) r.push({ type: 'INSERT', targetZone: 'before_cta', purpose: 'clarify_concrete_improvement', reasonCode: 'FVR_LOW_OUTCOME_VALUE' });
  return r;
}
