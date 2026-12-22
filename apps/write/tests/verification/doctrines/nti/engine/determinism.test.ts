import { runNTIKernel } from '../../../../../src/verification/doctrines/nti/engine/runNTIKernel';
import { sampleHighTension, sampleFlat } from '../fixtures';

describe('NTI determinism', () => {
  it('identical high tension inputs produce identical output', () => {
    const input = sampleHighTension();
    expect(JSON.stringify(runNTIKernel(input))).toBe(JSON.stringify(runNTIKernel(input)));
  });

  it('identical flat inputs produce identical output', () => {
    const input = sampleFlat();
    expect(JSON.stringify(runNTIKernel(input))).toBe(JSON.stringify(runNTIKernel(input)));
  });
});
