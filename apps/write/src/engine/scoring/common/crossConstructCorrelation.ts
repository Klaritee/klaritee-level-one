/**
 * Cross-Construct Correlation (CCC) detector.
 * Identifies adversarial patterns visible only through multi-doctrine weakness combinations.
 * Post-doctrine, bounded, deterministic.
 */

export type CorrelationPattern = {
  pattern: string;
  severity: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  contributingDoctrines: string[];
  confidence: number;
};

export type CorrelationResult = {
  patterns: CorrelationPattern[];
  overallCorrelationRisk: number;
  deceptiveComplianceScore: number;
  falseContinuityScore: number;
  valueShellScore: number;
  readerFraudScore: number;
  structuralGhostScore: number;
  tensionMaskingScore: number;
};

function isWeak(score: number, threshold = 0.45): boolean { return score < threshold; }
function isModeratelyWeak(score: number): boolean { return score >= 0.25 && score < 0.50; }

export function detectCrossConstructCorrelation(scores: {
  ILS: number; RTI: number; CTS: number; ESG: number;
  OGC: number; RPI: number; NTI: number; FVR: number;
}): CorrelationResult {
  const patterns: CorrelationPattern[] = [];
  const clamp = (v: number) => Math.max(0, Math.min(1, v));

  // DECEPTIVE_COMPLIANCE: moderate weakness across RTI + OGC + CTS + ILS
  const deceptiveComplianceScore = clamp(
    (isModeratelyWeak(scores.RTI) ? 0.25 : 0) +
    (isModeratelyWeak(scores.OGC) ? 0.20 : 0) +
    (isModeratelyWeak(scores.CTS) ? 0.20 : 0) +
    (isModeratelyWeak(scores.ILS) ? 0.15 : 0) +
    (isModeratelyWeak(scores.NTI) ? 0.10 : 0) +
    (isModeratelyWeak(scores.RPI) ? 0.10 : 0)
  );
  if (deceptiveComplianceScore >= 0.50) {
    patterns.push({ pattern: 'DECEPTIVE_COMPLIANCE', severity: deceptiveComplianceScore >= 0.75 ? 'CRITICAL' : 'HIGH', contributingDoctrines: ['RTI', 'OGC', 'CTS', 'ILS'], confidence: deceptiveComplianceScore });
  }

  // FALSE_CONTINUITY: CTS weak + ILS moderate + temporal markers without progression
  const falseContinuityScore = clamp(
    (isWeak(scores.CTS) ? 0.35 : (isModeratelyWeak(scores.CTS) ? 0.20 : 0)) +
    (isModeratelyWeak(scores.ILS) ? 0.25 : 0) +
    (isWeak(scores.NTI) ? 0.20 : 0) +
    (isModeratelyWeak(scores.RPI) ? 0.20 : 0)
  );
  if (falseContinuityScore >= 0.45) {
    patterns.push({ pattern: 'FALSE_CONTINUITY', severity: falseContinuityScore >= 0.70 ? 'HIGH' : 'MODERATE', contributingDoctrines: ['CTS', 'ILS', 'NTI'], confidence: falseContinuityScore });
  }

  // VALUE_SHELL: ILS moderate + RTI weak + OGC weak + high FVR
  const valueShellScore = clamp(
    (isModeratelyWeak(scores.ILS) ? 0.20 : 0) +
    (isWeak(scores.RTI) ? 0.25 : 0) +
    (isWeak(scores.OGC) ? 0.25 : 0) +
    (scores.FVR > 1.0 ? 0.30 : (scores.FVR > 0.5 ? 0.15 : 0))
  );
  if (valueShellScore >= 0.45) {
    patterns.push({ pattern: 'VALUE_SHELL', severity: valueShellScore >= 0.70 ? 'HIGH' : 'MODERATE', contributingDoctrines: ['ILS', 'RTI', 'OGC', 'FVR'], confidence: valueShellScore });
  }

  // READER_FRAUD: RPI weak + ESG weak + RTI moderate
  const readerFraudScore = clamp(
    (isWeak(scores.RPI) ? 0.30 : (isModeratelyWeak(scores.RPI) ? 0.15 : 0)) +
    (isWeak(scores.ESG) ? 0.25 : (isModeratelyWeak(scores.ESG) ? 0.15 : 0)) +
    (isModeratelyWeak(scores.RTI) ? 0.25 : 0) +
    (isModeratelyWeak(scores.NTI) ? 0.20 : 0)
  );
  if (readerFraudScore >= 0.45) {
    patterns.push({ pattern: 'READER_FRAUD', severity: readerFraudScore >= 0.70 ? 'HIGH' : 'MODERATE', contributingDoctrines: ['RPI', 'ESG', 'RTI'], confidence: readerFraudScore });
  }

  // STRUCTURAL_GHOST: ILS weak + NTI weak + OGC weak
  const structuralGhostScore = clamp(
    (isWeak(scores.ILS) ? 0.25 : 0) +
    (isWeak(scores.NTI) ? 0.30 : 0) +
    (isWeak(scores.OGC) ? 0.25 : 0) +
    (isWeak(scores.RTI) ? 0.20 : 0)
  );
  if (structuralGhostScore >= 0.50) {
    patterns.push({ pattern: 'STRUCTURAL_GHOST', severity: 'HIGH', contributingDoctrines: ['ILS', 'NTI', 'OGC'], confidence: structuralGhostScore });
  }

  // TENSION_MASKING: NTI weak + ESG moderate + OGC moderate
  const tensionMaskingScore = clamp(
    (isWeak(scores.NTI) ? 0.35 : (isModeratelyWeak(scores.NTI) ? 0.20 : 0)) +
    (isModeratelyWeak(scores.ESG) ? 0.25 : 0) +
    (isModeratelyWeak(scores.OGC) ? 0.20 : 0) +
    (isModeratelyWeak(scores.CTS) ? 0.20 : 0)
  );
  if (tensionMaskingScore >= 0.45) {
    patterns.push({ pattern: 'TENSION_MASKING', severity: tensionMaskingScore >= 0.70 ? 'HIGH' : 'MODERATE', contributingDoctrines: ['NTI', 'ESG', 'OGC'], confidence: tensionMaskingScore });
  }

  const overallCorrelationRisk = clamp(Math.max(deceptiveComplianceScore, falseContinuityScore, valueShellScore, readerFraudScore, structuralGhostScore, tensionMaskingScore));

  return { patterns, overallCorrelationRisk, deceptiveComplianceScore, falseContinuityScore, valueShellScore, readerFraudScore, structuralGhostScore, tensionMaskingScore };
}
