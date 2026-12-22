import { runPass5Structural } from '../../../src/verification/passes/pass5Structural';
import { runInvariantValidation } from '../../../src/verification/validators/invariantValidator';
import { stableSortObjectKeys } from '../../../src/verification/runtime/stableSortObjectKeys';
import { assertCanonicalSerializable } from '../../../src/verification/runtime/assertCanonicalSerializable';

describe('structural null detection and canonical serialization', () => {
  it('does not fail just because string contains null token', () => {
    const result = runPass5Structural({ message: 'null', invariants: { nullDetected: false, unknownDetected: false, orphanVariables: 0, orphanWitnesses: 0, illegalStates: [] } });
    expect(result.pass).toBe(true);
  });

  it('does not fail for nullDetected key name when value is false', () => {
    const result = runInvariantValidation({
      signals: {
        ILS: {
          variables: {
            RG: { truthState: 'TRUE', evidenceState: 'PRESENT', witnessChain: ['w'] },
          },
        },
      },
      invariants: { nullDetected: false },
    });
    expect(result.failures.some((f) => f.startsWith('NULL_DETECTED'))).toBe(false);
  });

  it('fails on actual nested null values', () => {
    const result = runInvariantValidation({
      signals: {
        ILS: {
          variables: {
            RG: { truthState: 'TRUE', evidenceState: 'PRESENT', witnessChain: [null] },
          },
        },
      },
    });
    expect(result.failures.some((f) => f.startsWith('NULL_DETECTED'))).toBe(true);
  });

  it('sorts keys deterministically without locale dependence', () => {
    const sorted = stableSortObjectKeys({ z: 1, ä: 2, a: 3, B: 4 }) as any;
    expect(Object.keys(sorted)).toEqual(['B', 'a', 'z', 'ä']);
  });

  it('rejects undefined array entries and sparse arrays', () => {
    expect(() => assertCanonicalSerializable([1, undefined as any, 3] as any)).toThrow('undefined array entry');
    const sparse: any[] = [];
    sparse[2] = 'x';
    expect(() => assertCanonicalSerializable(sparse as any)).toThrow('sparse array hole');
  });
});
