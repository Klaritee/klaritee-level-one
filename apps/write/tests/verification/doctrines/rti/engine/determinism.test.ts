import { runRTIKernel } from '../../../../../src/verification/doctrines/rti/engine/runRTIKernel';
import { sampleExtractiveInput, sampleReciprocalInput } from '../fixtures';

describe('RTI determinism', () => {
  it('identical extractive inputs produce identical full kernel output', () => {
    const input = sampleExtractiveInput();
    const r1 = runRTIKernel(input);
    const r2 = runRTIKernel(input);
    expect(JSON.stringify(r1)).toBe(JSON.stringify(r2));
  });

  it('identical reciprocal inputs produce identical full kernel output', () => {
    const input = sampleReciprocalInput();
    const r1 = runRTIKernel(input);
    const r2 = runRTIKernel(input);
    expect(JSON.stringify(r1)).toBe(JSON.stringify(r2));
  });

  it('trace packets are deterministic', () => {
    const input = sampleReciprocalInput();
    const r1 = runRTIKernel(input);
    const r2 = runRTIKernel(input);
    expect(JSON.stringify(r1.tracePacket)).toBe(JSON.stringify(r2.tracePacket));
  });
});
