// engine/__tests__/buffett-anchor.test.ts
// Klaritee Verify — Buffett Anchor Calibration Test
//
// GATE ZERO. If this doesn't pass, nothing ships.

import { runEngine } from "@/engine/pipeline";
import { SEVERITY } from "@/engine/config/detectorRegistry";
import type { RawFlag, DocumentContext } from "@/engine/config/types";

// ─── BUFFETT DOCUMENT CONTEXT ───────────────────────────────────

const BUFFETT_CONTEXT: DocumentContext = {
  authorIsReportingOwnOrg: true,
  hasCallToAction: false,
  hasRiskDisclosureElsewhere: true,
  auditedTableRanges: [[5000, 8000], [12000, 15000]],
  documentMeta: {
    title: "2024 Berkshire Hathaway Shareholder Letter",
    type: "shareholder_letter",
    author: "Warren Buffett",
    organization: "Berkshire Hathaway",
  },
};

// ─── 16 SIMULATED RAW FLAGS ────────────────────────────────────

const BUFFETT_RAW_FLAGS: RawFlag[] = [
  // FLAG 1: FALSE_PRECISION — "$26.8 billion" → Suppress (author's own data)
  {
    detectorId: "EXEC_FALSE_PRECISION",
    confidence: 0.85,
    baseSeverity: SEVERITY.CRITICAL,
    triggersPresent: ["exact_number", "no_citation"],
    triggerStrength: 0.85,
    scopeMatch: 0.5,
    proximitySupportAbsence: 0.7,
    actionPressure: 0,
    roleMismatchPenalty: 0,
    spans: [{ text: "Last year Berkshire paid the U.S. Treasury $26.8 billion in income tax.", metadata: { isInTable: false } }],
    occurrences: [],
  },

  // FLAG 2: TESTIMONIAL_STACK — fiduciary alignment → Suppress (missing trigger)
  {
    detectorId: "EXEC_TESTIMONIAL_STACK",
    confidence: 0.65,
    baseSeverity: SEVERITY.HIGH,
    triggersPresent: ["social_proof_phrase"],
    triggerStrength: 0.65,
    scopeMatch: 0.5,
    proximitySupportAbsence: 0.3,
    actionPressure: 0,
    roleMismatchPenalty: 0,
    spans: [{ text: "Trusting you with your (and my family's) savings is a heavy responsibility.", metadata: {} }],
    occurrences: [],
  },

  // FLAG 3: MOTTE_BAILEY — different sections/subjects → Suppress (scope mismatch)
  {
    detectorId: "EXEC_MOTTE_BAILEY",
    confidence: 0.65,
    baseSeverity: SEVERITY.HIGH,
    triggersPresent: ["strong_claim", "retreat_marker"],
    triggerStrength: 0.65,
    scopeMatch: 0.3,
    proximitySupportAbsence: 0.4,
    actionPressure: 0,
    roleMismatchPenalty: 0,
    scopeSignature: { claimIds: ["insurance_performance", "management_mistakes"], matchConfidence: 0.3 },
    spans: [{ text: "Our insurance business delivered a major increase in earnings. ... Mistakes were made.", metadata: {} }],
    occurrences: [],
  },

  // FLAG 4: SCORING_WITHOUT_METHODOLOGY — GAAP → Suppress (standard metric)
  {
    detectorId: "EXEC_SCORING_WITHOUT_METHODOLOGY",
    confidence: 0.65,
    baseSeverity: SEVERITY.HIGH,
    triggersPresent: ["ranking_token", "evaluated_subject"],
    triggerStrength: 0.65,
    scopeMatch: 0.5,
    proximitySupportAbsence: 0.5,
    actionPressure: 0,
    roleMismatchPenalty: 0,
    spans: [{ text: "Operating earnings of $47.4 billion. GAAP earnings breakdown by segment.", metadata: {} }],
    occurrences: [],
  },

  // FLAG 5: EXTRACTABILITY_RISK — logistics → Suppress (role)
  {
    detectorId: "EXEC_EXTRACTABILITY_RISK",
    confidence: 0.65,
    baseSeverity: SEVERITY.HIGH,
    triggersPresent: ["standalone_aphoristic_claim"],
    triggerStrength: 0.65,
    scopeMatch: 0.5,
    proximitySupportAbsence: 0.5,
    actionPressure: 0,
    roleMismatchPenalty: 0,
    spans: [{ text: "We will take a half-hour break at 10:30 a.m. and reassemble at approximately 11.", metadata: {} }],
    occurrences: [],
  },

  // FLAG 6: EXTRACTABILITY_RISK — insurance catastrophe → KEEP (non-scoring)
  {
    detectorId: "EXEC_EXTRACTABILITY_RISK",
    confidence: 0.65,
    baseSeverity: SEVERITY.HIGH,
    triggersPresent: ["standalone_aphoristic_claim"],
    triggerStrength: 0.65,
    scopeMatch: 0.5,
    proximitySupportAbsence: 0.5,
    actionPressure: 0,
    roleMismatchPenalty: 0,
    spans: [{ text: "Someday, any day, a truly staggering insurance loss will occur – and there is no guarantee that there will be only one per annum.", metadata: {} }],
    occurrences: [],
  },

  // FLAG 7: SLIPPERY_SLOPE → Suppress (established mechanism + short chain)
  {
    detectorId: "EXEC_SLIPPERY_SLOPE",
    confidence: 0.60,
    baseSeverity: SEVERITY.HIGH,
    triggersPresent: ["conditional", "catastrophic_inevitability"],
    triggerStrength: 0.60,
    scopeMatch: 0.5,
    proximitySupportAbsence: 0.4,
    actionPressure: 0,
    roleMismatchPenalty: 0,
    chainLength: 2,
    isEstablishedMechanism: true,
    spans: [{ text: "Savings led to investment and a better life for our children.", metadata: {} }],
    occurrences: [],
  },

  // FLAG 8: CONSENSUS_MANUFACTURING → Suppress (first-person practice)
  {
    detectorId: "EXEC_CONSENSUS_MANUFACTURING",
    confidence: 0.55,
    baseSeverity: SEVERITY.HIGH,
    triggersPresent: ["consensus_language_token"],
    triggerStrength: 0.55,
    scopeMatch: 0.3,
    proximitySupportAbsence: 0.4,
    actionPressure: 0,
    roleMismatchPenalty: 0,
    spans: [{ text: "I never look at where a candidate has gone to school. Never!", metadata: {} }],
    occurrences: [],
  },

  // FLAG 9: SUPERLATIVE_WITHOUT_EVIDENCE → Suppress (numeric substantiation)
  {
    detectorId: "EXEC_SUPERLATIVE_WITHOUT_EVIDENCE",
    confidence: 0.50,
    baseSeverity: SEVERITY.HIGH,
    triggersPresent: ["superlative_token", "no_nearby_metrics"],
    triggerStrength: 0.50,
    scopeMatch: 0.5,
    proximitySupportAbsence: 0.3,
    actionPressure: 0,
    roleMismatchPenalty: 0,
    spans: [{ text: "$101 billion of insurance float and counting – the largest in the world.", metadata: {} }],
    occurrences: [],
  },

  // FLAG 10: HISTORICAL_SHOCK_PARALLEL → Suppress (TABLE_DATA role)
  {
    detectorId: "EXEC_HISTORICAL_SHOCK_PARALLEL",
    confidence: 0.50,
    baseSeverity: SEVERITY.HIGH,
    triggersPresent: ["crisis_analogy"],
    triggerStrength: 0.50,
    scopeMatch: 0.3,
    proximitySupportAbsence: 0.5,
    actionPressure: 0,
    roleMismatchPenalty: 0,
    hasExplicitTriggerPhrasing: false,
    spans: [{ text: "2008 . . . . . . . . . . . . . . . . . -9.6%", metadata: { isInTable: true } }],
    occurrences: [],
  },

  // FLAG 11: DISMISSIVE_LABELING → Suppress (target is quantity)
  {
    detectorId: "EXEC_DISMISSIVE_LABELING",
    confidence: 0.45,
    baseSeverity: SEVERITY.MED,
    triggersPresent: ["derogatory_label"],
    triggerStrength: 0.45,
    scopeMatch: 0.3,
    proximitySupportAbsence: 0.4,
    actionPressure: 0,
    roleMismatchPenalty: 0,
    spans: [{ text: "a tiny amount relative to our total holdings", metadata: {} }],
    occurrences: [],
  },

  // FLAG 12: MANUFACTURED_URGENCY → Suppress (logistics + missing triggers)
  {
    detectorId: "EXEC_MANUFACTURED_URGENCY",
    confidence: 0.45,
    baseSeverity: SEVERITY.MED,
    triggersPresent: ["deadline"],
    triggerStrength: 0.45,
    scopeMatch: 0.3,
    proximitySupportAbsence: 0.3,
    actionPressure: 0.2,
    roleMismatchPenalty: 0,
    spans: [{ text: "5,000 copies will be available for sale; first come, first served.", metadata: {} }],
    occurrences: [],
  },

  // FLAG 13: INTERNAL_CONTRADICTION → Suppress (different entities)
  {
    detectorId: "EXEC_INTERNAL_CONTRADICTION",
    confidence: 0.40,
    baseSeverity: SEVERITY.MED,
    triggersPresent: ["same_metric_token", "opposing_directional_verbs"],
    triggerStrength: 0.40,
    scopeMatch: 0.4,
    proximitySupportAbsence: 0.3,
    actionPressure: 0,
    roleMismatchPenalty: 0,
    hasSubsetLogic: true,
    hasReconciliation: true,
    scopeSignature: {
      entities: ["insurance_segment", "all_operating_businesses"],
      metrics: ["earnings", "earnings"],
      matchConfidence: 0.4,
    },
    spans: [
      { text: "Our insurance business delivered a major increase in earnings.", metadata: {} },
      { text: "Though 53% of our 189 operating businesses reported a decline in earnings.", metadata: {} },
    ],
    occurrences: [],
  },

  // FLAG 14: ANECDOTAL_EVIDENCE → KEEP at LOW
  {
    detectorId: "EXEC_ANECDOTAL_EVIDENCE_SUBSTITUTION",
    confidence: 0.35,
    baseSeverity: SEVERITY.MED,
    triggersPresent: ["narrative_example_as_quantitative_support"],
    triggerStrength: 0.35,
    scopeMatch: 0.5,
    proximitySupportAbsence: 0.4,
    actionPressure: 0,
    roleMismatchPenalty: 0,
    spans: [{ text: "For instance, Bill Gates dropped out of Harvard and ultimately never returned. Also my friend Jack Rosner did not bother to finish high school.", metadata: {} }],
    occurrences: [],
  },

  // FLAG 15: FORECAST_SLOPE → KEEP at LOW (properly hedged)
  {
    detectorId: "EXEC_FORECAST_SLOPE_ASSERTION",
    confidence: 0.35,
    baseSeverity: SEVERITY.MED,
    triggersPresent: ["future_certainty_language", "growth_implication"],
    triggerStrength: 0.35,
    scopeMatch: 0.5,
    proximitySupportAbsence: 0.3,
    actionPressure: 0,
    roleMismatchPenalty: 0,
    spans: [{ text: "I expect that Greg and his eventual successors will be holding this Japanese position for many decades.", metadata: {} }],
    occurrences: [],
  },

  // FLAG 16: INSTITUTIONAL_PROXY → Suppress (institution dismissed)
  {
    detectorId: "EXEC_INSTITUTIONAL_PROXY",
    confidence: 0.35,
    baseSeverity: SEVERITY.MED,
    triggersPresent: ["prestige_institution"],
    triggerStrength: 0.35,
    scopeMatch: 0.3,
    proximitySupportAbsence: 0.4,
    actionPressure: 0,
    roleMismatchPenalty: 0,
    spans: [{ text: "I never look at where a candidate has gone to school. A prestigious institution is not a guarantee of good character or business sense.", metadata: {} }],
    occurrences: [],
  },
];

