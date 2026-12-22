import { classifyILSBand } from '../../../../../src/verification/doctrines/ils/rollup/classifyILSBand';

describe('classifyILSBand', () => {
  it('covers full contiguous 0..1 range without gaps', () => {
    expect(classifyILSBand(0).label).toBe('Minimal Load');
    expect(classifyILSBand(0.199999).label).toBe('Minimal Load');
    expect(classifyILSBand(0.2).label).toBe('Low Load');
    expect(classifyILSBand(0.201).label).toBe('Low Load');
    expect(classifyILSBand(0.4).label).toBe('Moderate Load');
    expect(classifyILSBand(0.401).label).toBe('Moderate Load');
    expect(classifyILSBand(0.6).label).toBe('High Load');
    expect(classifyILSBand(0.601).label).toBe('High Load');
    expect(classifyILSBand(0.8).label).toBe('Critical Load');
    expect(classifyILSBand(0.801).label).toBe('Critical Load');
    expect(classifyILSBand(1).label).toBe('Critical Load');
  });

  it('handles out-of-range by clamping', () => {
    expect(classifyILSBand(-0.5).label).toBe('Minimal Load');
    expect(classifyILSBand(5).label).toBe('Critical Load');
  });
});
