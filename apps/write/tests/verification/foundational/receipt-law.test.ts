import { CANONICAL_SCHEMA_VERSION } from '../../../src/verification/core/canonicalSchemaVersion';
import { buildReceiptEnvelope } from '../../../src/verification/receipts/buildReceiptEnvelope';
import { buildReceiptRecord } from '../../../src/verification/receipts/buildReceiptRecord';
import { buildInputDigestSet } from '../../../src/verification/receipts/buildInputDigestSet';
import { buildNormalizedInputDigestSet } from '../../../src/verification/receipts/buildNormalizedInputDigestSet';
import { buildWitnessDigestSet } from '../../../src/verification/receipts/buildWitnessDigestSet';
import { buildReasoningDigestSet } from '../../../src/verification/receipts/buildReasoningDigestSet';
import { buildOutputDigestSet } from '../../../src/verification/receipts/buildOutputDigestSet';
import { buildDoctrineDigestSet } from '../../../src/verification/receipts/buildDoctrineDigestSet';
import { validateReceiptEnvelope } from '../../../src/verification/receipts/validateReceiptEnvelope';

describe('receipt law', () => {
  const canonicalPayloads = {
    input: '{"input":"x"}',
    normalizedInput: '{"input":"x"}',
    witness: '[]',
    reasoning: '[]',
    output: '{}',
    doctrine: '{"ILS":"P0-1.0.0"}',
  };

  test('dual hashes are populated and envelope validates', () => {
    const digests = {
      input: buildInputDigestSet(canonicalPayloads.input),
      normalizedInput: buildNormalizedInputDigestSet(canonicalPayloads.normalizedInput),
      witness: buildWitnessDigestSet(canonicalPayloads.witness),
      reasoning: buildReasoningDigestSet(canonicalPayloads.reasoning),
      output: buildOutputDigestSet(canonicalPayloads.output),
      doctrine: buildDoctrineDigestSet(canonicalPayloads.doctrine),
    };

    expect(digests.input.primary).toHaveLength(64);
    expect(digests.input.secondary).toHaveLength(128);

    const record = buildReceiptRecord({
      runId: 'r1',
      timestamp: '2026-01-01T00:00:00.000Z',
      engineVersion: 'e1',
      doctrineVersion: 'd1',
      schemaVersion: CANONICAL_SCHEMA_VERSION,
      digests,
    });
    const envelope = buildReceiptEnvelope(CANONICAL_SCHEMA_VERSION, record, canonicalPayloads, digests);
    expect(() => validateReceiptEnvelope(envelope)).not.toThrow();
  });

  test('receipt validation fails if canonical payloads are missing', () => {
    const digests = {
      input: buildInputDigestSet(canonicalPayloads.input),
      normalizedInput: buildNormalizedInputDigestSet(canonicalPayloads.normalizedInput),
      witness: buildWitnessDigestSet(canonicalPayloads.witness),
      reasoning: buildReasoningDigestSet(canonicalPayloads.reasoning),
      output: buildOutputDigestSet(canonicalPayloads.output),
      doctrine: buildDoctrineDigestSet(canonicalPayloads.doctrine),
    };
    const record = buildReceiptRecord({
      runId: 'r2', timestamp: '2026-01-01T00:00:00.000Z', engineVersion: 'e1', doctrineVersion: 'd1', schemaVersion: CANONICAL_SCHEMA_VERSION, digests,
    });
    const envelope = buildReceiptEnvelope(CANONICAL_SCHEMA_VERSION, record, { ...canonicalPayloads, output: '' }, digests);
    expect(() => validateReceiptEnvelope(envelope)).toThrow('canonical payload missing for output');
  });
});
