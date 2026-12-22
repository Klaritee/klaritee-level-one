import { buildCTSBridge } from '../../../../../src/verification/doctrines/ils/baton/buildCTSBridge';
import { buildILSBaton } from '../../../../../src/verification/doctrines/ils/baton/buildILSBaton';
import { runILSAlgorithm } from '../../../../../src/verification/doctrines/ils/engine/runILSAlgorithm';
import { sampleInput } from '../fixtures';

describe('buildCTSBridge', () => {
  it('bridges baton continuity for downstream doctrine handoff', () => {
    const output = runILSAlgorithm(sampleInput());
    const bridge = buildCTSBridge(buildILSBaton(output, [], 'AMBER'));
    expect(bridge.upstreamDoctrineId).toBe('ILS');
    expect(bridge.burdenSignal).toBeGreaterThanOrEqual(0);
  });
});
