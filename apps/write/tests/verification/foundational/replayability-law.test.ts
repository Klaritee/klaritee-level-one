import { CANONICAL_SCHEMA_VERSION } from '../../../src/verification/core/canonicalSchemaVersion';
import { canonicalSerialize } from '../../../src/verification/runtime/canonicalSerialize';
import { buildInputDigestSet } from '../../../src/verification/receipts/buildInputDigestSet';
import { buildNormalizedInputDigestSet } from '../../../src/verification/receipts/buildNormalizedInputDigestSet';
import { buildWitnessDigestSet } from '../../../src/verification/receipts/buildWitnessDigestSet';
import { buildReasoningDigestSet } from '../../../src/verification/receipts/buildReasoningDigestSet';
import { buildOutputDigestSet } from '../../../src/verification/receipts/buildOutputDigestSet';
import { buildDoctrineDigestSet } from '../../../src/verification/receipts/buildDoctrineDigestSet';

describe('replayability law', () => {
  const buildDigestSet = (inputPayload: string, doctrineVersion: string) => ({
    input: buildInputDigestSet(inputPayload),
    normalizedInput: buildNormalizedInputDigestSet(inputPayload),
    witness: buildWitnessDigestSet('[]'),
    reasoning: buildReasoningDigestSet('[]'),
    output: buildOutputDigestSet('{}'),
    doctrine: buildDoctrineDigestSet(canonicalSerialize({ doctrineVersion, schemaVersion: CANONICAL_SCHEMA_VERSION })),
  });

  test('same canonical input + same versions produce same digests', () => {
    const payload = canonicalSerialize({ text: 'hello', values: [1, 2] });
    const a = buildDigestSet(payload, 'd1');
    const b = buildDigestSet(payload, 'd1');
    expect(a).toEqual(b);
  });

  test('changed canonical payload changes digest', () => {
    const a = buildDigestSet(canonicalSerialize({ text: 'hello' }), 'd1');
    const b = buildDigestSet(canonicalSerialize({ text: 'hello!' }), 'd1');
    expect(a.input.primary).not.toBe(b.input.primary);
  });

  test('changed version metadata changes lawful replay context', () => {
    const payload = canonicalSerialize({ text: 'hello' });
    const a = buildDigestSet(payload, 'd1');
    const b = buildDigestSet(payload, 'd2');
    expect(a.doctrine.primary).not.toBe(b.doctrine.primary);
  });
});
