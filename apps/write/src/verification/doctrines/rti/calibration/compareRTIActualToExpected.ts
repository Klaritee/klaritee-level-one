import { classifyRTIBatonHealth, BatonHealth } from './classifyRTIBatonHealth';

export interface FixtureExpectation {
  band: string;
  doctrineTruth: string;
  variables: Record<string, { truth: string; minScore?: number; maxScore?: number }>;
  reasonCodesShouldInclude: string[];
  reasonCodesShouldNotInclude: string[];
  batonHealth: BatonHealth;
}

export interface FixtureMismatch {
  field: string;
  expected: string;
  actual: string;
}

export interface FixtureComparisonResult {
  fixtureId: string;
  family: string;
  pass: boolean;
  mismatches: FixtureMismatch[];
  actualBand: string;
  actualTruth: string;
  actualBatonHealth: BatonHealth;
}

export function compareRTIActualToExpected(
  fixtureId: string,
  family: string,
  expected: FixtureExpectation,
  actual: {
    doctrinePacket: {
      band: { id: string };
      doctrineTruthState: string;
      doctrineReasonCodes: string[];
      baton: {
        exchangeLegitimacyState: number;
        askSupportState: number;
        agencyIntegrityState: number;
        frictionProfile: number;
        reciprocityDebtState: number;
      };
    };
    variables: Record<string, { score: number; truthState: string }>;
  },
): FixtureComparisonResult {
  const mismatches: FixtureMismatch[] = [];

  // Band
  if (actual.doctrinePacket.band.id !== expected.band) {
    mismatches.push({ field: 'band', expected: expected.band, actual: actual.doctrinePacket.band.id });
  }

  // Doctrine truth
  if (actual.doctrinePacket.doctrineTruthState !== expected.doctrineTruth) {
    mismatches.push({ field: 'doctrineTruth', expected: expected.doctrineTruth, actual: actual.doctrinePacket.doctrineTruthState });
  }

  // Variables
  for (const [varKey, varExpected] of Object.entries(expected.variables)) {
    const varActual = actual.variables[varKey.toLowerCase()];
    if (!varActual) {
      mismatches.push({ field: `variable.${varKey}.exists`, expected: 'present', actual: 'missing' });
      continue;
    }
    if (varActual.truthState !== varExpected.truth) {
      mismatches.push({ field: `variable.${varKey}.truth`, expected: varExpected.truth, actual: varActual.truthState });
    }
    if (varExpected.minScore !== undefined && varActual.score < varExpected.minScore) {
      mismatches.push({ field: `variable.${varKey}.minScore`, expected: `>=${varExpected.minScore}`, actual: varActual.score.toFixed(3) });
    }
    if (varExpected.maxScore !== undefined && varActual.score > varExpected.maxScore) {
      mismatches.push({ field: `variable.${varKey}.maxScore`, expected: `<=${varExpected.maxScore}`, actual: varActual.score.toFixed(3) });
    }
  }

  // Reason codes should include
  for (const code of expected.reasonCodesShouldInclude) {
    if (!actual.doctrinePacket.doctrineReasonCodes.includes(code)) {
      mismatches.push({ field: `reasonCode.missing`, expected: code, actual: 'absent' });
    }
  }

  // Reason codes should NOT include
  for (const code of expected.reasonCodesShouldNotInclude) {
    if (actual.doctrinePacket.doctrineReasonCodes.includes(code)) {
      mismatches.push({ field: `reasonCode.illegal`, expected: `not ${code}`, actual: 'present' });
    }
  }

  // Baton health
  const actualBatonHealth = classifyRTIBatonHealth(actual.doctrinePacket.baton);
  if (actualBatonHealth !== expected.batonHealth) {
    mismatches.push({ field: 'batonHealth', expected: expected.batonHealth, actual: actualBatonHealth });
  }

  return {
    fixtureId,
    family,
    pass: mismatches.length === 0,
    mismatches,
    actualBand: actual.doctrinePacket.band.id,
    actualTruth: actual.doctrinePacket.doctrineTruthState,
    actualBatonHealth,
  };
}
