import { runMTEKernel } from '../../../../../src/verification/doctrines/mte/engine/runMTEKernel';
import { sampleHighIntegrity, sampleFailure } from '../fixtures';

describe('MTE determinism', () => {
  it('identical high integrity inputs produce identical output', () => {
    const input = sampleHighIntegrity();
    expect(JSON.stringify(runMTEKernel(input))).toBe(JSON.stringify(runMTEKernel(input)));
  });

  it('identical failure inputs produce identical output', () => {
    const input = sampleFailure();
    expect(JSON.stringify(runMTEKernel(input))).toBe(JSON.stringify(runMTEKernel(input)));
  });
});
