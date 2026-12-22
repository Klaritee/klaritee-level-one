import { CANONICAL_SCHEMA_VERSION } from '../src/verification/core/canonicalSchemaVersion';
import { LEGAL_EVIDENCE_STATES, LEGAL_TRUTH_STATES } from '../src/verification/core/legalStates';
import { LEGAL_RESOLUTION_CLASSES } from '../src/verification/core/truthResolutionClasses';
import { REASON_CODE_REGISTRY } from '../src/verification/core/reasonCodeRegistry';
import { canonicalSerialize } from '../src/verification/runtime/canonicalSerialize';
import { computeSha256 } from '../src/verification/receipts/computeSha256';
import { computeSha3_512 } from '../src/verification/receipts/computeSha3_512';
import { buildDoctrineBatonSkeleton } from '../src/verification/baton/buildDoctrineBatonSkeleton';
import { buildReceiptRecord } from '../src/verification/receipts/buildReceiptRecord';
import { buildReceiptEnvelope } from '../src/verification/receipts/buildReceiptEnvelope';
import { runFoundationalInvariantSuite } from '../src/verification/invariants/runFoundationalInvariantSuite';

const samplePayload = { text: 'Hello\r\nworld', zones: ['body', 'intro'] };
const canonical = canonicalSerialize(samplePayload);

const sampleDigests = {
  input: { primary: computeSha256(canonical), secondary: computeSha3_512(canonical) },
  normalizedInput: { primary: computeSha256(canonical), secondary: computeSha3_512(canonical) },
  witness: { primary: computeSha256('[]'), secondary: computeSha3_512('[]') },
  reasoning: { primary: computeSha256('[]'), secondary: computeSha3_512('[]') },
  output: { primary: computeSha256('{}'), secondary: computeSha3_512('{}') },
  doctrine: { primary: computeSha256('{"ILS":"P0-1.0.0"}'), secondary: computeSha3_512('{"ILS":"P0-1.0.0"}') },
};

const receipt = buildReceiptRecord({
  runId: 'inspect-run',
  timestamp: new Date().toISOString(),
  engineVersion: 'engine-P0',
  doctrineVersion: 'P0',
  schemaVersion: CANONICAL_SCHEMA_VERSION,
  digests: sampleDigests,
});

const receiptEnvelope = buildReceiptEnvelope(
  CANONICAL_SCHEMA_VERSION,
  receipt,
  { input: canonical, normalizedInput: canonical, witness: '[]', reasoning: '[]', output: '{}', doctrine: '{"ILS":"P0-1.0.0"}' },
  sampleDigests,
);

const baton = buildDoctrineBatonSkeleton({
  runId: 'inspect-run',
  doctrineId: 'ILS',
  doctrineVersion: 'P0-1.0.0',
  variableIds: ['ils.reader_context_anchor'],
  witnessDigest: sampleDigests.witness.primary,
  reasoningDigest: sampleDigests.reasoning.primary,
  receiptDigestRefs: {
    inputPrimary: sampleDigests.input.primary,
    outputPrimary: sampleDigests.output.primary,
    inputSecondary: sampleDigests.input.secondary,
    outputSecondary: sampleDigests.output.secondary,
  },
  resolutionClass: 'STABLE',
});

const invariantReport = runFoundationalInvariantSuite({
  canonicalPayload: { text: 'lawful' },
  receiptEnvelope,
  replayEnvelope: {
    runId: 'inspect-run',
    schemaVersion: CANONICAL_SCHEMA_VERSION,
    engineVersion: 'engine-P0',
    doctrineVersion: 'P0',
    canonicalInputPayload: canonical,
    normalizedInputPayload: canonical,
    serializationPolicy: { normalization: 'NFKC+EOL+WHITESPACE', orderedArrayPaths: [], setArrayPaths: [] },
    digestAlgorithms: { primary: 'SHA-256', secondary: 'SHA3-512' },
    digestRefs: sampleDigests,
  },
  reasonCodes: ['ILS_CONTEXT_MISSING'],
});

console.log(JSON.stringify({
  schemaVersion: CANONICAL_SCHEMA_VERSION,
  legalEvidenceStates: LEGAL_EVIDENCE_STATES,
  legalTruthStates: LEGAL_TRUTH_STATES,
  legalResolutionClasses: LEGAL_RESOLUTION_CLASSES,
  reasonCodeRegistrySnapshot: Object.keys(REASON_CODE_REGISTRY),
  canonicalSerializationExample: canonical,
  digestExamples: sampleDigests.input,
  batonSkeletonExample: baton,
  receiptEnvelopeExample: receiptEnvelope.receipt,
  invariantVerdicts: invariantReport,
}, null, 2));
