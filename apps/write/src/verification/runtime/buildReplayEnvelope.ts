import type { CanonicalSchemaVersion } from '../core/canonicalSchemaVersion';
import type { DigestSetByDomain, ReplayEnvelope } from '../core/receiptTypes';

export type BuildReplayEnvelopeInput = {
  runId: string;
  schemaVersion: CanonicalSchemaVersion;
  engineVersion: string;
  doctrineVersion: string;
  canonicalInputPayload: string;
  normalizedInputPayload: string;
  orderedArrayPaths: string[];
  setArrayPaths: string[];
  digestRefs: DigestSetByDomain;
};

export const buildReplayEnvelope = (input: BuildReplayEnvelopeInput): ReplayEnvelope => ({
  runId: input.runId,
  schemaVersion: input.schemaVersion,
  engineVersion: input.engineVersion,
  doctrineVersion: input.doctrineVersion,
  canonicalInputPayload: input.canonicalInputPayload,
  normalizedInputPayload: input.normalizedInputPayload,
  serializationPolicy: {
    normalization: 'NFKC+EOL+WHITESPACE',
    orderedArrayPaths: input.orderedArrayPaths,
    setArrayPaths: input.setArrayPaths,
  },
  digestAlgorithms: {
    primary: 'SHA-256',
    secondary: 'SHA3-512',
  },
  digestRefs: input.digestRefs,
});
