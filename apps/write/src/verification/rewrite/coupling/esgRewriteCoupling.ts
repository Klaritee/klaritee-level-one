import type { RewriteIntervention } from '../contracts/plans';
export function esgRewriteCoupling(reasonCodes: string[]): RewriteIntervention[] {
  const r: RewriteIntervention[] = [];
  if (reasonCodes.includes('ESG_GENERIC_LANGUAGE')) r.push({ type: 'REPLACE', targetZone: 'generic_emotional_phrase', purpose: 'context_linked_emotional_statement', reasonCode: 'ESG_GENERIC_LANGUAGE' });
  if (reasonCodes.includes('ESG_SYNTHETIC_TONE')) r.push({ type: 'REMOVE', targetZone: 'polished_filler', purpose: 'remove_emotional_perfume', reasonCode: 'ESG_SYNTHETIC_TONE' });
  return r;
}
