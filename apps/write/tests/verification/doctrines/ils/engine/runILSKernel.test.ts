import { runILSKernel } from '../../../../../src/verification/doctrines/ils/engine/runILSKernel';
import { sampleInput } from '../fixtures';

describe('runILSKernel', () => {
  it('returns variables, doctrine packet, and cts bridge', () => {
    const out = runILSKernel(sampleInput());
    expect(out.doctrinePacket.doctrineId).toBe('ILS');
    expect(out.ctsBridge.upstreamDoctrineId).toBe('ILS');
  });
});
