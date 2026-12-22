/**
 * Normalizes baton extraction across all doctrine families.
 * ILS/RTI: baton is inside doctrinePacket.baton
 * CTS/ESG/OGC: baton is at result.baton (top level)
 */
import type { DoctrineId, NormalizedBaton } from './contracts';

export function normalizeBaton(doctrineId: DoctrineId, raw: Record<string, unknown>): NormalizedBaton {
  let baton: Record<string, unknown>;

  if (doctrineId === 'ILS' || doctrineId === 'RTI') {
    const packet = raw.doctrinePacket as Record<string, unknown>;
    baton = packet.baton as Record<string, unknown>;
  } else {
    baton = raw.baton as Record<string, unknown>;
  }

  const { doctrineId: _id, doctrineVersion: _v, doctrineReasonCodeRefs, qualifiedAbsenceRefs: _a, contradictionRefs: _c, witnessDigest: _w, reasoningDigest: _r, receiptDigestRefs: _rd, resolutionClass, ...fields } = baton;

  return {
    doctrineId,
    fields,
    reasonCodeRefs: (doctrineReasonCodeRefs ?? []) as string[],
    resolutionClass: (resolutionClass ?? '') as string,
  };
}
