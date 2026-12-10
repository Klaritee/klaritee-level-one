// engine/utils/normalizeFlags.ts
// Klaritee Verify — Detector Output Normalizer
//
// Bridge function that converts the existing detector output shape
// into the RawFlag format expected by the pipeline.
//
// This is the integration seam. Your detectors don't change.
// The pipeline doesn't know about your detectors.
// This function translates between them.

import { SEVERITY } from "@/engine/config/detectorRegistry";
import type { SeverityLevel } from "@/engine/config/detectorRegistry";
import type { RawFlag, EvidenceSpan, Occurrence, ScopeSignature } from "@/engine/config/types";
import type { ContradictionResult, Contradiction } from "@/engine/detectors/contradictions";
import type { ExtractabilityResult } from "@/engine/detectors/extractability";

// ─── INPUT SHAPE (what your detectors currently produce) ────────

type DetectorOutput = {
  detected: boolean;
  severity: number; // 0–1 raw float
  evidence: string[];
  why: string;
  // Optional extended data
  contradictions?: Contradiction[];
  sentences?: any[];
  stats?: any;
};

type DetectorEntry = {
  code: string;
  result: DetectorOutput;
  tags: string[];
};

// ─── V0 → PIPELINE SEVERITY MAPPING ────────────────────────────
//
// v0 severity bands:     LOW 0–0.24 | MED 0.25–0.49 | HIGH 0.50–0.74 | CRITICAL 0.75–1.0
// Pipeline BSS bands:    LOW 0.20–0.39 | MED 0.40–0.59 | HIGH 0.60–0.79 | CRITICAL 0.80–1.0
//
// This function maps v0 severity so that severity bands align 1:1.
// A v0 HIGH (0.55) → pipeline HIGH (0.66), not pipeline MED.

function mapV0SeverityToPipelineBSS(v0Severity: number): number {
  if (v0Severity <= 0) return 0;
  if (v0Severity < 0.10) {
    // Below v0 LOW threshold → INFO range (0.05–0.19)
    return 0.05 + (v0Severity / 0.10) * 0.14;
  }
  if (v0Severity < 0.25) {
    // v0 LOW (0.10–0.24) → pipeline LOW (0.20–0.39)
    return 0.20 + ((v0Severity - 0.10) / 0.15) * 0.19;
  }
  if (v0Severity < 0.50) {
    // v0 MED (0.25–0.49) → pipeline MED (0.40–0.59)
    return 0.40 + ((v0Severity - 0.25) / 0.25) * 0.19;
  }
  if (v0Severity < 0.75) {
    // v0 HIGH (0.50–0.74) → pipeline HIGH (0.60–0.79)
    return 0.60 + ((v0Severity - 0.50) / 0.25) * 0.19;
  }
  // v0 CRITICAL (0.75–1.0) → pipeline CRITICAL (0.80–1.0)
  return 0.80 + ((v0Severity - 0.75) / 0.25) * 0.20;
}

// ─── NORMALIZER ─────────────────────────────────────────────────

/**
 * Convert an array of detector results into RawFlag objects
 * suitable for the engine pipeline.
 *
 * @param detectorResults - Array of { code, result, tags } from evaluateExecutive
 * @param fullText - The original document text (for context extraction)
 * @returns Array of RawFlag objects
 */
export function normalizeDetectorOutput(
  detectorResults: DetectorEntry[],
  fullText: string
): RawFlag[] {
  const flags: RawFlag[] = [];

  for (const entry of detectorResults) {
    if (!entry.result.detected) continue;

    const flag = convertToRawFlag(entry, fullText);
    flags.push(flag);
  }

  return flags;
}

