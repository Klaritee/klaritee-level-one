import { runOGCKernel } from '../../../../../src/verification/doctrines/ogc/engine/runOGCKernel';
import { sampleHighGravity, sampleInert } from '../fixtures';

describe('OGC determinism', () => {
  it('identical high gravity inputs produce identical output', () => {
    const input = sampleHighGravity();
    expect(JSON.stringify(runOGCKernel(input))).toBe(JSON.stringify(runOGCKernel(input)));
  });

  it('identical inert inputs produce identical output', () => {
    const input = sampleInert();
    expect(JSON.stringify(runOGCKernel(input))).toBe(JSON.stringify(runOGCKernel(input)));
  });
});
