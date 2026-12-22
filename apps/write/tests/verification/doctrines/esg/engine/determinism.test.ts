import { runESGKernel } from '../../../../../src/verification/doctrines/esg/engine/runESGKernel';
import { sampleHighPrecision, sampleGenericEmotion } from '../fixtures';

describe('ESG determinism', () => {
  it('identical high precision inputs produce identical output', () => {
    const input = sampleHighPrecision();
    const r1 = runESGKernel(input);
    const r2 = runESGKernel(input);
    expect(JSON.stringify(r1)).toBe(JSON.stringify(r2));
  });

  it('identical generic emotion inputs produce identical output', () => {
    const input = sampleGenericEmotion();
    const r1 = runESGKernel(input);
    const r2 = runESGKernel(input);
    expect(JSON.stringify(r1)).toBe(JSON.stringify(r2));
  });
});
