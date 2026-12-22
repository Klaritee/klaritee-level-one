import type { RewriteIntervention } from '../contracts/plans';
export function ogcRewriteCoupling(reasonCodes: string[]): RewriteIntervention[] {
  const r: RewriteIntervention[] = [];
  if (reasonCodes.includes('OGC_OUTCOME_MISSING')) r.push({ type: 'INSERT', targetZone: 'before_cta', purpose: 'outcome_sentence', reasonCode: 'OGC_OUTCOME_MISSING' });
  if (reasonCodes.includes('OGC_HIGH_FRICTION_ACTION')) r.push({ type: 'REDUCE_ASK', targetZone: 'cta', purpose: 'lower_action_friction', reasonCode: 'OGC_HIGH_FRICTION_ACTION' });
  if (reasonCodes.includes('OGC_OPTIONAL_ACTION')) r.push({ type: 'REPLACE', targetZone: 'cta', purpose: 'directed_low_friction_next_step', reasonCode: 'OGC_OPTIONAL_ACTION' });
  return r;
}
