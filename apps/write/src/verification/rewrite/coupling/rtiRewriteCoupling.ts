import type { RewriteIntervention } from '../contracts/plans';
export function rtiRewriteCoupling(reasonCodes: string[]): RewriteIntervention[] {
  const r: RewriteIntervention[] = [];
  if (reasonCodes.includes('RTI_ASK_PRECEDES_VALUE')) r.push({ type: 'REORDER', targetZone: 'ask_block', purpose: 'move_ask_after_value', reasonCode: 'RTI_ASK_PRECEDES_VALUE' });
  if (reasonCodes.includes('RTI_NO_VALUE_BEFORE_ASK')) r.push({ type: 'INSERT', targetZone: 'before_cta', purpose: 'usable_insight_before_request', reasonCode: 'RTI_NO_VALUE_BEFORE_ASK' });
  if (reasonCodes.includes('RTI_HIGH_EFFORT_ASK')) r.push({ type: 'REDUCE_ASK', targetZone: 'cta', purpose: 'lower_effort_request', reasonCode: 'RTI_HIGH_EFFORT_ASK' });
  if (reasonCodes.includes('RTI_MULTI_ASK_PENALTY')) r.push({ type: 'REMOVE', targetZone: 'secondary_cta', purpose: 'single_primary_ask', reasonCode: 'RTI_MULTI_ASK_PENALTY' });
  return r;
}
