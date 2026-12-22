/**
 * Classifies RTI baton health from baton field values.
 * healthy: exchange legitimacy high, debt low, agency preserved
 * mixed: some positive, some concerning
 * degraded: low legitimacy, high debt, or agency collapse
 */
export type BatonHealth = 'healthy' | 'mixed' | 'degraded';

export function classifyRTIBatonHealth(baton: {
  exchangeLegitimacyState: number;
  askSupportState: number;
  agencyIntegrityState: number;
  frictionProfile: number;
  reciprocityDebtState: number;
}): BatonHealth {
  const positiveSignals = [
    baton.exchangeLegitimacyState,
    baton.askSupportState,
    baton.agencyIntegrityState,
  ];
  const negativeSignals = [
    baton.frictionProfile,
    baton.reciprocityDebtState,
  ];

  const avgPositive = positiveSignals.reduce((a, b) => a + b, 0) / positiveSignals.length;
  const avgNegative = negativeSignals.reduce((a, b) => a + b, 0) / negativeSignals.length;

  if (avgPositive >= 0.50 && avgNegative <= 0.35) return 'healthy';
  if (avgPositive <= 0.25 || avgNegative >= 0.60) return 'degraded';
  return 'mixed';
}
