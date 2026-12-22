import { buildVariablePacket } from '../../../../../src/verification/doctrines/ils/packets/buildVariablePacket';
import { runILSAlgorithm } from '../../../../../src/verification/doctrines/ils/engine/runILSAlgorithm';
import { sampleInput } from '../fixtures';

describe('buildVariablePacket', () => {
  it('builds variable packet with deterministic fields', () => {
    const output = runILSAlgorithm(sampleInput());
    const packet = buildVariablePacket('RG', output.rg);
    expect(packet.variable).toBe('RG');
    expect(packet.score).toBe(output.rg.score);
  });
});
