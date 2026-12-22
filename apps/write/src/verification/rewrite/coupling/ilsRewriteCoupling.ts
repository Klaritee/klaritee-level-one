import type { RewriteIntervention } from '../contracts/plans';
export function ilsRewriteCoupling(reasonCodes: string[]): RewriteIntervention[] {
  const r: RewriteIntervention[] = [];
  if (reasonCodes.includes('ILS_HIGH_RELEVANCE_GAP')) r.push({ type: 'INSERT', targetZone: 'opening', purpose: 'reader_specific_relevance_opener', reasonCode: 'ILS_HIGH_RELEVANCE_GAP' });
  if (reasonCodes.includes('ILS_CONTEXT_MISSING')) r.push({ type: 'EXPAND', targetZone: 'after_opening', purpose: 'context_bridge', reasonCode: 'ILS_CONTEXT_MISSING' });
  if (reasonCodes.includes('ILS_AMBIGUOUS_ASK')) r.push({ type: 'REPLACE', targetZone: 'cta', purpose: 'concrete_next_step', reasonCode: 'ILS_AMBIGUOUS_ASK' });
  if (reasonCodes.includes('ILS_CONTEXT_RESET')) r.push({ type: 'REPLACE', targetZone: 'opening', purpose: 'continuity_reentry', reasonCode: 'ILS_CONTEXT_RESET' });
  return r;
}
