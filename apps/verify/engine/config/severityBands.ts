// engine/config/severityBands.ts
// ============================================================
// BSS → Severity conversion and penalty multipliers
// ============================================================

import type { SeverityLevel } from './types';

/**
 * Convert a Base Severity Score (0-1) to a SeverityLevel.
 * Fixed deterministic bands — no ML, no guessing.
 */
export function bssToSeverity(bss: number): SeverityLevel {
  if (bss < 0.20) return 'NONE';
  if (bss < 0.40) return 'LOW';
  if (bss < 0.60) return 'MED';
  if (bss < 0.80) return 'HIGH';
  return 'CRITICAL';
}

/**
 * Severity multipliers for penalty calculation.
 * Penalty = DetectorWeight × SeverityMultiplier × BSS
 */
export const SEVERITY_MULTIPLIERS: Record<SeverityLevel, number> = {
  NONE: 0,
  INFO: 0,
  LOW: 0.75,
  MED: 2.0,
  HIGH: 5.0,
  CRITICAL: 10.0,
};

/**
 * Composite score formula weights.
 * Structural and Evidence carry equal weight (40% each).
 * Exposure is 20% — rhetoric matters but less than substance.
 * Headline Risk is ZERO — separate channel entirely.
 */
export const COMPOSITE_WEIGHTS = {
  structural: 0.40,
  evidence: 0.40,
  exposure: 0.20,
  headline_risk: 0.00,  // Never contributes to composite
} as const;

/**
 * Only these detectors can reach CRITICAL severity.
 * Everything else caps at HIGH.
 */
export const CRITICAL_ELIGIBLE_CODES = [
  'EXEC_INTERNAL_CONTRADICTION',
  'EXEC_SOURCE_OPACITY',
  'EXEC_INSTITUTIONAL_PROXY',
  'EXEC_FALSE_PRECISION',
  'EXEC_DATA_WINDOW_MANIPULATION',
  'EXEC_BASELINE_SHIFT',
] as const;
