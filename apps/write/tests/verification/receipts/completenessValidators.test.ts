import { validateReceiptEnvelope } from '../../../src/verification/receipts/validateReceiptEnvelope';
import { assertReplayEnvelopeCompleteness } from '../../../src/verification/invariants/assertReplayEnvelopeCompleteness';

const completeEnvelope = {
  schemaVersion: '1.0.0',
  canonicalPayloads: { input: 'a', normalizedInput: 'b', witness: 'c', reasoning: 'd', output: 'e', doctrine: 'f' },
  digests: {
    input: { primary: '1', secondary: '2' },
    normalizedInput: { primary: '1', secondary: '2' },
    witness: { primary: '1', secondary: '2' },
    reasoning: { primary: '1', secondary: '2' },
    output: { primary: '1', secondary: '2' },
    doctrine: { primary: '1', secondary: '2' },
  },
  receipt: {
    runId: 'r', timestamp: 't', engineVersion: 'e', doctrineVersion: 'd', schemaVersion: '1.0.0',
    primaryAlgorithm: 'SHA-256', secondaryAlgorithm: 'SHA3-512',
    inputDigestPrimary: '1', inputDigestSecondary: '2',
    normalizedInputDigestPrimary: '1', normalizedInputDigestSecondary: '2',
    witnessDigestPrimary: '1', witnessDigestSecondary: '2',
    reasoningDigestPrimary: '1', reasoningDigestSecondary: '2',
    outputDigestPrimary: '1', outputDigestSecondary: '2',
    doctrineDigestPrimary: '1', doctrineDigestSecondary: '2',
  },
} as any;

describe('receipt and replay completeness validators', () => {
  it('passes complete receipt', () => {
    expect(() => validateReceiptEnvelope(completeEnvelope)).not.toThrow();
  });

  it('fails when witness digest missing', () => {
    const broken = structuredClone(completeEnvelope);
    broken.receipt.witnessDigestPrimary = '';
    expect(() => validateReceiptEnvelope(broken)).toThrow('witnessDigestPrimary');
  });

  it('fails when replay digest domain missing', () => {
    const replay = {
      runId: 'r', schemaVersion: '1.0.0', engineVersion: 'e', doctrineVersion: 'd',
      canonicalInputPayload: 'a', normalizedInputPayload: 'b',
      serializationPolicy: { normalization: 'NFKC+EOL+WHITESPACE', orderedArrayPaths: [], setArrayPaths: [] },
      digestAlgorithms: { primary: 'SHA-256', secondary: 'SHA3-512' },
      digestRefs: structuredClone(completeEnvelope.digests),
    } as any;
    delete replay.digestRefs.doctrine.primary;
    expect(() => assertReplayEnvelopeCompleteness(replay)).toThrow('doctrine');
  });
});
