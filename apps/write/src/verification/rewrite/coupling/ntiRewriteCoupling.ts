import type { RewriteIntervention } from '../contracts/plans';
export function ntiRewriteCoupling(reasonCodes: string[]): RewriteIntervention[] {
  const r: RewriteIntervention[] = [];
  if (reasonCodes.includes('NTI_NO_TENSION')) r.push({ type: 'INSERT', targetZone: 'middle_or_transition', purpose: 'problem_or_opportunity_sentence', reasonCode: 'NTI_NO_TENSION' });
  if (reasonCodes.includes('NTI_TENSION_UNRESOLVED')) r.push({ type: 'INSERT', targetZone: 'late_message', purpose: 'decision_or_resolution_path', reasonCode: 'NTI_TENSION_UNRESOLVED' });
  if (reasonCodes.includes('NTI_FALSE_URGENCY')) r.push({ type: 'REPLACE', targetZone: 'urgency_language', purpose: 'real_stakes_not_theatrical_pressure', reasonCode: 'NTI_FALSE_URGENCY' });
  return r;
}
