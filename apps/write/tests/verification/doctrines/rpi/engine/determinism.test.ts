import { runRPIKernel } from '../../../../../src/verification/doctrines/rpi/engine/runRPIKernel';
import { samplePrecisionPositioning, sampleMispositioned } from '../fixtures';

describe('RPI determinism', () => {
  it('identical precision positioning inputs produce identical output', () => {
    const input = samplePrecisionPositioning();
    expect(JSON.stringify(runRPIKernel(input))).toBe(JSON.stringify(runRPIKernel(input)));
  });

  it('identical mispositioned inputs produce identical output', () => {
    const input = sampleMispositioned();
    expect(JSON.stringify(runRPIKernel(input))).toBe(JSON.stringify(runRPIKernel(input)));
  });
});
