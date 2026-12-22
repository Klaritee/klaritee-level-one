import { runILSKernel } from '../../../../../src/verification/doctrines/ils/engine/runILSKernel';
import { sampleInput } from '../fixtures';

describe('tracePacket emission', () => {
  const input = sampleInput();
  const result = runILSKernel(input);

  it('tracePacket is present in kernel output', () => {
    expect(result.tracePacket).toBeDefined();
    expect(typeof result.tracePacket).toBe('object');
  });

  it('all four trace domains exist', () => {
    expect(result.tracePacket.doctrineTrace).toBeDefined();
    expect(result.tracePacket.variableTraces).toBeDefined();
    expect(result.tracePacket.reasonTrace).toBeDefined();
    expect(result.tracePacket.batonTrace).toBeDefined();
  });

  it('all nine variable traces exist', () => {
    const keys = ['rg', 'co', 'aa', 'vtf', 'to', 'sd', 'gc', 'cr', 'ib'];
    for (const key of keys) {
      expect(result.tracePacket.variableTraces[key]).toBeDefined();
      expect(result.tracePacket.variableTraces[key].variableId).toBe(key.toUpperCase());
    }
  });
});
