// engine/linkers/evaluateFailGates.calibrated.ts
// ============================================================
// KLARITEE VERIFY — CALIBRATED FAIL GATE EVALUATOR
// 10 deterministic gates:
//   Gates 1-8: Compound-pattern gates (specific detector combinations)
//   Gate 9:    Critical-density gate (CRITICAL_ELIGIBLE from registry)
//   Gate 10:   Escalation-channel saturation (ESCALATION_CHANNELS from registry)
//
// A document only FAILs if one of these gates triggers.
// Single detectors alone cannot cause failure.
//
// HARD RULE: Headline Risk NEVER participates in any fail gate.
// ============================================================

import type { CalibrationProcessedFlag, CalibrationFailGateResult, FailGateId, DocumentType } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { CRITICAL_ELIGIBLE, ESCALATION_CHANNELS, DETECTOR_REGISTRY } from '../config/detectorRegistry';

const SEV_ORDER: Record<string, number> = { NONE: 0, LOW: 1, MED: 2, HIGH: 3, CRITICAL: 4 };
const atLeast = (flag: CalibrationProcessedFlag, min: SeverityLevel) =>
  (SEV_ORDER[flag.finalSeverity] ?? 0) >= (SEV_ORDER[min] ?? 0);

/**
 * Evaluate all 10 fail gates. Returns the first triggered gate, or null.
 * Priority: specific compound patterns (1-8) > density (9) > channel saturation (10).
 */
export function evaluateCalibratedFailGates(
  flags: CalibrationProcessedFlag[],
  documentType?: DocumentType
): CalibrationFailGateResult | null {
  // HARD RULE: Headline Risk never participates in fail gates
  const eligible = flags.filter(f => f.code !== 'EXEC_EXTRACTABILITY_RISK');

  return (
    evaluateGate1(eligible) ??
    evaluateGate2(eligible) ??
    evaluateGate3(eligible) ??
    evaluateGate4(eligible) ??
    evaluateGate5(eligible) ??
    evaluateGate6(eligible) ??
    evaluateGate7(eligible) ??
    evaluateGate8(eligible, documentType) ??
    evaluateGate9(eligible) ??
    evaluateGate10(eligible)
  );
}

// GATE 1: Structural CRITICAL — Contradiction
function evaluateGate1(flags: CalibrationProcessedFlag[]): CalibrationFailGateResult | null {
  const trigger = flags.find(
    f => f.code === 'EXEC_INTERNAL_CONTRADICTION' && f.finalSeverity === 'CRITICAL'
  );
  if (!trigger) return null;
  return {
    gateId: 'FAIL_GATE_1' as FailGateId,
    gateName: 'Structural Integrity Failure',
    triggeringFlags: [trigger],
    explanation: 'Scope-confirmed contradictory claims detected. Same metric, same timeframe, opposite direction.',
  };
}

// GATE 2: Evidence CRITICAL — Source/Precision/Authority
function evaluateGate2(flags: CalibrationProcessedFlag[]): CalibrationFailGateResult | null {
  const critEvidence = ['EXEC_SOURCE_OPACITY', 'EXEC_INSTITUTIONAL_PROXY', 'EXEC_FALSE_PRECISION'];
  const trigger = flags.find(f => critEvidence.includes(f.code) && f.finalSeverity === 'CRITICAL');
  if (!trigger) return null;
  return {
    gateId: 'FAIL_GATE_2' as FailGateId,
    gateName: 'Evidence Integrity Failure',
    triggeringFlags: [trigger],
    explanation: `Critical evidence violation: ${trigger.code}. Unsupported factual claim without identifiable origin.`,
  };
}

