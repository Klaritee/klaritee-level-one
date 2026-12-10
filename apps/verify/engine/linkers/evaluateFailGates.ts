// engine/linkers/evaluateFailGates.ts
// Klaritee Verify — Deterministic Fail Gate Engine
// NO compound severity threshold guessing. Explicit gates only.

import { SEVERITY, SEVERITY_ORDER } from "@/engine/config/detectorRegistry";
import type { ScoredFlag, FailGateResult, FailGateEvaluation } from "@/engine/config/types";

// ─── GATE FUNCTIONS ─────────────────────────────────────────────

type GateFn = (flags: ScoredFlag[]) => FailGateResult;

function failGate1(flags: ScoredFlag[]): FailGateResult {
  const contradiction = flags.find(
    (f) =>
      f.detectorId === "EXEC_INTERNAL_CONTRADICTION" &&
      f.severity === SEVERITY.CRITICAL &&
      !f.suppressed
  );
  if (contradiction) {
    return {
      triggered: true,
      gateId: "FAIL_GATE_1",
      name: "Structural CRITICAL",
      reason: "Scope-confirmed internal contradiction at CRITICAL severity",
      triggeringFlags: [contradiction.detectorId],
    };
  }
  return { triggered: false, gateId: "FAIL_GATE_1" };
}

function failGate2(flags: ScoredFlag[]): FailGateResult {
  const criticalEvidenceDetectors = [
    "EXEC_SOURCE_OPACITY",
    "EXEC_INSTITUTIONAL_PROXY",
    "EXEC_FALSE_PRECISION",
  ];
  const hit = flags.find(
    (f) =>
      criticalEvidenceDetectors.includes(f.detectorId) &&
      f.severity === SEVERITY.CRITICAL &&
      !f.suppressed
  );
  if (hit) {
    return {
      triggered: true,
      gateId: "FAIL_GATE_2",
      name: "Evidence CRITICAL",
      reason: `${hit.detectorId} at CRITICAL severity after suppression gates`,
      triggeringFlags: [hit.detectorId],
    };
  }
  return { triggered: false, gateId: "FAIL_GATE_2" };
}

function failGate3(flags: ScoredFlag[]): FailGateResult {
  const active = flags.filter((f) => !f.suppressed);

  const hasUrgencyOrFear = active.some(
    (f) =>
      ["EXEC_MANUFACTURED_URGENCY", "EXEC_FEAR_OR_GREED_TRIGGER"].includes(f.detectorId) &&
      SEVERITY_ORDER[f.severity] >= SEVERITY_ORDER[SEVERITY.HIGH]
  );
  const hasConsensusOrDismissive = active.some(
    (f) =>
      ["EXEC_CONSENSUS_MANUFACTURING", "EXEC_DISMISSIVE_LABELING"].includes(f.detectorId) &&
      SEVERITY_ORDER[f.severity] >= SEVERITY_ORDER[SEVERITY.HIGH]
  );
  const hasConfidenceOverlay = active.some(
    (f) =>
      f.detectorId === "EXEC_CONFIDENCE_OVERLAY" &&
      SEVERITY_ORDER[f.severity] >= SEVERITY_ORDER[SEVERITY.MED]
  );

  if (hasUrgencyOrFear && hasConsensusOrDismissive && hasConfidenceOverlay) {
    const triggeringFlags = active
      .filter((f) =>
        [
          "EXEC_MANUFACTURED_URGENCY",
          "EXEC_FEAR_OR_GREED_TRIGGER",
          "EXEC_CONSENSUS_MANUFACTURING",
          "EXEC_DISMISSIVE_LABELING",
          "EXEC_CONFIDENCE_OVERLAY",
        ].includes(f.detectorId)
      )
      .map((f) => f.detectorId);
    return {
      triggered: true,
      gateId: "FAIL_GATE_3",
      name: "Compound Manipulation",
      reason: "Urgency/Fear + Consensus/Dismissive + Confidence Overlay = coordinated pressure pattern",
      triggeringFlags,
    };
  }
  return { triggered: false, gateId: "FAIL_GATE_3" };
}

function failGate4(flags: ScoredFlag[]): FailGateResult {
  const active = flags.filter((f) => !f.suppressed);
  const hasDataWindow = active.some(
    (f) =>
      f.detectorId === "EXEC_DATA_WINDOW_MANIPULATION" &&
      SEVERITY_ORDER[f.severity] >= SEVERITY_ORDER[SEVERITY.HIGH]
  );
  const hasBaselineShift = active.some(
    (f) =>
      f.detectorId === "EXEC_BASELINE_SHIFT" &&
      SEVERITY_ORDER[f.severity] >= SEVERITY_ORDER[SEVERITY.HIGH]
  );
  if (hasDataWindow && hasBaselineShift) {
    return {
      triggered: true,
      gateId: "FAIL_GATE_4",
      name: "Comparative Integrity Collapse",
      reason: "Data window manipulation + baseline shift = comparative integrity broken",
      triggeringFlags: ["EXEC_DATA_WINDOW_MANIPULATION", "EXEC_BASELINE_SHIFT"],
    };
  }
  return { triggered: false, gateId: "FAIL_GATE_4" };
}

function failGate5(flags: ScoredFlag[]): FailGateResult {
  const active = flags.filter((f) => !f.suppressed);
  const hasSmokescreen = active.some(
    (f) =>
      f.detectorId === "EXEC_LANGUAGE_COMPLEXITY_SMOKESCREEN" &&
      SEVERITY_ORDER[f.severity] >= SEVERITY_ORDER[SEVERITY.HIGH]
  );
  const hasOpacity = active.some(
    (f) =>
      f.detectorId === "EXEC_SOURCE_OPACITY" &&
      SEVERITY_ORDER[f.severity] >= SEVERITY_ORDER[SEVERITY.MED]
  );
  if (hasSmokescreen && hasOpacity) {
    return {
      triggered: true,
      gateId: "FAIL_GATE_5",
      name: "Opaque Persuasion",
      reason: "Language complexity smokescreen + source opacity = obfuscation pattern",
      triggeringFlags: ["EXEC_LANGUAGE_COMPLEXITY_SMOKESCREEN", "EXEC_SOURCE_OPACITY"],
    };
  }
  return { triggered: false, gateId: "FAIL_GATE_5" };
}

// ─── GATE REGISTRY ──────────────────────────────────────────────

export const FAIL_GATES: Record<string, GateFn> = {
  FAIL_GATE_1: failGate1,
  FAIL_GATE_2: failGate2,
  FAIL_GATE_3: failGate3,
  FAIL_GATE_4: failGate4,
  FAIL_GATE_5: failGate5,
};

// ─── MAIN EVALUATION ────────────────────────────────────────────

export function evaluateFailGates(
  flags: ScoredFlag[],
  options: {
    enabledGates?: string[];
    gateOverrides?: Record<string, GateFn>;
  } = {}
): FailGateEvaluation {
  const enabledGates = options.enabledGates || Object.keys(FAIL_GATES);
  const allGates = { ...FAIL_GATES, ...options.gateOverrides };

  const results: FailGateResult[] = [];
  let failed = false;

  for (const gateId of enabledGates) {
    const gateFn = allGates[gateId];
    if (!gateFn) continue;

    const result = gateFn(flags);
    results.push(result);
    if (result.triggered) failed = true;
  }

  return {
    failed,
    gatesTriggered: results.filter((r) => r.triggered),
    gatesEvaluated: results.map((r) => ({
      gateId: r.gateId,
      triggered: r.triggered,
      name: r.name || r.gateId,
      reason: r.reason || null,
    })),
  };
}