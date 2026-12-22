import { runILSEngine } from '../../../../../src/verification/doctrines/ils/engine/runILSEngine';
import { sampleInput } from '../fixtures';

describe('runILSEngine', () => {
  it('exposes doctrine-domain entrypoint', () => {
    const out = runILSEngine(sampleInput());
    expect(out.doctrinePacket.band.label).toBeDefined();
  });
});