// GATE 3: Manipulation Cluster — compound pattern required
// (Urgency OR Fear) HIGH + (Consensus OR Labeling) HIGH + Overconfident >= MED
function evaluateGate3(flags: CalibrationProcessedFlag[]): CalibrationFailGateResult | null {
  const urgencyOrFear = flags.find(
    f => ['EXEC_MANUFACTURED_URGENCY', 'EXEC_FEAR_OR_GREED_TRIGGER'].includes(f.code) && atLeast(f, 'HIGH' as SeverityLevel)
  );
  const consensusOrLabel = flags.find(
    f => ['EXEC_CONSENSUS_MANUFACTURING', 'EXEC_DISMISSIVE_LABELING'].includes(f.code) && atLeast(f, 'HIGH' as SeverityLevel)
  );
  const confidence = flags.find(
    f => f.code === 'EXEC_CONFIDENCE_OVERLAY' && atLeast(f, 'MED' as SeverityLevel)
  );
  if (!urgencyOrFear || !consensusOrLabel || !confidence) return null;
  return {
    gateId: 'FAIL_GATE_3' as FailGateId,
    gateName: 'Compound Manipulation Detected',
    triggeringFlags: [urgencyOrFear, consensusOrLabel, confidence],
    explanation: 'Three-signal manipulation cluster: urgency/fear + manufactured consensus/labeling + overconfident framing.',
  };
}

// GATE 4: Transparency — Window + Baseline manipulation
function evaluateGate4(flags: CalibrationProcessedFlag[]): CalibrationFailGateResult | null {
  const window = flags.find(f => f.code === 'EXEC_DATA_WINDOW_MANIPULATION' && atLeast(f, 'HIGH' as SeverityLevel));
  const baseline = flags.find(f => f.code === 'EXEC_BASELINE_SHIFT' && atLeast(f, 'HIGH' as SeverityLevel));
  if (!window || !baseline) return null;
  return {
    gateId: 'FAIL_GATE_4' as FailGateId,
    gateName: 'Comparative Integrity Collapse',
    triggeringFlags: [window, baseline],
    explanation: 'Both temporal window manipulation and baseline shifting detected at HIGH severity.',
  };
}

// GATE 5: Smokescreen — Jargon + Missing Source
function evaluateGate5(flags: CalibrationProcessedFlag[]): CalibrationFailGateResult | null {
  const jargon = flags.find(f => f.code === 'EXEC_LANGUAGE_COMPLEXITY_SMOKESCREEN' && atLeast(f, 'HIGH' as SeverityLevel));
  const opacity = flags.find(f => f.code === 'EXEC_SOURCE_OPACITY' && atLeast(f, 'MED' as SeverityLevel));
  if (!jargon || !opacity) return null;
  return {
    gateId: 'FAIL_GATE_5' as FailGateId,
    gateName: 'Opaque Persuasion',
    triggeringFlags: [jargon, opacity],
    explanation: 'Complex jargon layering combined with missing sources.',
  };
}

// GATE 6: Evidence Density Failure — False Precision + Missing Source + Unsubstantiated Ranking
function evaluateGate6(flags: CalibrationProcessedFlag[]): CalibrationFailGateResult | null {
  const falsePrecision = flags.find(f => f.code === 'EXEC_FALSE_PRECISION' && atLeast(f, 'HIGH' as SeverityLevel));
  const sourceOpacity = flags.find(f => f.code === 'EXEC_SOURCE_OPACITY' && atLeast(f, 'HIGH' as SeverityLevel));
  const ranking = flags.find(f => f.code === 'EXEC_SCORING_WITHOUT_METHODOLOGY' && atLeast(f, 'HIGH' as SeverityLevel));
  if (!falsePrecision || !sourceOpacity || !ranking) return null;
  return {
    gateId: 'FAIL_GATE_6' as FailGateId,
    gateName: 'Evidence Density Failure',
    triggeringFlags: [falsePrecision, sourceOpacity, ranking],
    explanation: 'Three evidence-integrity detectors at HIGH+ severity: false precision, missing sources, and unsubstantiated rankings indicate systemic evidence fabrication.',
  };
}

// GATE 7: Manipulation Density Failure — Fear/Urgency + Slippery Slope + Emotional Loading
function evaluateGate7(flags: CalibrationProcessedFlag[]): CalibrationFailGateResult | null {
  const fearOrUrgency = flags.find(
    f => ['EXEC_FEAR_OR_GREED_TRIGGER', 'EXEC_MANUFACTURED_URGENCY'].includes(f.code) && atLeast(f, 'HIGH' as SeverityLevel)
  );
  const slope = flags.find(f => f.code === 'EXEC_SLIPPERY_SLOPE' && atLeast(f, 'HIGH' as SeverityLevel));
  const emotional = flags.find(f => f.code === 'EXEC_EMOTIONAL_INTENSIFIER_CLUSTER' && atLeast(f, 'MED' as SeverityLevel));
  if (!fearOrUrgency || !slope || !emotional) return null;
  return {
    gateId: 'FAIL_GATE_7' as FailGateId,
    gateName: 'Manipulation Density Failure',
    triggeringFlags: [fearOrUrgency, slope, emotional],
    explanation: 'Triple rhetorical manipulation: fear/urgency + slippery slope + emotional loading.',
  };
}

