import { buildILSBaton } from '../../../../../src/verification/doctrines/ils/baton/buildILSBaton';
import { runILSAlgorithm } from '../../../../../src/verification/doctrines/ils/engine/runILSAlgorithm';
import { sampleInput } from '../fixtures';

describe('buildILSBaton', () => {
  it('includes mandated baton fields', () => {
    const output = runILSAlgorithm(sampleInput());
    const baton = buildILSBaton(output, [], 'RED');
    expect(baton.doctrineId).toBe('ILS');
    expect(baton.witnessDigest).toBeNull();
    expect(Array.isArray(baton.receiptDigestRefs)).toBe(true);
  });
});
