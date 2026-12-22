import { extractRTIInputFromText } from '../../../../focus/admin/rti-lab/textToRTIInput';
import { runRTIEngine } from '../engine/runRTIEngine';
import { compareRTIActualToExpected, FixtureComparisonResult } from './compareRTIActualToExpected';

export interface CalibrationFixture {
  fixtureId: string;
  family: string;
  text: string;
  expected: {
    band: string;
    doctrineTruth: string;
    variables: Record<string, { truth: string; minScore?: number; maxScore?: number }>;
    reasonCodesShouldInclude: string[];
    reasonCodesShouldNotInclude: string[];
    batonHealth: 'healthy' | 'mixed' | 'degraded';
  };
}

export interface CalibrationReport {
  totalFixtures: number;
  passed: number;
  failed: number;
  passRate: number;
  results: FixtureComparisonResult[];
  failuresByFamily: Record<string, number>;
  failuresByVariable: Record<string, number>;
  failuresByField: Record<string, number>;
}

export function runRTICalibration(corpus: CalibrationFixture[]): CalibrationReport {
  const results: FixtureComparisonResult[] = [];

  for (const fixture of corpus) {
    const { contract, trace } = extractRTIInputFromText(fixture.text);
    const engineResult = runRTIEngine(contract, {
      rawInput: trace.normalization.rawInput,
      canonicalInput: trace.normalization.canonicalInput,
      normalizedInput: trace.normalization.normalizedInput,
      transformationApplied: trace.normalization.rawInput !== trace.normalization.canonicalInput,
    });

    const comparison = compareRTIActualToExpected(
      fixture.fixtureId,
      fixture.family,
      fixture.expected,
      {
        doctrinePacket: engineResult.doctrinePacket,
        variables: engineResult.variables as unknown as Record<string, { score: number; truthState: string }>,
      },
    );
    results.push(comparison);
  }

  const passed = results.filter(r => r.pass).length;
  const failed = results.filter(r => !r.pass).length;

  const failuresByFamily: Record<string, number> = {};
  const failuresByVariable: Record<string, number> = {};
  const failuresByField: Record<string, number> = {};

  for (const r of results.filter(r => !r.pass)) {
    failuresByFamily[r.family] = (failuresByFamily[r.family] ?? 0) + 1;
    for (const m of r.mismatches) {
      failuresByField[m.field] = (failuresByField[m.field] ?? 0) + 1;
      const varMatch = m.field.match(/^variable\.(\w+)\./);
      if (varMatch) {
        failuresByVariable[varMatch[1]] = (failuresByVariable[varMatch[1]] ?? 0) + 1;
      }
    }
  }

  return {
    totalFixtures: corpus.length,
    passed,
    failed,
    passRate: passed / corpus.length,
    results,
    failuresByFamily,
    failuresByVariable,
    failuresByField,
  };
}
