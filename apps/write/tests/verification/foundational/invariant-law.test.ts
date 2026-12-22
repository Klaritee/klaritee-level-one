import { CANONICAL_SCHEMA_VERSION } from '../../../src/verification/core/canonicalSchemaVersion';
import { assertNoNullLikeValuesInCanonicalPayload } from '../../../src/verification/invariants/assertNoNullLikeValuesInCanonicalPayload';
import { assertCanonicalReasonCodes } from '../../../src/verification/invariants/assertCanonicalReasonCodes';
import { assertReplayEnvelopeCompleteness } from '../../../src/verification/invariants/assertReplayEnvelopeCompleteness';

describe('invariant law', () => {
  test('null-like payload states are rejected', () => {
    expect(() => assertNoNullLikeValuesInCanonicalPayload({ a: 'unknown' })).toThrow();
  });

  test('illegal reason code forms are rejected', () => {
    expect(() => assertCanonicalReasonCodes(['ILS_CONTEXT_MISSING'])).not.toThrow();
    expect(() => assertCanonicalReasonCodes(['BAD_CODE'])).toThrow();
  });

  test('replay envelope completeness is enforced', () => {
    const envelope = {
      runId: 'r1', schemaVersion: CANONICAL_SCHEMA_VERSION, engineVersion: 'e1', doctrineVersion: 'd1',
      canonicalInputPayload: '{"x":1}', normalizedInputPayload: '{"x":1}',
      serializationPolicy: { normalization: 'NFKC+EOL+WHITESPACE' as const, orderedArrayPaths: [], setArrayPaths: [] },
      digestAlgorithms: { primary: 'SHA-256' as const, secondary: 'SHA3-512' as const },
      digestRefs: {
        input: { primary: 'a', secondary: 'b' }, normalizedInput: { primary: 'a', secondary: 'b' }, witness: { primary: 'a', secondary: 'b' },
        reasoning: { primary: 'a', secondary: 'b' }, output: { primary: 'a', secondary: 'b' }, doctrine: { primary: 'a', secondary: 'b' },
      },
    };
    expect(() => assertReplayEnvelopeCompleteness(envelope)).not.toThrow();
    expect(() => assertReplayEnvelopeCompleteness({ ...envelope, canonicalInputPayload: '' })).toThrow();
  });
});