function convertToRawFlag(entry: DetectorEntry, fullText: string): RawFlag {
  const { code, result, tags } = entry;

  // Convert evidence strings to EvidenceSpan objects
  const spans: EvidenceSpan[] = result.evidence.map((evidenceText) => {
    const charIndex = fullText.indexOf(evidenceText);
    return {
      text: evidenceText,
      metadata: {
        isInTable: isLikelyTable(evidenceText),
        charRange: charIndex >= 0 ? [charIndex, charIndex + evidenceText.length] as [number, number] : undefined,
      },
    };
  });

  // Map v0 severity to pipeline BSS range so bands align 1:1
  const mappedBSS = mapV0SeverityToPipelineBSS(result.severity);

  // ────────────────────────────────────────────────────────────────
  // CRITICAL: All BSS input signals are set to mappedBSS so that
  // computeFlagSeverity produces BSS ≈ mappedBSS exactly.
  //
  // The v0 detectors already handle hedging, citation checking,
  // context analysis, and scope validation internally. Their
  // severity output IS the final assessment. We don't want the
  // pipeline's BSS formula to re-evaluate and dilute it.
  //
  // By setting all 5 signals to the same value, the weighted
  // average equals that value: BSS = mappedBSS.
  // ────────────────────────────────────────────────────────────────
  // Build occurrences from spans with deterministic IDs
  const occurrences: Occurrence[] = spans.map((s, i) => {
    const start = s.metadata?.charRange?.[0] ?? 0;
    const end = s.metadata?.charRange?.[1] ?? s.text.length;
    return {
      id: `occ-${code}-${i}`,
      start,
      end,
      text: start > 0 || s.metadata?.charRange ? fullText.slice(start, end) : s.text,
      discourseRole: s.discourseRole,
    };
  });

  const flag: RawFlag = {
    detectorId: code,
    spans,
    confidence: mappedBSS,
    baseSeverity: mappedBSSToSeverityBand(mappedBSS),
    triggersPresent: inferTriggers(code, result, fullText),
    // All signals unified → BSS = mappedBSS (no dilution)
    triggerStrength: mappedBSS,
    scopeMatch: mappedBSS,
    proximitySupportAbsence: mappedBSS,
    actionPressure: mappedBSS,
    roleMismatchPenalty: mappedBSS,
    occurrences,
  };

  // Add contradiction-specific metadata
  if (code === "EXEC_INTERNAL_CONTRADICTION" && result.contradictions) {
    addContradictionMetadata(flag, result.contradictions, fullText);
  }

  // Add extractability-specific metadata
  if (code === "EXEC_EXTRACTABILITY_RISK") {
    if (result.sentences && result.sentences.length > 0) {
      flag.spans = result.sentences.slice(0, 5).map((s: any) => ({
        text: s.text,
        metadata: { charRange: [s.charOffset, s.charOffset + s.text.length] as [number, number] },
      }));
      // Rebuild occurrences from the new spans using charOffset for precise slicing
      flag.occurrences = flag.spans.map((s, i) => {
        const start = s.metadata?.charRange?.[0] ?? 0;
        const end = s.metadata?.charRange?.[1] ?? s.text.length;
        return {
          id: `occ-${code}-${i}`,
          start,
          end,
          text: fullText.slice(start, end),
          discourseRole: s.discourseRole,
        };
      });
    }
  }

  return flag;
}

// ─── METADATA ENRICHMENT ────────────────────────────────────────

function addContradictionMetadata(
  flag: RawFlag,
  contradictions: Contradiction[],
  fullText: string
): void {
  if (contradictions.length === 0) return;

  const first = contradictions[0];

  // Build scope signature from contradiction data
  flag.scopeSignature = {
    entities: [first.subject, first.subject],
    metrics: [first.subject, first.subject],
    matchConfidence: first.reconciled ? 0.3 : 0.9,
  };

  flag.hasReconciliation = contradictions.every((c) => c.reconciled);
  flag.hasSubsetLogic = false;

  // Build spans from contradiction pairs with real char offsets
  flag.spans = [];
  for (const c of contradictions.slice(0, 3)) {
    const idxA = fullText.indexOf(c.claimA.sentence);
    const idxB = fullText.indexOf(c.claimB.sentence);
    flag.spans.push({
      text: c.claimA.sentence,
      metadata: {
        charRange: idxA >= 0 ? [idxA, idxA + c.claimA.sentence.length] as [number, number] : undefined,
      },
    });
    flag.spans.push({
      text: c.claimB.sentence,
      metadata: {
        charRange: idxB >= 0 ? [idxB, idxB + c.claimB.sentence.length] as [number, number] : undefined,
      },
    });
  }

  // Rebuild occurrences from the new spans
  flag.occurrences = flag.spans.map((s, i) => {
    const start = s.metadata?.charRange?.[0] ?? 0;
    const end = s.metadata?.charRange?.[1] ?? s.text.length;
    return {
      id: `occ-${flag.detectorId}-${i}`,
      start,
      end,
      text: start > 0 || s.metadata?.charRange ? fullText.slice(start, end) : s.text,
      discourseRole: s.discourseRole,
    };
  });
}

