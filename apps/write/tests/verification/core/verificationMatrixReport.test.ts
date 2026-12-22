import { buildVerificationMatrix, aggregateDimensionReport } from '../../../src/verification/core/verificationMatrix';
import { buildVerificationReport } from '../../../src/verification/core/verificationReport';

describe('verification matrix/report compliance correctness', () => {
  it('marks empty run as non-compliant with missing required coverage', () => {
    const matrix = buildVerificationMatrix([]);
    expect(matrix.overallCompliance).toBe(false);
    expect(matrix.missingRequiredDimensions.length).toBeGreaterThan(0);
    expect(matrix.missingRequiredRounds.length).toBeGreaterThan(0);
  });

  it('treats BLOCKED required coverage as non-compliant', () => {
    const matrix = buildVerificationMatrix([
      {
        round: 'ROUND_1_BASELINE',
        mode: 'BASELINE',
        repetitionIndex: 0,
        dimensionReports: [
          {
            dimension: 'DOCTRINE_COMPLIANCE',
            verdict: 'BLOCKED',
            checksRun: 1,
            checksPassed: 0,
            checkResults: [],
            failureCodes: ['BLOCKED'],
            notes: [],
          },
        ],
      },
    ]);
    expect(matrix.overallCompliance).toBe(false);
    expect(matrix.blockedDimensions).toContain('DOCTRINE_COMPLIANCE');
  });

  it('does not aggregate missing dimension to PASS', () => {
    const agg = aggregateDimensionReport('STRUCTURAL_INTEGRITY', []);
    expect(agg.verdict).toBe('BLOCKED');
    expect(agg.failureCodes).toContain('MISSING_DIMENSION_COVERAGE');
  });

  it('derives evasion detection from positive evidence only', () => {
    const report = buildVerificationReport({
      runId: 'r1',
      fixtureId: 'f1',
      doctrineCoverage: {},
      roundReports: [
        {
          round: 'ROUND_1_BASELINE',
          mode: 'BASELINE',
          repetitionIndex: 0,
          dimensionReports: [
            {
              dimension: 'DOCTRINE_COMPLIANCE',
              verdict: 'PASS',
              checksRun: 1,
              checksPassed: 1,
              checkResults: [],
              failureCodes: ['EVASION_NOT_DETECTED'],
              notes: [],
            },
          ],
        },
      ],
    });
    expect(report.driftSummary.evasionDetected).toBe(false);
  });
});
