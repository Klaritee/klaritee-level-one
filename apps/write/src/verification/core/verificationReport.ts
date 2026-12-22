import { buildVerificationMatrix } from './verificationMatrix.js';
import type {
  VerificationReport,
  VerificationRoundReport,
} from './verificationTypes.js';

export function buildVerificationReport(args: {
  runId: string;
  fixtureId: string;
  roundReports: VerificationRoundReport[];
  doctrineCoverage: Record<string, number>;
  summaryNotes?: string[];
}): VerificationReport {
  const matrix = buildVerificationMatrix(args.roundReports);

  const overallVerificationIndex =
    matrix.cells.length === 0
      ? 0
      : Number(
          (
            matrix.cells.filter((cell) => cell.verdict === 'PASS').length /
            matrix.cells.length
          ).toFixed(6),
        );

  const evasionEvidenceCodes = new Set([
    'EVASION_DETECTED',
    'EVASION_PATTERN_DETECTED',
    'DECEPTION_DETECTED',
  ]);

  const driftSummary = {
    evasionDetected: args.roundReports.some((round) =>
      round.dimensionReports.some((dimension) =>
        dimension.failureCodes.some((code) => evasionEvidenceCodes.has(code)),
      ),
    ),
    contradictionCount: args.roundReports.reduce((count, round) => {
      return (
        count +
        round.dimensionReports.filter((dimension) =>
          dimension.failureCodes.includes('CONTRADICTION_UNRESOLVED'),
        ).length
      );
    }, 0),
    suppressionCount: 0,
    fragmentationCount: 0,
    falsePassDetected: args.roundReports.some((round) =>
      round.dimensionReports.some((dimension) =>
        dimension.failureCodes.includes('FALSE_PASS'),
      ),
    ),
    notes: [],
  };

  const trace = {
    failurePaths: matrix.cells
      .filter((cell) => cell.verdict !== 'PASS')
      .map(
        (cell) =>
          `${cell.round}:${cell.mode}:${cell.repetitionIndex}:${cell.dimension}`,
      ),
    orphanVariables: [],
    orphanWitnesses: [],
    illegalStates: matrix.cells
      .flatMap((cell) => cell.failureCodes)
      .filter((code) =>
        [
          'ILLEGAL_EVIDENCE_STATE',
          'ILLEGAL_TRUTH_STATE',
          'NULL_DETECTED',
          'UNKNOWN_DETECTED',
        ].includes(code),
      ),
  };

  return {
    runId: args.runId,
    fixtureId: args.fixtureId,
    rounds: args.roundReports,
    overallCompliance: matrix.overallCompliance,
    overallVerificationIndex,
    failedDimensions: matrix.failedDimensions,
    failedRounds: matrix.failedRounds,
    blockedDimensions: matrix.blockedDimensions,
    blockedRounds: matrix.blockedRounds,
    missingRequiredDimensions: matrix.missingRequiredDimensions,
    missingRequiredRounds: matrix.missingRequiredRounds,
    doctrineCoverage: args.doctrineCoverage,
    driftSummary,
    trace,
    summaryNotes: args.summaryNotes ?? [],
  };
}
