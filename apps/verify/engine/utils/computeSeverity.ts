// engine/utils/computeSeverity.ts
// Klaritee Verify — Severity Computation
// BSS calculation → severity band mapping.

import {
  SEVERITY,
  SEVERITY_BANDS,
  SEVERITY_ORDER,
  CRITICAL_ELIGIBLE,
} from "@/engine/config/detectorRegistry";
import type { SeverityLevel } from "@/engine/config/detectorRegistry";
import type { ProcessedFlag, ScoredFlag } from "@/engine/config/types";

const DEFAULT_BSS_WEIGHTS = {
  triggerStrength: 0.30,
  scopeMatch: 0.20,
  proximitySupportAbsence: 0.25,
  actionPressure: 0.10,
  roleMismatchPenalty: 0.15,
};

export function computeFlagSeverity(flag: ProcessedFlag): ScoredFlag {
  if (flag.suppressed) {
    return { ...flag, bss: 0, severity: SEVERITY.NONE as SeverityLevel, severityNumeric: 0 };
  }

  if (flag.severityOverride) {
    const bss = severityToBSS(flag.severityOverride);
    return {
      ...flag,
      bss,
      severity: flag.severityOverride,
      severityNumeric: SEVERITY_ORDER[flag.severityOverride] || 0,
    };
  }

  const signals = {
    triggerStrength: flag.triggerStrength ?? flag.confidence ?? 0.5,
    scopeMatch: flag.scopeMatch ?? 0.5,
    proximitySupportAbsence: flag.proximitySupportAbsence ?? 0.5,
    actionPressure: flag.actionPressure ?? 0,
    roleMismatchPenalty: flag.roleMismatchPenalty ?? 0,
  };

  const w = DEFAULT_BSS_WEIGHTS;
  const totalWeight =
    w.triggerStrength + w.scopeMatch + w.proximitySupportAbsence + w.actionPressure + w.roleMismatchPenalty;

  const bss = clamp(
    (w.triggerStrength * clamp(signals.triggerStrength) +
      w.scopeMatch * clamp(signals.scopeMatch) +
      w.proximitySupportAbsence * clamp(signals.proximitySupportAbsence) +
      w.actionPressure * clamp(signals.actionPressure) +
      w.roleMismatchPenalty * clamp(signals.roleMismatchPenalty)) /
      totalWeight
  );

  let severity = bssToSeverity(bss);

  if (severity === SEVERITY.CRITICAL && !CRITICAL_ELIGIBLE.includes(flag.detectorId)) {
    severity = SEVERITY.HIGH as SeverityLevel;
  }

  if (flag.baseSeverity && SEVERITY_ORDER[severity] > SEVERITY_ORDER[flag.baseSeverity]) {
    severity = flag.baseSeverity;
  }

  return {
    ...flag,
    bss,
    severity,
    severityNumeric: SEVERITY_ORDER[severity] || 0,
  };
}

export function computeAllSeverities(flags: ProcessedFlag[]): ScoredFlag[] {
  return flags.map((f) => computeFlagSeverity(f));
}

function bssToSeverity(bss: number): SeverityLevel {
  if (bss < SEVERITY_BANDS.LOW[0]) return SEVERITY.NONE as SeverityLevel;
  if (bss <= SEVERITY_BANDS.LOW[1]) return SEVERITY.LOW as SeverityLevel;
  if (bss <= SEVERITY_BANDS.MED[1]) return SEVERITY.MED as SeverityLevel;
  if (bss <= SEVERITY_BANDS.HIGH[1]) return SEVERITY.HIGH as SeverityLevel;
  return SEVERITY.CRITICAL as SeverityLevel;
}

function severityToBSS(severity: SeverityLevel): number {
  const midpoints: Record<string, number> = {
    NONE: 0, INFO: 0.10, LOW: 0.30, MED: 0.50, HIGH: 0.70, CRITICAL: 0.90,
  };
  return midpoints[severity] || 0;
}

function clamp(value: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, value));
}