// ─── TRIGGER INFERENCE ──────────────────────────────────────────
// Maps detector codes to the trigger vocabulary expected by interlocks.
// v0 detectors already perform detection internally, so we infer
// which registry triggers would have fired based on the detection.

function inferTriggers(code: string, result: DetectorOutput, text: string): string[] {
  const triggers: string[] = [];

  switch (code) {
    case "EXEC_INTERNAL_CONTRADICTION":
      triggers.push("same_metric_token", "opposing_directional_verbs");
      if (result.contradictions && result.contradictions.length > 0) {
        triggers.push("same_timeframe_token");
      }
      break;

    case "EXEC_FALSE_PRECISION":
      triggers.push("exact_number");
      if (!/according to|source:|study|\(\d{4}\)|\[\d+\]/i.test(text)) {
        triggers.push("no_citation");
      }
      break;

    case "EXEC_SUPERLATIVE_WITHOUT_EVIDENCE":
      triggers.push("superlative_token");
      if (!/\d+%|compared to|versus|vs\.|benchmark|measured/i.test(text)) {
        triggers.push("no_nearby_metrics");
      }
      break;

    case "EXEC_TESTIMONIAL_STACK":
      triggers.push("social_proof_phrase", "persuasion_intent");
      break;

    case "EXEC_INSTITUTIONAL_PROXY":
      triggers.push("prestige_institution", "evidence_substitution");
      break;

    case "EXEC_MANUFACTURED_URGENCY":
      triggers.push("deadline", "action_request", "implied_penalty");
      break;

    case "EXEC_DISMISSIVE_LABELING":
      triggers.push("derogatory_label", "opponent_reference");
      break;

    case "EXEC_HISTORICAL_SHOCK_PARALLEL":
      triggers.push("crisis_analogy", "present_action_implication");
      break;

    case "EXEC_MOTTE_BAILEY":
      triggers.push("strong_claim", "retreat_marker");
      break;

    case "EXEC_CONSENSUS_MANUFACTURING":
      triggers.push("consensus_language_token");
      break;

    case "EXEC_SCORING_WITHOUT_METHODOLOGY":
      triggers.push("ranking_token", "evaluated_subject");
      break;

    case "EXEC_REPUTATIONAL_SHIELDING":
      triggers.push("legacy_trust_invocation", "evidence_substitution");
      break;

    case "EXEC_SCOPE_DRIFT":
      triggers.push("subset_to_total_shift");
      break;

    case "EXEC_CAUSAL_ASSERTION_NO_EVIDENCE":
      triggers.push("cause_effect_connectors", "no_data_window");
      break;

    case "EXEC_FORECAST_SLOPE_ASSERTION":
      triggers.push("future_certainty_language", "growth_implication");
      break;

    case "EXEC_DEFINITIONAL_AMBIGUITY":
      triggers.push("undefined_repeated_term");
      break;

    case "EXEC_LOGICAL_GAP":
      triggers.push("conclusion_without_premise_continuity");
      break;

    case "EXEC_INFERENCE_OVERREACH":
      triggers.push("single_example_to_universal");
      break;

    case "EXEC_SCOPE_COMPRESSION":
      triggers.push("single_cause_in_multifactor");
      break;

    case "EXEC_QUALIFIER_ABSENCE":
      triggers.push("absolute_phrasing_in_probabilistic_context");
      break;

    case "EXEC_ANECDOTAL_EVIDENCE_SUBSTITUTION":
      triggers.push("narrative_example_as_quantitative_support");
      break;

    case "EXEC_DATA_WINDOW_MANIPULATION":
      triggers.push("positive_framing", "truncated_timeline");
      break;

    case "EXEC_BASELINE_SHIFT":
      triggers.push("comparison_metric_swap");
      break;

    case "EXEC_SOURCE_OPACITY":
      triggers.push("external_claim_marker", "no_attribution");
      break;

    case "EXEC_SLIPPERY_SLOPE":
      triggers.push("conditional", "catastrophic_inevitability");
      break;

    case "EXEC_EMOTIONAL_INTENSIFIER_CLUSTER":
      triggers.push("adjective_density_spike");
      break;

    case "EXEC_CONFIDENCE_OVERLAY":
      triggers.push("high_certainty_phrasing", "weak_evidence_score");
      break;

    case "EXEC_NORMATIVE_IMPERATIVE":
      triggers.push("moral_directive_outside_ethical_domain");
      break;

    case "EXEC_FEAR_OR_GREED_TRIGGER":
      triggers.push("scarcity_framing", "catastrophe_framing");
      break;

    case "EXEC_METRIC_DENSITY_IMBALANCE":
      triggers.push("high_number_density", "low_explanatory_ratio");
      break;

    case "EXEC_LANGUAGE_COMPLEXITY_SMOKESCREEN":
      triggers.push("high_readability_complexity", "low_semantic_clarity");
      break;

    case "EXEC_ALIGNMENT_ASSERTION_NO_PROOF":
      triggers.push("stakeholder_alignment_claim", "no_mechanism_description");
      break;

    case "EXEC_TRANSPARENCY_GAP":
      triggers.push("risk_bearing_context", "absence_of_risk_disclosure");
      break;

    case "EXEC_EXTRACTABILITY_RISK":
      triggers.push("standalone_aphoristic_claim");
      break;

    // ── v0 detectors ──

    case "EXEC_SECTOR_SWEEP_GENERALIZATION":
      triggers.push("sector_sweep_phrase", "no_domain_analysis");
      break;

    case "EXEC_UNFALSIFIABLE_DISMISSAL":
      triggers.push("preemptive_dismissal_phrase");
      break;

    case "EXEC_FALSE_DICHOTOMY":
      triggers.push("binary_framing_phrase", "absolutist_language");
      break;

    case "EXEC_STRAW_MAN":
      triggers.push("opposing_position_reframe", "dismissal_language");
      break;

    case "EXEC_CIRCULAR_REASONING":
      triggers.push("self_referential_proof", "tautological_phrase");
      break;

    case "EXEC_INSIDER_AUTHORITY_SUBSTITUTION":
      triggers.push("insider_authority_phrase", "no_external_data");
      break;

    case "EXEC_EMOTIONAL_REACTION_AS_EVIDENCE":
      triggers.push("emotional_phrase", "causal_link");
      break;

    case "EXEC_UNNAMED_EXPERT_APPEAL":
      triggers.push("expert_reference", "no_citation");
      break;

    case "EXEC_VAGUE_ATTRIBUTION":
      triggers.push("vague_source_phrase", "no_specific_attribution");
      break;

    case "EXEC_HERD_AUTHORITY":
      triggers.push("popularity_phrase", "truth_implication");
      break;

    case "EXEC_SELECTIVE_EXPERTISE":
      triggers.push("credential_assertion", "domain_crossing");
      break;

    case "EXEC_PHANTOM_STATISTIC":
      triggers.push("specific_statistic", "no_source_attribution");
      break;

    case "EXEC_AUTHORITY_BY_ASSOCIATION":
      triggers.push("association_phrase", "credibility_implication");
      break;

    case "EXEC_ROI_DECISION_DRIVER":
      triggers.push("roi_language", "approval_context");
      break;

    case "EXEC_MODEL_OUTPUT_AS_FACT":
      triggers.push("multi_numeric_inference", "no_citation");
      break;

    case "EXEC_FORWARD_DOMINANCE_CLAIM":
      triggers.push("forward_dominance_phrase", "no_hedge");
      break;

    case "EXEC_TIMELINE_ASSERTION_NO_BASIS":
      triggers.push("timeline_prediction_phrase", "no_methodology");
      break;

    case "EXEC_APPEAL_TO_CONSEQUENCE":
      triggers.push("consequence_threat_phrase", "belief_requirement");
      break;

    default:
      triggers.push("detected");
      break;
  }

  return triggers;
}

// ─── HELPERS ────────────────────────────────────────────────────

function mappedBSSToSeverityBand(bss: number): SeverityLevel {
  // Uses PIPELINE severity bands (post-mapping)
  if (bss >= 0.80) return SEVERITY.CRITICAL as SeverityLevel;
  if (bss >= 0.60) return SEVERITY.HIGH as SeverityLevel;
  if (bss >= 0.40) return SEVERITY.MED as SeverityLevel;
  if (bss >= 0.20) return SEVERITY.LOW as SeverityLevel;
  return SEVERITY.INFO as SeverityLevel;
}

function isLikelyTable(text: string): boolean {
  return /\.\s*\.\s*\.\s*\.\s*\./.test(text) ||
         /\$[\d,]+\s+\$[\d,]+/.test(text) ||
         /\(in\s+\$\s*millions?\)/i.test(text);
}