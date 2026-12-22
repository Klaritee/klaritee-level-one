import { buildDoctrineBatonSkeleton } from '../../../src/verification/baton/buildDoctrineBatonSkeleton';
import { validateDoctrineBatonShape } from '../../../src/verification/baton/validateDoctrineBatonShape';

describe('baton law', () => {
  test('baton skeleton includes required legal fields and backward trace keys', () => {
    const baton = buildDoctrineBatonSkeleton({
      runId: 'run-baton',
      doctrineId: 'ILS',
      doctrineVersion: 'P0-1.0.0',
      variableIds: ['v1'],
      witnessDigest: 'a'.repeat(64),
      reasoningDigest: 'b'.repeat(64),
      receiptDigestRefs: {
        inputPrimary: 'a'.repeat(64),
        outputPrimary: 'b'.repeat(64),
        inputSecondary: 'c'.repeat(128),
        outputSecondary: 'd'.repeat(128),
      },
      resolutionClass: 'STABLE',
      emittedAt: '2026-01-01T00:00:00.000Z',
    });

    expect(baton.backwardTraceKeys.length).toBeGreaterThan(0);
    expect(() => validateDoctrineBatonShape(baton)).not.toThrow();
  });

  test('invalid baton shape is rejected', () => {
    const invalid: ReturnType<typeof buildDoctrineBatonSkeleton> = {
      ...buildDoctrineBatonSkeleton({
        runId: 'run-baton-2', doctrineId: 'ILS', doctrineVersion: 'P0-1.0.0', variableIds: ['v1'],
        witnessDigest: 'a'.repeat(64), reasoningDigest: 'b'.repeat(64),
        receiptDigestRefs: { inputPrimary: 'a', outputPrimary: 'b', inputSecondary: 'c', outputSecondary: 'd' },
        resolutionClass: 'STABLE',
      }),
      backwardTraceKeys: [],
    };
    expect(() => validateDoctrineBatonShape(invalid)).toThrow('missing backwardTraceKeys');
  });
});
