import { buildDoctrinePacket } from '../../../../../src/verification/doctrines/ils/packets/buildDoctrinePacket';
import { runILSAlgorithm } from '../../../../../src/verification/doctrines/ils/engine/runILSAlgorithm';
import { sampleInput } from '../fixtures';

describe('buildDoctrinePacket', () => {
  it('builds full doctrine packet with rollup and baton', () => {
    const packet = buildDoctrinePacket(runILSAlgorithm(sampleInput()));
    expect(packet.doctrineId).toBe('ILS');
    expect(packet.baton.doctrineId).toBe('ILS');
    expect(packet.reasoning.formula).toContain('ILS_base');
  });
});
