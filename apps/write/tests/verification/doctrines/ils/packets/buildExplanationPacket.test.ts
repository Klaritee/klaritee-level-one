import { buildExplanationPacket } from '../../../../../src/verification/doctrines/ils/packets/buildExplanationPacket';
import { runILSAlgorithm } from '../../../../../src/verification/doctrines/ils/engine/runILSAlgorithm';
import { sampleInput } from '../fixtures';
import { classifyILSBand } from '../../../../../src/verification/doctrines/ils/rollup/classifyILSBand';

describe('buildExplanationPacket', () => {
  it('returns explanation with guidance', () => {
    const output = runILSAlgorithm(sampleInput());
    const explanation = buildExplanationPacket(output, classifyILSBand(0.9));
    expect(explanation.summary).toContain('RG');
    expect(explanation.guidance.length).toBeGreaterThan(0);
  });
});