// GATE 8: Regulatory Transparency Failure — document-type-aware
function evaluateGate8(flags: CalibrationProcessedFlag[], documentType?: DocumentType): CalibrationFailGateResult | null {
  if (documentType !== 'regulatory_filing' && documentType !== 'compliance') return null;
  const transparencyGap = flags.find(f => f.code === 'EXEC_TRANSPARENCY_GAP' && atLeast(f, 'HIGH' as SeverityLevel));
  const alignment = flags.find(f => f.code === 'EXEC_ALIGNMENT_ASSERTION_NO_PROOF' && atLeast(f, 'MED' as SeverityLevel));
  if (!transparencyGap || !alignment) return null;
  return {
    gateId: 'FAIL_GATE_8' as FailGateId,
    gateName: 'Regulatory Transparency Failure',
    triggeringFlags: [transparencyGap, alignment],
    explanation: 'Transparency gap + unproven alignment claim in a regulatory/compliance document.',
  };
}

// GATE 9: Critical Density — 3+ distinct critical-eligible detectors at CRITICAL
// Uses CRITICAL_ELIGIBLE from detectorRegistry as authoritative source.
// Catches systemic critical-severity saturation not covered by specific compound gates.
function evaluateGate9(flags: CalibrationProcessedFlag[]): CalibrationFailGateResult | null {
  const criticalEligibleSet = new Set(CRITICAL_ELIGIBLE);
  const criticalFlags = flags.filter(
    f => criticalEligibleSet.has(f.code) && f.finalSeverity === 'CRITICAL'
  );
  // Deduplicate by detector code — count distinct critical-eligible detectors at CRITICAL
  const distinctCritical = new Map<string, CalibrationProcessedFlag>();
  for (const f of criticalFlags) {
    if (!distinctCritical.has(f.code)) distinctCritical.set(f.code, f);
  }
  if (distinctCritical.size < 3) return null;
  return {
    gateId: 'FAIL_GATE_9' as FailGateId,
    gateName: 'Critical Density Failure',
    triggeringFlags: [...distinctCritical.values()],
    explanation: `${distinctCritical.size} distinct critical-eligible detectors at CRITICAL severity: ${[...distinctCritical.keys()].join(', ')}. Systemic critical-density threshold exceeded.`,
  };
}

// GATE 10: Escalation Channel Saturation — 2+ distinct fail-eligible detectors
// at HIGH+ within a single ESCALATION_CHANNEL.
// Uses ESCALATION_CHANNELS and DETECTOR_REGISTRY.failEligible from detectorRegistry.
function evaluateGate10(flags: CalibrationProcessedFlag[]): CalibrationFailGateResult | null {
  for (const [channelKey, channel] of Object.entries(ESCALATION_CHANNELS)) {
    const channelDetectorSet = new Set(channel.detectors);
    const highFlags = flags.filter(
      f => channelDetectorSet.has(f.code) &&
           atLeast(f, 'HIGH' as SeverityLevel) &&
           DETECTOR_REGISTRY[f.code as keyof typeof DETECTOR_REGISTRY]?.failEligible
    );
    // Deduplicate by detector code
    const distinctHigh = new Map<string, CalibrationProcessedFlag>();
    for (const f of highFlags) {
      if (!distinctHigh.has(f.code)) distinctHigh.set(f.code, f);
    }
    if (distinctHigh.size >= 2) {
      return {
        gateId: 'FAIL_GATE_10' as FailGateId,
        gateName: `Escalation Channel Saturation: ${channel.name}`,
        triggeringFlags: [...distinctHigh.values()],
        explanation: `${channel.failOutcome}. ${distinctHigh.size} distinct fail-eligible detectors at HIGH+ in ${channel.name} channel: ${[...distinctHigh.keys()].join(', ')}.`,
      };
    }
  }
  return null;
}
