/**
 * Asserts baton integrity at every hop in the relay chain.
 */
import type { RelayHop, NormalizedBaton } from './contracts';

export type BatonIntegrityResult = {
  passed: boolean;
  hopResults: Array<{
    doctrineId: string;
    hasBaton: boolean;
    hasFields: boolean;
    hasResolutionClass: boolean;
    hasPriorBaton: boolean;
    priorBatonDoctrineId: string | null;
  }>;
  failures: string[];
};

export function assertBatonIntegrity(chain: RelayHop[], batonLineage: NormalizedBaton[]): BatonIntegrityResult {
  const failures: string[] = [];
  const hopResults = chain.map((hop, i) => {
    const hasBaton = !!hop.baton && typeof hop.baton.doctrineId === 'string';
    const hasFields = !!hop.baton && Object.keys(hop.baton.fields).length > 0;
    const hasResolutionClass = !!hop.baton && typeof hop.baton.resolutionClass === 'string' && hop.baton.resolutionClass.length > 0;
    const hasPriorBaton = i === 0 ? hop.priorBaton === null : !!hop.priorBaton;
    const priorBatonDoctrineId = hop.priorBaton?.doctrineId ?? null;

    if (!hasBaton) failures.push(`${hop.doctrineId}: missing baton`);
    if (!hasFields) failures.push(`${hop.doctrineId}: baton has no fields`);
    if (!hasResolutionClass) failures.push(`${hop.doctrineId}: baton missing resolutionClass`);
    if (i > 0 && !hasPriorBaton) failures.push(`${hop.doctrineId}: missing priorBaton from previous hop`);
    if (i > 0 && priorBatonDoctrineId !== chain[i - 1].doctrineId) {
      failures.push(`${hop.doctrineId}: priorBaton doctrineId mismatch (expected ${chain[i - 1].doctrineId}, got ${priorBatonDoctrineId})`);
    }

    return { doctrineId: hop.doctrineId, hasBaton, hasFields, hasResolutionClass, hasPriorBaton, priorBatonDoctrineId };
  });

  if (batonLineage.length !== 12) failures.push(`batonLineage length ${batonLineage.length} !== 12`);

  return { passed: failures.length === 0, hopResults, failures };
}
