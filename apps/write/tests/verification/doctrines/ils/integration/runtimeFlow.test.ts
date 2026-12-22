import { runILSEngine } from '../../../../../src/verification/doctrines/ils/engine/runILSEngine';
import { sampleInput } from '../fixtures';

describe('ILS runtime integration flow', () => {
  it('returns packet + baton + formula output from real engine', () => {
    const out = runILSEngine(sampleInput());
    expect(out.doctrinePacket.ilsBase).toBeGreaterThanOrEqual(0);
    expect(out.doctrinePacket.ilsFinal).toBeGreaterThanOrEqual(out.doctrinePacket.ilsBase);
    expect(out.doctrinePacket.baton.doctrineId).toBe('ILS');
    expect(out.doctrinePacket.reasoning.formula).toContain('ILS_base');
  });
});
