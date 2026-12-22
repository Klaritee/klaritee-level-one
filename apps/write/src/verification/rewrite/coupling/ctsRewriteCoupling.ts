import type { RewriteIntervention } from '../contracts/plans';
export function ctsRewriteCoupling(reasonCodes: string[]): RewriteIntervention[] {
  const r: RewriteIntervention[] = [];
  if (reasonCodes.includes('CTS_CONTEXT_RESET_DETECTED')) r.push({ type: 'REPLACE', targetZone: 'opening', purpose: 'continuity_anchor', reasonCode: 'CTS_CONTEXT_RESET_DETECTED' });
  if (reasonCodes.includes('CTS_CONTEXT_MISSING')) r.push({ type: 'INSERT', targetZone: 'opening_or_second_sentence', purpose: 'prior_event_reference', reasonCode: 'CTS_CONTEXT_MISSING' });
  return r;
}
