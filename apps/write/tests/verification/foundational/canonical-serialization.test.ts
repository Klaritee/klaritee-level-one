import { canonicalSerialize } from '../../../src/verification/runtime/canonicalSerialize';
import { computeSha256 } from '../../../src/verification/receipts/computeSha256';

describe('canonical serialization law', () => {
  test('same object with different insertion order serializes identically', () => {
    const a = { b: 2, a: 1 };
    const b = { a: 1, b: 2 };
    expect(canonicalSerialize(a)).toBe(canonicalSerialize(b));
  });

  test('normalizations are deterministic and arrays obey path policy', () => {
    const payload = {
      text: 'A\t\tline\r\nwith  spaces',
      unicode: 'e\u0301',
      tags: ['zeta', 'alpha'],
      ordered: ['second', 'first'],
    };
    const serialized = canonicalSerialize(payload, {
      normalizeWhitespace: true,
      normalizeLineEndings: true,
      normalizeUnicode: true,
      sortAsSetArrayPaths: ['tags'],
      preserveOrderedArrayPaths: ['ordered'],
    });
    expect(serialized).toContain('A line\\nwith spaces');
    expect(serialized).toContain('é');
    expect(serialized).toContain('"tags":["alpha","zeta"]');
    expect(serialized).toContain('"ordered":["second","first"]');
  });

  test('canonicalized payload hashes identically across repeated runs', () => {
    const payload = { y: ' two', x: 'one' };
    const first = computeSha256(canonicalSerialize(payload));
    const second = computeSha256(canonicalSerialize(payload));
    expect(first).toBe(second);
  });
});
