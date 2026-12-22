import { runFVRKernel } from '../../../../../src/verification/doctrines/fvr/engine/runFVRKernel';
import { sampleHighEfficiency, sampleRejectionLikely } from '../fixtures';

describe('FVR determinism', () => {
  it('identical high efficiency inputs produce identical output', () => {
    const input = sampleHighEfficiency();
    expect(JSON.stringify(runFVRKernel(input))).toBe(JSON.stringify(runFVRKernel(input)));
  });

  it('identical rejection-likely inputs produce identical output', () => {
    const input = sampleRejectionLikely();
    expect(JSON.stringify(runFVRKernel(input))).toBe(JSON.stringify(runFVRKernel(input)));
  });
});
