import type { RewriteIntervention } from '../contracts/plans';
export function rpiRewriteCoupling(reasonCodes: string[]): RewriteIntervention[] {
  const r: RewriteIntervention[] = [];
  if (reasonCodes.includes('RPI_ROLE_MISIDENTIFIED')) r.push({ type: 'REPLACE', targetZone: 'role_language', purpose: 'role_aware_language', reasonCode: 'RPI_ROLE_MISIDENTIFIED' });
  if (reasonCodes.includes('RPI_CONTEXT_FLATTENED')) r.push({ type: 'EXPAND', targetZone: 'reader_context', purpose: 'situational_specificity', reasonCode: 'RPI_CONTEXT_FLATTENED' });
  if (reasonCodes.includes('RPI_TARGET_LANGUAGE_PRESENT')) r.push({ type: 'REFRAME', targetZone: 'reader_reference', purpose: 'actor_responsibility_framing', reasonCode: 'RPI_TARGET_LANGUAGE_PRESENT' });
  return r;
}
