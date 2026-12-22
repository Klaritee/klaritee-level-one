import { runILSKernel } from '../../../../../src/verification/doctrines/ils/engine/runILSKernel';
import { sampleInput } from '../fixtures';

describe('baton trace content', () => {
  const input = sampleInput();
  const result = runILSKernel(input);
  const bt = result.tracePacket.batonTrace;
  const baton = result.doctrinePacket.baton;
  const bridge = result.ctsBridge;

  it('all five baton continuity fields are present', () => {
    expect(bt.batonFields.contextResetState).toBeDefined();
    expect(bt.batonFields.timingObscurityState).toBeDefined();
    expect(bt.batonFields.readerContextAnchorState).toBeDefined();
    expect(bt.batonFields.carryoverExpectationState).toBeDefined();
    expect(bt.batonFields.burdenSignal).toBeDefined();
  });

  it('each field value matches the baton object value', () => {
    expect(bt.batonFields.contextResetState.value).toBe(baton.contextResetState);
    expect(bt.batonFields.timingObscurityState.value).toBe(baton.timingObscurityState);
    expect(bt.batonFields.readerContextAnchorState.value).toBe(baton.readerContextAnchorState);
    expect(bt.batonFields.carryoverExpectationState.value).toBe(baton.carryoverExpectationState);
    expect(bt.batonFields.burdenSignal.value).toBe(baton.burdenSignal);
  });

  it('ctsBridge trace values match ctsBridge output', () => {
    expect(bt.ctsBridge.continuityState.value).toBe(bridge.continuityState);
    expect(bt.ctsBridge.burdenSignal).toBe(bridge.burdenSignal);
    expect(bt.ctsBridge.resolutionClass).toBe(bridge.resolutionClass);
    expect(bt.ctsBridge.reasonCodeRefs).toEqual([...bridge.reasonCodeRefs]);
  });
});
