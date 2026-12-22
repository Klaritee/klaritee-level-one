import type { CanonicalSchemaVersion } from './canonicalSchemaVersion';

export const PRIMARY_DIGEST_ALGORITHM = 'SHA-256' as const;
export const SECONDARY_DIGEST_ALGORITHM = 'SHA3-512' as const;

export type DigestAlgorithm = typeof PRIMARY_DIGEST_ALGORITHM | typeof SECONDARY_DIGEST_ALGORITHM;

export type DualDigestSet = {
  primary: string;
  secondary: string;
};

export type CanonicalPayloadSet = {
  input: string;
  normalizedInput: string;
  witness: string;
  reasoning: string;
  output: string;
  doctrine: string;
};

export type DigestSetByDomain = {
  input: DualDigestSet;
  normalizedInput: DualDigestSet;
  witness: DualDigestSet;
  reasoning: DualDigestSet;
  output: DualDigestSet;
  doctrine: DualDigestSet;
};

export type ReceiptRecord = {
  runId: string;
  timestamp: string;
  engineVersion: string;
  doctrineVersion: string;
  schemaVersion: CanonicalSchemaVersion;
  primaryAlgorithm: typeof PRIMARY_DIGEST_ALGORITHM;
  secondaryAlgorithm: typeof SECONDARY_DIGEST_ALGORITHM;
  inputDigestPrimary: string;
  inputDigestSecondary: string;
  normalizedInputDigestPrimary: string;
  normalizedInputDigestSecondary: string;
  witnessDigestPrimary: string;
  witnessDigestSecondary: string;
  reasoningDigestPrimary: string;
  reasoningDigestSecondary: string;
  outputDigestPrimary: string;
  outputDigestSecondary: string;
  doctrineDigestPrimary: string;
  doctrineDigestSecondary: string;
};

export type ReceiptEnvelope = {
  schemaVersion: CanonicalSchemaVersion;
  receipt: ReceiptRecord;
  canonicalPayloads: CanonicalPayloadSet;
  digests: DigestSetByDomain;
};

export type ReplayEnvelope = {
  runId: string;
  schemaVersion: CanonicalSchemaVersion;
  engineVersion: string;
  doctrineVersion: string;
  canonicalInputPayload: string;
  normalizedInputPayload: string;
  serializationPolicy: {
    normalization: 'NFKC+EOL+WHITESPACE';
    orderedArrayPaths: string[];
    setArrayPaths: string[];
  };
  digestAlgorithms: {
    primary: typeof PRIMARY_DIGEST_ALGORITHM;
    secondary: typeof SECONDARY_DIGEST_ALGORITHM;
  };
  digestRefs: DigestSetByDomain;
};