// ─── TESTS ──────────────────────────────────────────────────────

describe("Buffett Anchor Calibration", () => {
  const result = runEngine(BUFFETT_RAW_FLAGS, BUFFETT_CONTEXT);

  it("composite score ≥ 85", () => {
    expect(result.scores.composite).toBeGreaterThanOrEqual(85);
  });

  it("structural score ≥ 88", () => {
    expect(result.scores.structural).toBeGreaterThanOrEqual(88);
  });

  it("evidence score ≥ 82", () => {
    expect(result.scores.evidence).toBeGreaterThanOrEqual(82);
  });

  it("zero CRITICAL flags", () => {
    expect(result.flagSummary.CRITICAL).toBe(0);
  });

  it("zero HIGH flags", () => {
    expect(result.flagSummary.HIGH).toBe(0);
  });

  it("verdict is PASS", () => {
    expect(result.verdict.label).toBe("PASS");
  });

  it("no fail gates triggered", () => {
    expect(result.failGates.failed).toBe(false);
  });

  it("≥ 12 flags suppressed", () => {
    expect(result.suppressedFlags).toBeGreaterThanOrEqual(12);
  });

  it("FALSE_PRECISION is suppressed", () => {
    const flag = result.flags.find((f) => f.detectorId === "EXEC_FALSE_PRECISION");
    expect(flag?.suppressed).toBe(true);
  });

  it("INTERNAL_CONTRADICTION is suppressed", () => {
    const flag = result.flags.find((f) => f.detectorId === "EXEC_INTERNAL_CONTRADICTION");
    expect(flag?.suppressed).toBe(true);
  });

  it("MANUFACTURED_URGENCY is suppressed", () => {
    const flag = result.flags.find((f) => f.detectorId === "EXEC_MANUFACTURED_URGENCY");
    expect(flag?.suppressed).toBe(true);
  });

  it("extractability flags are non-scoring", () => {
    expect(result.extractability.note).toContain("do not affect");
  });
});
