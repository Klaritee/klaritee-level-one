/**
 * RTI Core Constants — Single source of authority for all RTI weights and thresholds.
 * All RTI formula files must import from here. No hardcoded weight duplication allowed.
 */

export const RTI_DOCTRINE_ID = 'RTI' as const;
export const RTI_DOCTRINE_VERSION = '1.0.0';

export const RTI_BASE_WEIGHTS = {
  VBA: 0.30,
  RR: 0.20,
  AP: 0.20,
  LFM: 0.15,
  AR: 0.15,
} as const;

export const RTI_RISK_WEIGHTS = {
  AD: 0.20,
  EP: 0.20,
} as const;

export const RTI_SUPPORT_WEIGHTS = {
  OF: 0.10,
  PV: 0.10,
} as const;

export const RTI_THRESHOLDS = {
  evidence: {
    strong: 0.30,
    weak: 0.60,
    severe: 0.80,
  },
  truth: {
    trueMax: 0.40,
    blockedMin: 0.80,
  },
  resolutionClass: {
    critical: 0.80,
    high: 0.60,
    medium: 0.35,
  },
} as const;

export const RTI_VARIABLE_SEVERITY_THRESHOLD = {
  low: 0.30,
  medium: 0.50,
  high: 0.70,
  severe: 0.85,
} as const;
