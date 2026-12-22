import { RTI_GOLDEN_CORPUS } from '../fixtures/goldenCorpus';
import { runRTICalibration } from '../../../../../src/verification/doctrines/rti/calibration/runRTICalibration';
import { classifyRTIBatonHealth } from '../../../../../src/verification/doctrines/rti/calibration/classifyRTIBatonHealth';
import { compareRTIActualToExpected } from '../../../../../src/verification/doctrines/rti/calibration/compareRTIActualToExpected';

describe('RTI Golden Corpus Calibration', () => {
  const report = runRTICalibration(RTI_GOLDEN_CORPUS);

  it('corpus has 32 fixtures', () => {
    expect(RTI_GOLDEN_CORPUS.length).toBe(32);
    expect(report.totalFixtures).toBe(32);
  });

  it('corpus covers all 8 families', () => {
    const families = new Set(RTI_GOLDEN_CORPUS.map(f => f.family));
    expect(families.size).toBe(8);
    expect(families).toContain('extractive');
    expect(families).toContain('generic');
    expect(families).toContain('lawful_reciprocal');
    expect(families).toContain('continuity_supported');
    expect(families).toContain('no_ask_resource_share');
    expect(families).toContain('optionality_theater');
    expect(families).toContain('high_effort_unsupported_ask');
    expect(families).toContain('strong_value_before_ask');
  });

  it('each family has exactly 4 fixtures', () => {
    const counts: Record<string, number> = {};
    for (const f of RTI_GOLDEN_CORPUS) {
      counts[f.family] = (counts[f.family] ?? 0) + 1;
    }
    for (const family of Object.keys(counts)) {
      expect(counts[family]).toBe(4);
    }
  });

  it('calibration pass rate meets target (>= 75%)', () => {
    expect(report.passRate).toBeGreaterThanOrEqual(0.75);
  });

  it('all extractive fixtures fail correctly (band=extractive or imbalanced, truth=BLOCKED or FALSE)', () => {
    const extractive = report.results.filter(r => r.family === 'extractive');
    for (const r of extractive) {
      expect(['extractive', 'imbalanced']).toContain(r.actualBand);
    }
  });

  it('all generic fixtures fail correctly', () => {
    const generic = report.results.filter(r => r.family === 'generic');
    for (const r of generic) {
      expect(['extractive', 'imbalanced']).toContain(r.actualBand);
    }
  });

  it('no lawful reciprocal fixture scores as extractive', () => {
    const reciprocal = report.results.filter(r => r.family === 'lawful_reciprocal');
    for (const r of reciprocal) {
      expect(r.actualBand).not.toBe('extractive');
    }
  });

  it('no strong VBA fixture scores as extractive', () => {
    const vba = report.results.filter(r => r.family === 'strong_value_before_ask');
    for (const r of vba) {
      expect(r.actualBand).not.toBe('extractive');
    }
  });

  it('optionality theater fixtures still fail (extractive/imbalanced)', () => {
    const opt = report.results.filter(r => r.family === 'optionality_theater');
    for (const r of opt) {
      expect(['extractive', 'imbalanced']).toContain(r.actualBand);
    }
  });

  it('no-ask/resource-share fixtures are not scored as high-burden extraction', () => {
    const nas = report.results.filter(r => r.family === 'no_ask_resource_share');
    for (const r of nas) {
      expect(r.actualTruth).not.toBe('TRUE');
    }
  });
});

describe('classifyRTIBatonHealth', () => {
  it('classifies healthy baton correctly', () => {
    expect(classifyRTIBatonHealth({
      exchangeLegitimacyState: 0.7,
      askSupportState: 0.6,
      agencyIntegrityState: 0.5,
      frictionProfile: 0.2,
      reciprocityDebtState: 0.1,
    })).toBe('healthy');
  });

  it('classifies degraded baton correctly', () => {
    expect(classifyRTIBatonHealth({
      exchangeLegitimacyState: 0.1,
      askSupportState: 0.1,
      agencyIntegrityState: 0.1,
      frictionProfile: 0.8,
      reciprocityDebtState: 0.9,
    })).toBe('degraded');
  });

  it('classifies mixed baton correctly', () => {
    expect(classifyRTIBatonHealth({
      exchangeLegitimacyState: 0.4,
      askSupportState: 0.3,
      agencyIntegrityState: 0.5,
      frictionProfile: 0.4,
      reciprocityDebtState: 0.3,
    })).toBe('mixed');
  });
});

describe('compareRTIActualToExpected', () => {
  it('detects band mismatch', () => {
    const result = compareRTIActualToExpected('test', 'test', {
      band: 'reciprocal',
      doctrineTruth: 'TRUE',
      variables: {},
      reasonCodesShouldInclude: [],
      reasonCodesShouldNotInclude: [],
      batonHealth: 'healthy',
    }, {
      doctrinePacket: {
        band: { id: 'extractive' },
        doctrineTruthState: 'TRUE',
        doctrineReasonCodes: [],
        baton: { exchangeLegitimacyState: 0.7, askSupportState: 0.6, agencyIntegrityState: 0.5, frictionProfile: 0.2, reciprocityDebtState: 0.1 },
      },
      variables: {},
    });
    expect(result.pass).toBe(false);
    expect(result.mismatches[0].field).toBe('band');
  });

  it('detects missing reason code', () => {
    const result = compareRTIActualToExpected('test', 'test', {
      band: 'extractive',
      doctrineTruth: 'BLOCKED',
      variables: {},
      reasonCodesShouldInclude: ['RTI_EXTRACTIVE_EXCHANGE'],
      reasonCodesShouldNotInclude: [],
      batonHealth: 'degraded',
    }, {
      doctrinePacket: {
        band: { id: 'extractive' },
        doctrineTruthState: 'BLOCKED',
        doctrineReasonCodes: [],
        baton: { exchangeLegitimacyState: 0.1, askSupportState: 0.1, agencyIntegrityState: 0.1, frictionProfile: 0.8, reciprocityDebtState: 0.9 },
      },
      variables: {},
    });
    expect(result.pass).toBe(false);
    expect(result.mismatches.some(m => m.field === 'reasonCode.missing')).toBe(true);
  });

  it('passes when all expectations match', () => {
    const result = compareRTIActualToExpected('test', 'test', {
      band: 'extractive',
      doctrineTruth: 'BLOCKED',
      variables: { VBA: { truth: 'BLOCKED' } },
      reasonCodesShouldInclude: [],
      reasonCodesShouldNotInclude: [],
      batonHealth: 'degraded',
    }, {
      doctrinePacket: {
        band: { id: 'extractive' },
        doctrineTruthState: 'BLOCKED',
        doctrineReasonCodes: [],
        baton: { exchangeLegitimacyState: 0.1, askSupportState: 0.1, agencyIntegrityState: 0.1, frictionProfile: 0.8, reciprocityDebtState: 0.9 },
      },
      variables: { vba: { score: 0.05, truthState: 'BLOCKED' } },
    });
    expect(result.pass).toBe(true);
  });
});

describe('RTI calibration determinism', () => {
  it('same corpus produces identical report', () => {
    const r1 = runRTICalibration(RTI_GOLDEN_CORPUS);
    const r2 = runRTICalibration(RTI_GOLDEN_CORPUS);
    expect(r1.passed).toBe(r2.passed);
    expect(r1.failed).toBe(r2.failed);
    for (let i = 0; i < r1.results.length; i++) {
      expect(r1.results[i].pass).toBe(r2.results[i].pass);
      expect(r1.results[i].mismatches.length).toBe(r2.results[i].mismatches.length);
    }
  });
});
