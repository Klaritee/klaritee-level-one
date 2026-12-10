// engine/pipeline.ts
// Klaritee Verify — Engine Pipeline Orchestrator
//
// Chains all stages in order:
//   1. Discourse-role classification
//   2. Interlock & suppression
//   3. Severity computation
//   4. Fail gate evaluation
//   5. Score computation
//   6. Checklist generation (NEW)
//
// Input:  Raw flags (from normalizer) + document context
// Output: Complete scoring result with verdicts, flags, checklist, and audit trail

import { classifyAllSpans } from "@/engine/extractors/discourseRole";
import { applyInterlocks } from "@/engine/linkers/applyInterlocks";
import { computeAllSeverities } from "@/engine/utils/computeSeverity";
import { evaluateFailGates } from "@/engine/linkers/evaluateFailGates";
import { computeScores, DEFAULT_WEIGHTS } from "@/engine/utils/computeScores";
import { generateChecklist, ChecklistItem } from "@/engine/utils/checklist-generator";
import type { RawFlag, DocumentContext, PipelineOptions, EngineResult } from "@/engine/config/types";

const ENGINE_VERSION = "1.0.0";

export function runEngine(
  rawFlags: RawFlag[],
  context: DocumentContext = {},
  options: PipelineOptions = {}
): EngineResult {
  if (!Array.isArray(rawFlags)) {
    throw new Error("rawFlags must be an array");
  }

  // Stage 1: Discourse-Role Classification
  const classifiedFlags = classifyAllSpans(rawFlags);

  // Stage 2: Interlock & Suppression
  const interlockedFlags = applyInterlocks(classifiedFlags, context);

  // Stage 3: Severity Computation
  const scoredFlags = computeAllSeverities(interlockedFlags);

  // Stage 4: Fail Gate Evaluation
  const failGateResult = evaluateFailGates(scoredFlags, {
    enabledGates: options.enabledGates,
    gateOverrides: options.gateOverrides,
  });

  // Stage 5: Score Computation
  const result = computeScores(scoredFlags, failGateResult, {
    weights: options.weights || DEFAULT_WEIGHTS,
    verdictBands: options.verdictBands,
  });

  // Stage 6: Checklist Generation (NEW)
  // Convert scored flags to the format expected by checklist generator
  const flagsForChecklist = scoredFlags
    .filter((f) => !f.suppressed)
    .map((f) => ({
      code: f.detectorId,
      severity: mapSeverityLevel(f.severity),
      score: f.bss || 0,
      evidence_snippet: f.spans?.[0]?.text,
    }));

  const documentType = context.documentMeta?.type || "default";
  const checklist = generateChecklist(flagsForChecklist, documentType);

  const engineTime = 0;

  return {
    ...result,

    // Include checklist in output
    checklist,

    flags: scoredFlags.map((f) => ({
      detectorId: f.detectorId,
      severity: f.severity,
      bss: f.bss,
      suppressed: f.suppressed,
      suppressionReason: f.suppressionReason,
      discourseRole: f.discourseRole,
      interlockApplied: f.interlockApplied,
      spans: (f.spans || []).map((s) => ({
        text: s.text,
        discourseRole: s.discourseRole,
      })),
    })),

    audit: {
      engineVersion: ENGINE_VERSION,
      pipelineStages: [
        "discourse_role_classification",
        "interlock_suppression",
        "severity_computation",
        "fail_gate_evaluation",
        "score_computation",
        "checklist_generation",
      ],
      engineTimeMs: engineTime,
      context: {
        authorIsReportingOwnOrg: context.authorIsReportingOwnOrg || false,
        hasCallToAction: context.hasCallToAction || false,
        hasRiskDisclosureElsewhere: context.hasRiskDisclosureElsewhere || false,
        documentType: documentType,
      },
    },
  };
}

/**
 * Maps internal severity levels to checklist-expected format
 */
function mapSeverityLevel(severity: number | string): "CRITICAL" | "HIGH" | "MED" | "LOW" {
  if (typeof severity === "string") {
    const upper = severity.toUpperCase();
    if (upper === "CRITICAL" || upper === "HIGH" || upper === "MED" || upper === "LOW") {
      return upper as "CRITICAL" | "HIGH" | "MED" | "LOW";
    }
  }
  
  if (typeof severity === "number") {
    if (severity >= 0.8) return "CRITICAL";
    if (severity >= 0.6) return "HIGH";
    if (severity >= 0.4) return "MED";
    return "LOW";
  }
  
  return "MED";
}

/**
 * Convenience: simplified output for API responses.
 */
export function runEngineSimple(
  rawFlags: RawFlag[],
  context: DocumentContext = {},
  options: PipelineOptions = {}
) {
  const result = runEngine(rawFlags, context, options);

  return {
    composite: result.scores.composite,
    structural: result.scores.structural,
    evidence: result.scores.evidence,
    exposure: result.scores.exposure,
    verdict: result.verdict.label,
    verdictDescription: result.verdict.description,
    failed: result.failGates.failed,
    flagSummary: result.flagSummary,
    activeFlags: result.activeFlags,
    suppressedFlags: result.suppressedFlags,
    // Include checklist in simple output
    checklist: result.checklist,
  };
}