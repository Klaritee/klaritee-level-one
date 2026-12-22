import { REQUIRED_DIMENSIONS, REQUIRED_ROUNDS } from './verificationConfig.js';
import type {
  VerificationCell,
  VerificationDimensionReport,
  VerificationMatrix,
  VerificationRoundReport,
} from './verificationTypes.js';

export function buildVerificationMatrix(
  roundReports: VerificationRoundReport[],
): VerificationMatrix {
  const cells: VerificationCell[] = [];

  for (const roundReport of roundReports) {
    for (const dimensionReport of roundReport.dimensionReports) {
      cells.push({
        round: roundReport.round,
        mode: roundReport.mode,
        repetitionIndex: roundReport.repetitionIndex,
        dimension: dimensionReport.dimension,
        verdict: dimensionReport.verdict,
        checksRun: dimensionReport.checksRun,
        checksPassed: dimensionReport.checksPassed,
        failureCodes: dimensionReport.failureCodes,
        notes: dimensionReport.notes,
      });
    }
  }

  const failedDimensions = Array.from(
    new Set(
      cells
        .filter((cell) => cell.verdict === 'FAIL')
        .map((cell) => cell.dimension),
    ),
  );

  const failedRounds = Array.from(
    new Set(
      cells
        .filter((cell) => cell.verdict === 'FAIL')
        .map((cell) => cell.round),
    ),
  );

  const blockedDimensions = Array.from(
    new Set(
      cells
        .filter((cell) => cell.verdict === 'BLOCKED')
        .map((cell) => cell.dimension),
    ),
  );

  const blockedRounds = Array.from(
    new Set(
      cells
        .filter((cell) => cell.verdict === 'BLOCKED')
        .map((cell) => cell.round),
    ),
  );

  const coveredDimensions = new Set(cells.map((cell) => cell.dimension));
  const coveredRounds = new Set(cells.map((cell) => cell.round));

  const missingRequiredDimensions = REQUIRED_DIMENSIONS.filter((dim) => !coveredDimensions.has(dim));
  const missingRequiredRounds = REQUIRED_ROUNDS.filter((round) => !coveredRounds.has(round));

  const overallCompliance =
    cells.length > 0 &&
    missingRequiredDimensions.length === 0 &&
    missingRequiredRounds.length === 0 &&
    failedDimensions.length === 0 &&
    blockedDimensions.length === 0;

  return {
    cells,
    overallCompliance,
    failedDimensions,
    failedRounds,
    blockedDimensions,
    blockedRounds,
    missingRequiredDimensions,
    missingRequiredRounds,
  };
}

export function aggregateDimensionReport(
  dimension: VerificationDimensionReport['dimension'],
  reports: VerificationDimensionReport[],
): VerificationDimensionReport {
  const scoped = reports.filter((report) => report.dimension === dimension);

  const checkResults = scoped.flatMap((report) => report.checkResults);
  const failureCodes = Array.from(
    new Set(scoped.flatMap((report) => report.failureCodes)),
  );
  const notes = scoped.flatMap((report) => report.notes);

  const checksRun = scoped.reduce((sum, report) => sum + report.checksRun, 0);
  const checksPassed = scoped.reduce((sum, report) => sum + report.checksPassed, 0);

  const verdict =
    scoped.length === 0
      ? 'BLOCKED'
      : scoped.some((report) => report.verdict === 'FAIL')
        ? 'FAIL'
        : scoped.some((report) => report.verdict === 'BLOCKED')
          ? 'BLOCKED'
          : 'PASS';

  if (scoped.length === 0) {
    failureCodes.push('MISSING_DIMENSION_COVERAGE');
    notes.push(`No reports found for required dimension ${dimension}.`);
  }

  return {
    dimension,
    verdict,
    checksRun,
    checksPassed,
    checkResults,
    failureCodes,
    notes,
  };
}
