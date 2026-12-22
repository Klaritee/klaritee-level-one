import { computeRPIBase } from '../../../../../src/verification/doctrines/rpi/rollup/computeRPIBase';
import { computeRPIFinal } from '../../../../../src/verification/doctrines/rpi/rollup/computeRPIFinal';
import { classifyRPIBand } from '../../../../../src/verification/doctrines/rpi/rollup/classifyRPIBand';
import { RPI_CORE_WEIGHTS } from '../../../../../src/verification/doctrines/rpi/core/constants';

describe('computeRPIBase', () => {
  it('uses registry weights', () => {
    const result = computeRPIBase({ RA: 1, CA: 1, PR: 1, NP: 1, TS: 1 });
    expect(result).toBeCloseTo(RPI_CORE_WEIGHTS.RA + RPI_CORE_WEIGHTS.CA + RPI_CORE_WEIGHTS.PR + RPI_CORE_WEIGHTS.NP + RPI_CORE_WEIGHTS.TS, 5);
  });

  it('zeroed inputs produce zero', () => {
    expect(computeRPIBase({ RA: 0, CA: 0, PR: 0, NP: 0, TS: 0 })).toBe(0);
  });
});

describe('computeRPIFinal', () => {
  it('adjustment formula reduces with SF+FL+MI penalties', () => {
    const noAdj = computeRPIFinal(0.8, { SF: 0, FL: 0, MI: 0 });
    const withAdj = computeRPIFinal(0.8, { SF: 0.5, FL: 0.5, MI: 0.5 });
    expect(withAdj).toBeLessThan(noAdj);
  });

  it('MI >= 0.75 caps at 0.45', () => {
    const result = computeRPIFinal(1.0, { SF: 0, FL: 0, MI: 0.80 });
    expect(result).toBeLessThanOrEqual(0.45);
  });
});

describe('classifyRPIBand', () => {
  it('classifies boundaries', () => {
    expect(classifyRPIBand(0.10).key).toBe('MISPOSITIONED');
    expect(classifyRPIBand(0.30).key).toBe('WEAK_POSITIONING');
    expect(classifyRPIBand(0.50).key).toBe('ACCEPTABLE');
    expect(classifyRPIBand(0.70).key).toBe('STRONG_ALIGNMENT');
    expect(classifyRPIBand(0.90).key).toBe('PRECISION_POSITIONING');
  });

  it('throws on invalid score after clamping', () => {
    // Score is clamped, so all values should find a band
    expect(() => classifyRPIBand(0.0)).not.toThrow();
    expect(() => classifyRPIBand(1.0)).not.toThrow();
  });
});
