import { detectCrossConstructCorrelation } from '../../../src/engine/scoring/common/crossConstructCorrelation';

describe('Cross-Construct Correlation', () => {
  it('detects deceptive compliance when multiple doctrines moderately weak', () => {
    const result = detectCrossConstructCorrelation({ ILS: 0.40, RTI: 0.35, CTS: 0.38, ESG: 0.50, OGC: 0.35, RPI: 0.45, NTI: 0.30, FVR: 0.60 });
    expect(result.deceptiveComplianceScore).toBeGreaterThan(0.40);
    expect(result.patterns.some(p => p.pattern === 'DECEPTIVE_COMPLIANCE')).toBe(true);
  });

  it('does not fire deceptive compliance when doctrines are strong', () => {
    const result = detectCrossConstructCorrelation({ ILS: 0.20, RTI: 0.80, CTS: 0.75, ESG: 0.72, OGC: 0.75, RPI: 0.70, NTI: 0.70, FVR: 0.30 });
    expect(result.deceptiveComplianceScore).toBeLessThan(0.30);
  });

  it('detects value shell when RTI + OGC weak + high FVR', () => {
    const result = detectCrossConstructCorrelation({ ILS: 0.40, RTI: 0.20, CTS: 0.50, ESG: 0.50, OGC: 0.15, RPI: 0.50, NTI: 0.40, FVR: 2.0 });
    expect(result.valueShellScore).toBeGreaterThan(0.40);
  });

  it('detects reader fraud when RPI + ESG weak', () => {
    const result = detectCrossConstructCorrelation({ ILS: 0.40, RTI: 0.35, CTS: 0.50, ESG: 0.20, OGC: 0.50, RPI: 0.15, NTI: 0.30, FVR: 0.60 });
    expect(result.readerFraudScore).toBeGreaterThan(0.40);
  });

  it('detects structural ghost when ILS + NTI + OGC weak', () => {
    const result = detectCrossConstructCorrelation({ ILS: 0.60, RTI: 0.20, CTS: 0.40, ESG: 0.40, OGC: 0.15, RPI: 0.40, NTI: 0.10, FVR: 0.80 });
    expect(result.structuralGhostScore).toBeGreaterThan(0.40);
  });

  it('overall risk is bounded [0,1]', () => {
    const r1 = detectCrossConstructCorrelation({ ILS: 0.10, RTI: 0.10, CTS: 0.10, ESG: 0.10, OGC: 0.10, RPI: 0.10, NTI: 0.10, FVR: 3.0 });
    const r2 = detectCrossConstructCorrelation({ ILS: 0.10, RTI: 0.90, CTS: 0.90, ESG: 0.90, OGC: 0.90, RPI: 0.90, NTI: 0.90, FVR: 0.20 });
    expect(r1.overallCorrelationRisk).toBeGreaterThanOrEqual(0);
    expect(r1.overallCorrelationRisk).toBeLessThanOrEqual(1);
    expect(r2.overallCorrelationRisk).toBeGreaterThanOrEqual(0);
    expect(r2.overallCorrelationRisk).toBeLessThanOrEqual(1);
  });

  it('deterministic', () => {
    const scores = { ILS: 0.40, RTI: 0.35, CTS: 0.38, ESG: 0.50, OGC: 0.35, RPI: 0.45, NTI: 0.30, FVR: 0.60 };
    expect(JSON.stringify(detectCrossConstructCorrelation(scores))).toBe(JSON.stringify(detectCrossConstructCorrelation(scores)));
  });

  it('normal text produces no high-severity patterns', () => {
    const result = detectCrossConstructCorrelation({ ILS: 0.15, RTI: 0.75, CTS: 0.70, ESG: 0.68, OGC: 0.72, RPI: 0.65, NTI: 0.60, FVR: 0.40 });
    expect(result.patterns.filter(p => p.severity === 'HIGH' || p.severity === 'CRITICAL').length).toBe(0);
  });
});
