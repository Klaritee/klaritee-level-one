import type { CanonicalPayloadSet, DigestSetByDomain, ReceiptEnvelope, ReceiptRecord } from '../core/receiptTypes';

export const buildReceiptEnvelope = (
  schemaVersion: ReceiptEnvelope['schemaVersion'],
  receipt: ReceiptRecord,
  canonicalPayloads: CanonicalPayloadSet,
  digests: DigestSetByDomain,
): ReceiptEnvelope => ({
  schemaVersion,
  receipt,
  canonicalPayloads,
  digests,
});
