import type { CanonicalSchemaVersion } from '../core/canonicalSchemaVersion';
import type { DigestSetByDomain, ReceiptRecord } from '../core/receiptTypes';

export type BuildReceiptRecordInput = {
  runId: string;
  timestamp: string;
  engineVersion: string;
  doctrineVersion: string;
  schemaVersion: CanonicalSchemaVersion;
  digests: DigestSetByDomain;
};

export const buildReceiptRecord = (input: BuildReceiptRecordInput): ReceiptRecord => ({
  runId: input.runId,
  timestamp: input.timestamp,
  engineVersion: input.engineVersion,
  doctrineVersion: input.doctrineVersion,
  schemaVersion: input.schemaVersion,
  primaryAlgorithm: 'SHA-256',
  secondaryAlgorithm: 'SHA3-512',
  inputDigestPrimary: input.digests.input.primary,
  inputDigestSecondary: input.digests.input.secondary,
  normalizedInputDigestPrimary: input.digests.normalizedInput.primary,
  normalizedInputDigestSecondary: input.digests.normalizedInput.secondary,
  witnessDigestPrimary: input.digests.witness.primary,
  witnessDigestSecondary: input.digests.witness.secondary,
  reasoningDigestPrimary: input.digests.reasoning.primary,
  reasoningDigestSecondary: input.digests.reasoning.secondary,
  outputDigestPrimary: input.digests.output.primary,
  outputDigestSecondary: input.digests.output.secondary,
  doctrineDigestPrimary: input.digests.doctrine.primary,
  doctrineDigestSecondary: input.digests.doctrine.secondary,
});
