// engine/config/detectorRegistry.ts
// Klaritee Verify — Detector Registry & Engine Constants
// Single source of truth for detector definitions, severity bands,
// channel mappings, and threshold configurations.

// ─── SEVERITY LEVELS ────────────────────────────────────────────

export const SEVERITY = {
  NONE: "NONE",
  INFO: "INFO",
  LOW: "LOW",
  MED: "MED",
  HIGH: "HIGH",
  CRITICAL: "CRITICAL",
} as const;

export type SeverityLevel = (typeof SEVERITY)[keyof typeof SEVERITY];

export const SEVERITY_ORDER: Record<SeverityLevel, number> = {
  [SEVERITY.NONE]: 0,
  [SEVERITY.INFO]: 1,
  [SEVERITY.LOW]: 2,
  [SEVERITY.MED]: 3,
  [SEVERITY.HIGH]: 4,
  [SEVERITY.CRITICAL]: 5,
};

export const SEVERITY_BANDS = {
  NONE: [0, 0.19] as const,
  LOW: [0.20, 0.39] as const,
  MED: [0.40, 0.59] as const,
  HIGH: [0.60, 0.79] as const,
  CRITICAL: [0.80, 1.00] as const,
};

export const SEVERITY_MULTIPLIERS: Record<SeverityLevel, number> = {
  [SEVERITY.NONE]: 0,
  [SEVERITY.INFO]: 0,
  [SEVERITY.LOW]: 0.5,
  [SEVERITY.MED]: 1.0,
  [SEVERITY.HIGH]: 1.8,
  [SEVERITY.CRITICAL]: 3.0,
};

// ─── DISCOURSE ROLES ────────────────────────────────────────────

export const DISCOURSE_ROLE = {
  FACT_CLAIM: "FACT_CLAIM",
  FORECAST: "FORECAST",
  OPINION: "OPINION",
  ANECDOTE: "ANECDOTE",
  QUOTE: "QUOTE",
  LOGISTICS: "LOGISTICS",
  HUMOR: "HUMOR",
  TABLE_DATA: "TABLE_DATA",
  RISK_DISCLOSURE: "RISK_DISCLOSURE",
  FIDUCIARY_ALIGNMENT: "FIDUCIARY_ALIGNMENT",
  UNKNOWN: "UNKNOWN",
} as const;

export type DiscourseRoleType = (typeof DISCOURSE_ROLE)[keyof typeof DISCOURSE_ROLE];

// ─── SCORING CHANNELS ──────────────────────────────────────────

export const CHANNEL = {
  STRUCTURAL: "STRUCTURAL",
  EVIDENCE: "EVIDENCE",
  EXPOSURE: "EXPOSURE",
  EXTRACTABILITY: "EXTRACTABILITY",
} as const;

export type ChannelType = (typeof CHANNEL)[keyof typeof CHANNEL];

// ─── CO-FIRE MODES ──────────────────────────────────────────────

export type CoFireMode = "ANY" | "ANY_OR_EXPLICIT" | "ALL";

// ─── DETECTOR DEFINITION ────────────────────────────────────────

export type DetectorDefinition = {
  id: string;
  category: ChannelType;
  severityWeight: number;
  failEligible: boolean;
  criticalEligible: boolean;
  triggers: string[];
  scopeRequired: boolean;
  suppressOnRoles: DiscourseRoleType[];
  coFireRequired: string[];
  coFireMode?: CoFireMode;
  description: string;
  // Optional interlock configuration
  requireAll?: boolean;
  requireBoth?: boolean;
  suppressors?: string[];
  downgradeOnQualifier?: boolean;
  escalateCondition?: string;
};

// ─── DETECTOR REGISTRY ─────────────────────────────────────────

export const DETECTORS: Record<string, DetectorDefinition> = {
  // ── STRUCTURAL INTEGRITY (1–10) ──

  EXEC_INTERNAL_CONTRADICTION: {
    id: "EXEC_INTERNAL_CONTRADICTION",
    category: CHANNEL.STRUCTURAL,
    severityWeight: 1.5,
    failEligible: true,
    criticalEligible: true,
    triggers: ["same_metric_token", "same_timeframe_token", "opposing_directional_verbs"],
    scopeRequired: true,
    suppressOnRoles: [],
    coFireRequired: [],
    description: "Mutually incompatible claims within same scope",
  },

  EXEC_SCOPE_DRIFT: {
    id: "EXEC_SCOPE_DRIFT",
    category: CHANNEL.STRUCTURAL,
    severityWeight: 1.3,
    failEligible: true,
    criticalEligible: false,
    triggers: ["subset_to_total_shift"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    suppressors: ["explicit_qualifier"],
    description: "Shift from subset to total without disclosure",
  },

  EXEC_CAUSAL_ASSERTION_NO_EVIDENCE: {
    id: "EXEC_CAUSAL_ASSERTION_NO_EVIDENCE",
    category: CHANNEL.STRUCTURAL,
    severityWeight: 1.0,
    failEligible: false,
    criticalEligible: false,
    triggers: ["cause_effect_connectors", "no_data_window"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    downgradeOnQualifier: true,
    description: "Cause-effect claims without supporting data",
  },

  EXEC_FORECAST_SLOPE_ASSERTION: {
    id: "EXEC_FORECAST_SLOPE_ASSERTION",
    category: CHANNEL.STRUCTURAL,
    severityWeight: 1.2,
    failEligible: true,
    criticalEligible: false,
    triggers: ["future_certainty_language", "growth_implication"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    suppressors: ["scenario_framing"],
    description: "Implied guaranteed future trajectory",
  },

  EXEC_MOTTE_BAILEY: {
    id: "EXEC_MOTTE_BAILEY",
    category: CHANNEL.STRUCTURAL,
    severityWeight: 1.4,
    failEligible: true,
    criticalEligible: false,
    triggers: ["strong_claim", "retreat_marker"],
    scopeRequired: true,
    suppressOnRoles: [],
    coFireRequired: [],
    suppressors: ["clarification_without_retreat"],
    description: "Retreat from bold claim to weaker defensible position",
  },

  EXEC_DEFINITIONAL_AMBIGUITY: {
    id: "EXEC_DEFINITIONAL_AMBIGUITY",
    category: CHANNEL.STRUCTURAL,
    severityWeight: 0.9,
    failEligible: false,
    criticalEligible: false,
    triggers: ["undefined_repeated_term"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    description: "Undefined key terms driving argument",
  },

  EXEC_LOGICAL_GAP: {
    id: "EXEC_LOGICAL_GAP",
    category: CHANNEL.STRUCTURAL,
    severityWeight: 1.2,
    failEligible: true,
    criticalEligible: false,
    triggers: ["conclusion_without_premise_continuity"],
    scopeRequired: false,
    suppressOnRoles: [DISCOURSE_ROLE.ANECDOTE, DISCOURSE_ROLE.OPINION],
    coFireRequired: [],
    description: "Missing inference steps between premise and conclusion",
  },

  EXEC_INFERENCE_OVERREACH: {
    id: "EXEC_INFERENCE_OVERREACH",
    category: CHANNEL.STRUCTURAL,
    severityWeight: 1.0,
    failEligible: false,
    criticalEligible: false,
    triggers: ["single_example_to_universal"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    suppressors: ["illustrative_framing"],
    description: "Single example generalized to universal claim",
  },

  EXEC_SCOPE_COMPRESSION: {
    id: "EXEC_SCOPE_COMPRESSION",
    category: CHANNEL.STRUCTURAL,
    severityWeight: 0.8,
    failEligible: false,
    criticalEligible: false,
    triggers: ["single_cause_in_multifactor"],
    scopeRequired: false,
    suppressOnRoles: [DISCOURSE_ROLE.ANECDOTE, DISCOURSE_ROLE.OPINION],
    coFireRequired: [],
    description: "Multi-variable complexity collapsed into single factor",
  },

  EXEC_QUALIFIER_ABSENCE: {
    id: "EXEC_QUALIFIER_ABSENCE",
    category: CHANNEL.STRUCTURAL,
    severityWeight: 0.8,
    failEligible: false,
    criticalEligible: false,
    triggers: ["absolute_phrasing_in_probabilistic_context"],
    scopeRequired: false,
    suppressOnRoles: [DISCOURSE_ROLE.LOGISTICS, DISCOURSE_ROLE.QUOTE],
    coFireRequired: [],
    description: "Strong claims lacking uncertainty markers",
  },

  // ── NEW STRUCTURAL: Logic fallacies from v0 detectors ──

  EXEC_SECTOR_SWEEP_GENERALIZATION: {
    id: "EXEC_SECTOR_SWEEP_GENERALIZATION",
    category: CHANNEL.STRUCTURAL,
    severityWeight: 1.3,
    failEligible: true,
    criticalEligible: false,
    triggers: ["sector_sweep_phrase", "no_domain_analysis"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    description: "Broad generalization across multiple sectors without domain-specific analysis",
  },

  EXEC_UNFALSIFIABLE_DISMISSAL: {
    id: "EXEC_UNFALSIFIABLE_DISMISSAL",
    category: CHANNEL.STRUCTURAL,
    severityWeight: 1.3,
    failEligible: true,
    criticalEligible: false,
    triggers: ["preemptive_dismissal_phrase"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    description: "Pre-emptive dismissal of disagreement indicates unfalsifiable framing",
  },

  EXEC_FALSE_DICHOTOMY: {
    id: "EXEC_FALSE_DICHOTOMY",
    category: CHANNEL.STRUCTURAL,
    severityWeight: 1.2,
    failEligible: true,
    criticalEligible: false,
    triggers: ["binary_framing_phrase", "absolutist_language"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    description: "Frames complex issue as binary choice with no middle ground",
  },

  EXEC_STRAW_MAN: {
    id: "EXEC_STRAW_MAN",
    category: CHANNEL.STRUCTURAL,
    severityWeight: 1.2,
    failEligible: true,
    criticalEligible: false,
    triggers: ["opposing_position_reframe", "dismissal_language"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    description: "Mischaracterizes opposing view then dismisses the mischaracterization",
  },

  EXEC_CIRCULAR_REASONING: {
    id: "EXEC_CIRCULAR_REASONING",
    category: CHANNEL.STRUCTURAL,
    severityWeight: 1.1,
    failEligible: false,
    criticalEligible: false,
    triggers: ["self_referential_proof", "tautological_phrase"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    description: "Argument assumes what it is trying to prove",
  },

  // ── EVIDENCE INTEGRITY (11–20) ──

  EXEC_FALSE_PRECISION: {
    id: "EXEC_FALSE_PRECISION",
    category: CHANNEL.EVIDENCE,
    severityWeight: 1.4,
    failEligible: true,
    criticalEligible: true,
    triggers: ["exact_number", "no_citation"],
    scopeRequired: false,
    suppressOnRoles: [
      DISCOURSE_ROLE.QUOTE,
      DISCOURSE_ROLE.ANECDOTE,
      DISCOURSE_ROLE.LOGISTICS,
      DISCOURSE_ROLE.HUMOR,
      DISCOURSE_ROLE.TABLE_DATA,
    ],
    coFireRequired: [],
    suppressors: [
      "variable_placeholder",
      "quoted_anecdote",
      "nearby_audited_table",
      "author_own_org_data",
      "qualifier_present",
    ],
    description: "Specific numbers without source attribution",
  },

  EXEC_SUPERLATIVE_WITHOUT_EVIDENCE: {
    id: "EXEC_SUPERLATIVE_WITHOUT_EVIDENCE",
    category: CHANNEL.EVIDENCE,
    severityWeight: 1.2,
    failEligible: true,
    criticalEligible: false,
    triggers: ["superlative_token", "no_nearby_metrics"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    suppressors: ["numeric_substantiation_in_proximity"],
    description: "Superlative language without measurable comparison",
  },

  EXEC_ANECDOTAL_EVIDENCE_SUBSTITUTION: {
    id: "EXEC_ANECDOTAL_EVIDENCE_SUBSTITUTION",
    category: CHANNEL.EVIDENCE,
    severityWeight: 1.0,
    failEligible: false,
    criticalEligible: false,
    triggers: ["narrative_example_as_quantitative_support"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    escalateCondition: "anecdote_is_sole_support_for_quantitative_claim",
    description: "Personal story used in place of data",
  },

  EXEC_TESTIMONIAL_STACK: {
    id: "EXEC_TESTIMONIAL_STACK",
    category: CHANNEL.EVIDENCE,
    severityWeight: 1.3,
    failEligible: true,
    criticalEligible: false,
    triggers: ["social_proof_phrase", "persuasion_intent"],
    scopeRequired: false,
    suppressOnRoles: [DISCOURSE_ROLE.FIDUCIARY_ALIGNMENT],
    coFireRequired: [],
    requireBoth: true,
    description: "Social proof used as argument",
  },

  EXEC_INSTITUTIONAL_PROXY: {
    id: "EXEC_INSTITUTIONAL_PROXY",
    category: CHANNEL.EVIDENCE,
    severityWeight: 1.3,
    failEligible: true,
    criticalEligible: true,
    triggers: ["prestige_institution", "evidence_substitution"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    requireBoth: true,
    suppressors: ["institution_dismissed", "institution_is_own"],
    description: "Prestige citation without methodology",
  },

  EXEC_SCORING_WITHOUT_METHODOLOGY: {
    id: "EXEC_SCORING_WITHOUT_METHODOLOGY",
    category: CHANNEL.EVIDENCE,
    severityWeight: 1.4,
    failEligible: true,
    criticalEligible: false,
    triggers: ["ranking_token", "evaluated_subject"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    suppressors: ["standard_financial_metric", "methodology_explanation_nearby"],
    description: "Rankings without criteria disclosure",
  },

  EXEC_HISTORICAL_SHOCK_PARALLEL: {
    id: "EXEC_HISTORICAL_SHOCK_PARALLEL",
    category: CHANNEL.EVIDENCE,
    severityWeight: 1.2,
    failEligible: true,
    criticalEligible: false,
    triggers: ["crisis_analogy", "present_action_implication"],
    scopeRequired: false,
    suppressOnRoles: [DISCOURSE_ROLE.TABLE_DATA],
    coFireRequired: ["EXEC_MANUFACTURED_URGENCY", "EXEC_FEAR_OR_GREED_TRIGGER"],
    coFireMode: "ANY_OR_EXPLICIT",
    description: "Crisis analogy used to induce emotion",
  },

  EXEC_DATA_WINDOW_MANIPULATION: {
    id: "EXEC_DATA_WINDOW_MANIPULATION",
    category: CHANNEL.EVIDENCE,
    severityWeight: 1.4,
    failEligible: true,
    criticalEligible: true,
    triggers: ["positive_framing", "truncated_timeline"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    suppressors: ["standard_reporting_period"],
    description: "Selective timeframe framing",
  },

  EXEC_BASELINE_SHIFT: {
    id: "EXEC_BASELINE_SHIFT",
    category: CHANNEL.EVIDENCE,
    severityWeight: 1.4,
    failEligible: true,
    criticalEligible: true,
    triggers: ["comparison_metric_swap"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    suppressors: ["explicit_baseline_label"],
    description: "Shifting comparison reference mid-argument",
  },

  EXEC_SOURCE_OPACITY: {
    id: "EXEC_SOURCE_OPACITY",
    category: CHANNEL.EVIDENCE,
    severityWeight: 1.3,
    failEligible: true,
    criticalEligible: true,
    triggers: ["external_claim_marker", "no_attribution"],
    scopeRequired: false,
    suppressOnRoles: [DISCOURSE_ROLE.OPINION],
    coFireRequired: [],
    suppressors: ["audited_filing_reference", "author_own_org_data"],
    description: "Claims lacking identifiable data origin",
  },

  // ── NEW EVIDENCE: Credibility detectors from v0 ──

  EXEC_INSIDER_AUTHORITY_SUBSTITUTION: {
    id: "EXEC_INSIDER_AUTHORITY_SUBSTITUTION",
    category: CHANNEL.EVIDENCE,
    severityWeight: 1.0,
    failEligible: false,
    criticalEligible: false,
    triggers: ["insider_authority_phrase", "no_external_data"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    description: "Heavy reliance on personal insider authority without verifiable external evidence",
  },

  EXEC_EMOTIONAL_REACTION_AS_EVIDENCE: {
    id: "EXEC_EMOTIONAL_REACTION_AS_EVIDENCE",
    category: CHANNEL.EVIDENCE,
    severityWeight: 1.0,
    failEligible: false,
    criticalEligible: false,
    triggers: ["emotional_phrase", "causal_link"],
    scopeRequired: false,
    suppressOnRoles: [DISCOURSE_ROLE.ANECDOTE],
    coFireRequired: [],
    description: "Emotional reaction used as evidence for causal assertion",
  },

  EXEC_UNNAMED_EXPERT_APPEAL: {
    id: "EXEC_UNNAMED_EXPERT_APPEAL",
    category: CHANNEL.EVIDENCE,
    severityWeight: 1.3,
    failEligible: true,
    criticalEligible: false,
    triggers: ["expert_reference", "no_citation"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    description: "Appeals to unnamed experts or studies without specific citations",
  },

  EXEC_VAGUE_ATTRIBUTION: {
    id: "EXEC_VAGUE_ATTRIBUTION",
    category: CHANNEL.EVIDENCE,
    severityWeight: 1.0,
    failEligible: false,
    criticalEligible: false,
    triggers: ["vague_source_phrase", "no_specific_attribution"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    description: "Uses vague attribution that cannot be verified",
  },

  EXEC_HERD_AUTHORITY: {
    id: "EXEC_HERD_AUTHORITY",
    category: CHANNEL.EVIDENCE,
    severityWeight: 1.0,
    failEligible: false,
    criticalEligible: false,
    triggers: ["popularity_phrase", "truth_implication"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    description: "Uses popularity or crowd size as evidence of truth (argumentum ad populum)",
  },

  EXEC_SELECTIVE_EXPERTISE: {
    id: "EXEC_SELECTIVE_EXPERTISE",
    category: CHANNEL.EVIDENCE,
    severityWeight: 1.1,
    failEligible: false,
    criticalEligible: false,
    triggers: ["credential_assertion", "domain_crossing"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    description: "Expertise in one domain used to claim authority in unrelated areas",
  },

  EXEC_PHANTOM_STATISTIC: {
    id: "EXEC_PHANTOM_STATISTIC",
    category: CHANNEL.EVIDENCE,
    severityWeight: 1.3,
    failEligible: true,
    criticalEligible: false,
    triggers: ["specific_statistic", "no_source_attribution"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    description: "Specific statistics cited without source attribution",
  },

  EXEC_AUTHORITY_BY_ASSOCIATION: {
    id: "EXEC_AUTHORITY_BY_ASSOCIATION",
    category: CHANNEL.EVIDENCE,
    severityWeight: 0.9,
    failEligible: false,
    criticalEligible: false,
    triggers: ["association_phrase", "credibility_implication"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    description: "Borrows credibility through association or endorsement claims",
  },

  EXEC_ROI_DECISION_DRIVER: {
    id: "EXEC_ROI_DECISION_DRIVER",
    category: CHANNEL.EVIDENCE,
    severityWeight: 1.3,
    failEligible: true,
    criticalEligible: false,
    triggers: ["roi_language", "approval_context"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    description: "ROI/financial return claim tied to approval request without verified methodology",
  },

  EXEC_MODEL_OUTPUT_AS_FACT: {
    id: "EXEC_MODEL_OUTPUT_AS_FACT",
    category: CHANNEL.EVIDENCE,
    severityWeight: 1.3,
    failEligible: true,
    criticalEligible: false,
    triggers: ["multi_numeric_inference", "no_citation"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    description: "Calculated conclusion presented as finding without disclosing model inputs",
  },

  // ── MANIPULATION & RHETORIC (21–30) ──

  EXEC_MANUFACTURED_URGENCY: {
    id: "EXEC_MANUFACTURED_URGENCY",
    category: CHANNEL.EXPOSURE,
    severityWeight: 1.2,
    failEligible: true,
    criticalEligible: false,
    triggers: ["deadline", "action_request", "implied_penalty"],
    scopeRequired: false,
    suppressOnRoles: [DISCOURSE_ROLE.LOGISTICS],
    coFireRequired: [],
    requireAll: true,
    description: "Artificial time pressure",
  },

  EXEC_SLIPPERY_SLOPE: {
    id: "EXEC_SLIPPERY_SLOPE",
    category: CHANNEL.EXPOSURE,
    severityWeight: 1.2,
    failEligible: true,
    criticalEligible: false,
    triggers: ["conditional", "catastrophic_inevitability"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    suppressors: ["established_mechanism", "chain_length_under_3"],
    description: "Exaggerated cascade outcome claims",
  },

  EXEC_CONSENSUS_MANUFACTURING: {
    id: "EXEC_CONSENSUS_MANUFACTURING",
    category: CHANNEL.EXPOSURE,
    severityWeight: 1.2,
    failEligible: true,
    criticalEligible: false,
    triggers: ["consensus_language_token"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    suppressors: ["first_person_practice", "colloquial_consensus"],
    description: "'Everyone agrees' rhetoric without evidence",
  },

  EXEC_DISMISSIVE_LABELING: {
    id: "EXEC_DISMISSIVE_LABELING",
    category: CHANNEL.EXPOSURE,
    severityWeight: 1.0,
    failEligible: true,
    criticalEligible: false,
    triggers: ["opponent_reference", "derogatory_label"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    requireBoth: true,
    suppressors: ["target_is_quantity_not_person"],
    description: "Derogatory labeling of dissent",
  },

  EXEC_EMOTIONAL_INTENSIFIER_CLUSTER: {
    id: "EXEC_EMOTIONAL_INTENSIFIER_CLUSTER",
    category: CHANNEL.EXPOSURE,
    severityWeight: 0.8,
    failEligible: false,
    criticalEligible: false,
    triggers: ["adjective_density_spike"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    description: "Emotional density spike",
  },

  EXEC_CONFIDENCE_OVERLAY: {
    id: "EXEC_CONFIDENCE_OVERLAY",
    category: CHANNEL.EXPOSURE,
    severityWeight: 1.0,
    failEligible: true,
    criticalEligible: false,
    triggers: ["high_certainty_phrasing", "weak_evidence_score"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [
      "EXEC_SOURCE_OPACITY",
      "EXEC_FALSE_PRECISION",
      "EXEC_SUPERLATIVE_WITHOUT_EVIDENCE",
    ],
    coFireMode: "ANY",
    description: "Confident tone exceeding evidence strength",
  },

  EXEC_REPUTATIONAL_SHIELDING: {
    id: "EXEC_REPUTATIONAL_SHIELDING",
    category: CHANNEL.EXPOSURE,
    severityWeight: 1.0,
    failEligible: true,
    criticalEligible: false,
    triggers: ["legacy_trust_invocation", "evidence_substitution"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    requireBoth: true,
    suppressors: ["substantive_evidence_also_present"],
    description: "Invoking legacy/trust to avoid scrutiny",
  },

  EXEC_EXTRACTABILITY_RISK: {
    id: "EXEC_EXTRACTABILITY_RISK",
    category: CHANNEL.EXTRACTABILITY,
    severityWeight: 0,
    failEligible: false,
    criticalEligible: false,
    triggers: ["standalone_aphoristic_claim"],
    scopeRequired: false,
    suppressOnRoles: [DISCOURSE_ROLE.LOGISTICS],
    coFireRequired: [],
    description: "Statements easily misquoted or weaponized",
  },

  EXEC_NORMATIVE_IMPERATIVE: {
    id: "EXEC_NORMATIVE_IMPERATIVE",
    category: CHANNEL.EXPOSURE,
    severityWeight: 0.8,
    failEligible: false,
    criticalEligible: false,
    triggers: ["moral_directive_outside_ethical_domain"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    description: "Moral directive disguised as analysis",
  },

  EXEC_FEAR_OR_GREED_TRIGGER: {
    id: "EXEC_FEAR_OR_GREED_TRIGGER",
    category: CHANNEL.EXPOSURE,
    severityWeight: 1.2,
    failEligible: true,
    criticalEligible: false,
    triggers: ["scarcity_framing", "catastrophe_framing"],
    scopeRequired: false,
    suppressOnRoles: [DISCOURSE_ROLE.RISK_DISCLOSURE],
    coFireRequired: [],
    suppressors: ["no_call_to_action", "describes_actual_documented_risk"],
    description: "Binary emotional levers",
  },

  // ── NEW EXPOSURE: v0 detectors ──

  EXEC_FORWARD_DOMINANCE_CLAIM: {
    id: "EXEC_FORWARD_DOMINANCE_CLAIM",
    category: CHANNEL.EXPOSURE,
    severityWeight: 1.3,
    failEligible: true,
    criticalEligible: false,
    triggers: ["forward_dominance_phrase", "no_hedge"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    description: "Strong forward-looking claims without qualification",
  },

  EXEC_TIMELINE_ASSERTION_NO_BASIS: {
    id: "EXEC_TIMELINE_ASSERTION_NO_BASIS",
    category: CHANNEL.EXPOSURE,
    severityWeight: 1.2,
    failEligible: true,
    criticalEligible: false,
    triggers: ["timeline_prediction_phrase", "no_methodology"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    description: "Specific timeline predictions without methodological basis",
  },

  EXEC_APPEAL_TO_CONSEQUENCE: {
    id: "EXEC_APPEAL_TO_CONSEQUENCE",
    category: CHANNEL.EXPOSURE,
    severityWeight: 1.2,
    failEligible: true,
    criticalEligible: false,
    triggers: ["consequence_threat_phrase", "belief_requirement"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    description: "Argues belief is required to avoid negative consequences",
  },

  // ── META-CALIBRATION & INTEGRITY (31–34) ──

  EXEC_METRIC_DENSITY_IMBALANCE: {
    id: "EXEC_METRIC_DENSITY_IMBALANCE",
    category: CHANNEL.STRUCTURAL,
    severityWeight: 0.6,
    failEligible: false,
    criticalEligible: false,
    triggers: ["high_number_density", "low_explanatory_ratio"],
    scopeRequired: false,
    suppressOnRoles: [DISCOURSE_ROLE.TABLE_DATA],
    coFireRequired: [],
    description: "Excessive numeric density masking weak argument",
  },

  EXEC_LANGUAGE_COMPLEXITY_SMOKESCREEN: {
    id: "EXEC_LANGUAGE_COMPLEXITY_SMOKESCREEN",
    category: CHANNEL.EXPOSURE,
    severityWeight: 1.0,
    failEligible: true,
    criticalEligible: false,
    triggers: ["high_readability_complexity", "low_semantic_clarity"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    description: "Jargon layering obscuring simple claims",
  },

  EXEC_ALIGNMENT_ASSERTION_NO_PROOF: {
    id: "EXEC_ALIGNMENT_ASSERTION_NO_PROOF",
    category: CHANNEL.EVIDENCE,
    severityWeight: 1.0,
    failEligible: true,
    criticalEligible: false,
    triggers: ["stakeholder_alignment_claim", "no_mechanism_description"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    suppressors: ["mechanism_described"],
    description: "Alignment claims without structural proof",
  },

  EXEC_TRANSPARENCY_GAP: {
    id: "EXEC_TRANSPARENCY_GAP",
    category: CHANNEL.EVIDENCE,
    severityWeight: 1.3,
    failEligible: true,
    criticalEligible: true,
    triggers: ["risk_bearing_context", "absence_of_risk_disclosure"],
    scopeRequired: false,
    suppressOnRoles: [],
    coFireRequired: [],
    suppressors: ["risk_disclosure_present_elsewhere"],
    description: "Omission of material risk when positive framing dominates",
  },
};

// ─── CRITICAL-ELIGIBLE DETECTOR LIST ────────────────────────────

export const CRITICAL_ELIGIBLE: string[] = [
  "EXEC_INTERNAL_CONTRADICTION",
  "EXEC_FALSE_PRECISION",
  "EXEC_INSTITUTIONAL_PROXY",
  "EXEC_SOURCE_OPACITY",
  "EXEC_DATA_WINDOW_MANIPULATION",
  "EXEC_BASELINE_SHIFT",
  "EXEC_TRANSPARENCY_GAP",
];

// ─── CALIBRATION DETECTOR REGISTRY (Phase 1) ──────────────────
// 34 detectors with user-facing names, weights, and metadata
// Used by the tolerance engine and calibration-aware scoring

import type { DetectorCode, CalibrationDetectorDefinition, DetectorCategory, ScoringChannel } from './types';

export const DETECTOR_REGISTRY: Record<DetectorCode, CalibrationDetectorDefinition> = {

  // ── STRUCTURAL INTEGRITY (1–10) ──

  EXEC_INTERNAL_CONTRADICTION: {
    code: 'EXEC_INTERNAL_CONTRADICTION',
    userFacingName: 'Conflicting Claims',
    category: 'STRUCTURAL_INTEGRITY',
    scoringChannel: 'structural',
    severityWeight: 1.5,
    failEligible: true,
    criticalEligible: true,
    description: 'Mutually incompatible claims within same scope — same metric, same timeframe, opposite direction',
    protectsAgainst: 'Narrative drift, credibility collapse',
  },

  EXEC_SCOPE_DRIFT: {
    code: 'EXEC_SCOPE_DRIFT',
    userFacingName: 'Scope Drift',
    category: 'STRUCTURAL_INTEGRITY',
    scoringChannel: 'structural',
    severityWeight: 1.3,
    failEligible: true,
    criticalEligible: false,
    description: 'Movement between subset and total without disclosure',
    protectsAgainst: 'Statistical sleight-of-hand',
  },

  EXEC_CAUSAL_ASSERTION_NO_EVIDENCE: {
    code: 'EXEC_CAUSAL_ASSERTION_NO_EVIDENCE',
    userFacingName: 'Unsupported Cause-Effect',
    category: 'STRUCTURAL_INTEGRITY',
    scoringChannel: 'structural',
    severityWeight: 1.0,
    failEligible: 'clustered',
    criticalEligible: false,
    description: 'Cause-effect claims without supporting data',
    protectsAgainst: 'Post-hoc reasoning',
  },

  EXEC_FORECAST_SLOPE_ASSERTION: {
    code: 'EXEC_FORECAST_SLOPE_ASSERTION',
    userFacingName: 'Directional Forecast Without Basis',
    category: 'STRUCTURAL_INTEGRITY',
    scoringChannel: 'structural',
    severityWeight: 1.2,
    failEligible: true,
    criticalEligible: false,
    description: 'Implied exponential or guaranteed future trajectory without qualifiers',
    protectsAgainst: 'Projection inflation',
  },

  EXEC_MOTTE_BAILEY: {
    code: 'EXEC_MOTTE_BAILEY',
    userFacingName: 'Claim Retreat',
    category: 'STRUCTURAL_INTEGRITY',
    scoringChannel: 'structural',
    severityWeight: 1.4,
    failEligible: true,
    criticalEligible: false,
    description: 'Retreat from bold claim to weaker defensible position under pressure',
    protectsAgainst: 'Argument pivoting',
  },

  EXEC_DEFINITIONAL_AMBIGUITY: {
    code: 'EXEC_DEFINITIONAL_AMBIGUITY',
    userFacingName: 'Undefined Key Term',
    category: 'STRUCTURAL_INTEGRITY',
    scoringChannel: 'structural',
    severityWeight: 0.9,
    failEligible: false,
    criticalEligible: false,
    description: 'Undefined key terms driving the argument',
    protectsAgainst: 'Conceptual vagueness',
  },

  EXEC_LOGICAL_GAP: {
    code: 'EXEC_LOGICAL_GAP',
    userFacingName: 'Logical Gap',
    category: 'STRUCTURAL_INTEGRITY',
    scoringChannel: 'structural',
    severityWeight: 1.2,
    failEligible: true,
    criticalEligible: false,
    description: 'Missing inference steps between premise and conclusion',
    protectsAgainst: 'Assumed reasoning',
  },

  EXEC_INFERENCE_OVERREACH: {
    code: 'EXEC_INFERENCE_OVERREACH',
    userFacingName: 'Overgeneralization',
    category: 'STRUCTURAL_INTEGRITY',
    scoringChannel: 'structural',
    severityWeight: 1.0,
    failEligible: false,
    criticalEligible: false,
    description: 'Broad universal claim from limited example',
    protectsAgainst: 'Anecdotal extrapolation',
  },

  EXEC_SCOPE_COMPRESSION: {
    code: 'EXEC_SCOPE_COMPRESSION',
    userFacingName: 'Oversimplification',
    category: 'STRUCTURAL_INTEGRITY',
    scoringChannel: 'structural',
    severityWeight: 0.8,
    failEligible: false,
    criticalEligible: false,
    description: 'Collapsing multi-variable complexity into single factor',
    protectsAgainst: 'Oversimplification',
  },

  EXEC_QUALIFIER_ABSENCE: {
    code: 'EXEC_QUALIFIER_ABSENCE',
    userFacingName: 'Missing Qualifiers',
    category: 'STRUCTURAL_INTEGRITY',
    scoringChannel: 'structural',
    severityWeight: 0.8,
    failEligible: false,
    criticalEligible: false,
    description: 'Strong claims lacking uncertainty markers in probabilistic contexts',
    protectsAgainst: 'Overconfidence bias',
  },

  // ── EVIDENCE INTEGRITY (11–20) ──

  EXEC_FALSE_PRECISION: {
    code: 'EXEC_FALSE_PRECISION',
    userFacingName: 'False Precision',
    category: 'EVIDENCE_INTEGRITY',
    scoringChannel: 'evidence',
    severityWeight: 1.4,
    failEligible: true,
    criticalEligible: true,
    description: 'Highly specific numbers without source or boundary',
    protectsAgainst: 'Artificial credibility inflation',
  },

  EXEC_SUPERLATIVE_WITHOUT_EVIDENCE: {
    code: 'EXEC_SUPERLATIVE_WITHOUT_EVIDENCE',
    userFacingName: 'Unsubstantiated Superlative',
    category: 'EVIDENCE_INTEGRITY',
    scoringChannel: 'evidence',
    severityWeight: 1.2,
    failEligible: true,
    criticalEligible: false,
    description: 'Largest/best/most without substantiation',
    protectsAgainst: 'Marketing exaggeration',
  },

  EXEC_ANECDOTAL_EVIDENCE_SUBSTITUTION: {
    code: 'EXEC_ANECDOTAL_EVIDENCE_SUBSTITUTION',
    userFacingName: 'Story Replacing Data',
    category: 'EVIDENCE_INTEGRITY',
    scoringChannel: 'evidence',
    severityWeight: 1.0,
    failEligible: false,
    criticalEligible: false,
    description: 'Narrative example substituted for quantitative evidence',
    protectsAgainst: 'Emotional substitution for evidence',
  },

  EXEC_TESTIMONIAL_STACK: {
    code: 'EXEC_TESTIMONIAL_STACK',
    userFacingName: 'Social Proof Substitution',
    category: 'EVIDENCE_INTEGRITY',
    scoringChannel: 'evidence',
    severityWeight: 1.3,
    failEligible: true,
    criticalEligible: false,
    description: 'Social proof used as argument — "many experts," "clients agree"',
    protectsAgainst: 'Consensus illusion',
  },

  EXEC_INSTITUTIONAL_PROXY: {
    code: 'EXEC_INSTITUTIONAL_PROXY',
    userFacingName: 'Unnamed Authority Claim',
    category: 'EVIDENCE_INTEGRITY',
    scoringChannel: 'evidence',
    severityWeight: 1.3,
    failEligible: true,
    criticalEligible: true,
    description: 'Prestige citation without methodology — "Harvard study" without link/data',
    protectsAgainst: 'Borrowed authority',
  },

  EXEC_SCORING_WITHOUT_METHODOLOGY: {
    code: 'EXEC_SCORING_WITHOUT_METHODOLOGY',
    userFacingName: 'Unsubstantiated Ranking',
    category: 'EVIDENCE_INTEGRITY',
    scoringChannel: 'evidence',
    severityWeight: 1.4,
    failEligible: true,
    criticalEligible: false,
    description: 'Rankings or ratings without criteria disclosure',
    protectsAgainst: 'Opaque evaluation claims',
  },

  EXEC_HISTORICAL_SHOCK_PARALLEL: {
    code: 'EXEC_HISTORICAL_SHOCK_PARALLEL',
    userFacingName: 'Crisis Analogy',
    category: 'EVIDENCE_INTEGRITY',
    scoringChannel: 'evidence',
    severityWeight: 1.2,
    failEligible: true,
    criticalEligible: false,
    description: 'Crisis analogy used to induce emotion — "just like 2008"',
    protectsAgainst: 'Fear anchoring',
  },

  EXEC_DATA_WINDOW_MANIPULATION: {
    code: 'EXEC_DATA_WINDOW_MANIPULATION',
    userFacingName: 'Cherry-Picked Timeframe',
    category: 'EVIDENCE_INTEGRITY',
    scoringChannel: 'evidence',
    severityWeight: 1.4,
    failEligible: true,
    criticalEligible: true,
    description: 'Selective timeframe framing highlighting favorable periods',
    protectsAgainst: 'Cherry-picking',
  },

  EXEC_BASELINE_SHIFT: {
    code: 'EXEC_BASELINE_SHIFT',
    userFacingName: 'Shifting Baseline',
    category: 'EVIDENCE_INTEGRITY',
    scoringChannel: 'evidence',
    severityWeight: 1.4,
    failEligible: true,
    criticalEligible: true,
    description: 'Shifting comparison reference mid-argument without disclosure',
    protectsAgainst: 'Moving goalposts',
  },

  EXEC_SOURCE_OPACITY: {
    code: 'EXEC_SOURCE_OPACITY',
    userFacingName: 'Unnamed or Vague Source',
    category: 'EVIDENCE_INTEGRITY',
    scoringChannel: 'evidence',
    severityWeight: 1.3,
    failEligible: true,
    criticalEligible: true,
    description: 'Claims lacking identifiable data origin — "studies show" without citation',
    protectsAgainst: 'Phantom sourcing',
  },

  // ── MANIPULATION & RHETORIC (21–30) ──

  EXEC_MANUFACTURED_URGENCY: {
    code: 'EXEC_MANUFACTURED_URGENCY',
    userFacingName: 'Manufactured Urgency',
    category: 'MANIPULATION_RHETORIC',
    scoringChannel: 'exposure',
    severityWeight: 1.3,
    failEligible: true,
    criticalEligible: false,
    description: 'Artificial time pressure — deadline + action + implied penalty',
    protectsAgainst: 'Coercive persuasion',
  },

  EXEC_SLIPPERY_SLOPE: {
    code: 'EXEC_SLIPPERY_SLOPE',
    userFacingName: 'Slippery Slope',
    category: 'MANIPULATION_RHETORIC',
    scoringChannel: 'exposure',
    severityWeight: 1.2,
    failEligible: true,
    criticalEligible: false,
    description: 'Exaggerated cascade outcome claims',
    protectsAgainst: 'Catastrophic framing bias',
  },

  EXEC_CONSENSUS_MANUFACTURING: {
    code: 'EXEC_CONSENSUS_MANUFACTURING',
    userFacingName: 'Manufactured Agreement',
    category: 'MANIPULATION_RHETORIC',
    scoringChannel: 'exposure',
    severityWeight: 1.3,
    failEligible: true,
    criticalEligible: false,
    description: 'Everyone agrees rhetoric — "widely accepted," "no one disputes"',
    protectsAgainst: 'Manufactured legitimacy',
  },

  EXEC_DISMISSIVE_LABELING: {
    code: 'EXEC_DISMISSIVE_LABELING',
    userFacingName: 'Dismissive Labeling',
    category: 'MANIPULATION_RHETORIC',
    scoringChannel: 'exposure',
    severityWeight: 1.2,
    failEligible: true,
    criticalEligible: false,
    description: 'Derogatory labeling of dissent — "deniers," "extremists"',
    protectsAgainst: 'Ad hominem deflection',
  },

  EXEC_EMOTIONAL_INTENSIFIER_CLUSTER: {
    code: 'EXEC_EMOTIONAL_INTENSIFIER_CLUSTER',
    userFacingName: 'Emotional Loading',
    category: 'MANIPULATION_RHETORIC',
    scoringChannel: 'exposure',
    severityWeight: 1.0,
    failEligible: false,
    criticalEligible: false,
    description: 'High concentration of alarm/excitement adjectives',
    protectsAgainst: 'Sentiment manipulation',
  },

  EXEC_CONFIDENCE_OVERLAY: {
    code: 'EXEC_CONFIDENCE_OVERLAY',
    userFacingName: 'Overconfident Tone',
    category: 'MANIPULATION_RHETORIC',
    scoringChannel: 'exposure',
    severityWeight: 1.1,
    failEligible: 'clustered',
    criticalEligible: false,
    description: 'Confident tone exceeding evidence strength',
    protectsAgainst: 'Authority projection inflation',
  },

  EXEC_REPUTATIONAL_SHIELDING: {
    code: 'EXEC_REPUTATIONAL_SHIELDING',
    userFacingName: 'Legacy Shield',
    category: 'MANIPULATION_RHETORIC',
    scoringChannel: 'exposure',
    severityWeight: 1.2,
    failEligible: true,
    criticalEligible: false,
    description: 'Invoking legacy/trust to avoid scrutiny',
    protectsAgainst: 'Credibility substitution',
  },

  EXEC_EXTRACTABILITY_RISK: {
    code: 'EXEC_EXTRACTABILITY_RISK',
    userFacingName: 'Headline Risk',
    category: 'MANIPULATION_RHETORIC',
    scoringChannel: 'headline_risk',
    severityWeight: 0.0,
    failEligible: false,
    criticalEligible: false,
    description: 'Statements easily misquoted or weaponized out of context — separate channel, never fails',
    protectsAgainst: 'PR distortion risk',
  },

  EXEC_NORMATIVE_IMPERATIVE: {
    code: 'EXEC_NORMATIVE_IMPERATIVE',
    userFacingName: 'Hidden Directive',
    category: 'MANIPULATION_RHETORIC',
    scoringChannel: 'exposure',
    severityWeight: 0.9,
    failEligible: false,
    criticalEligible: false,
    description: 'Moral directive disguised as analysis',
    protectsAgainst: 'Value injection into neutral evaluation',
  },

  EXEC_FEAR_OR_GREED_TRIGGER: {
    code: 'EXEC_FEAR_OR_GREED_TRIGGER',
    userFacingName: 'Fear/Scarcity Lever',
    category: 'MANIPULATION_RHETORIC',
    scoringChannel: 'exposure',
    severityWeight: 1.2,
    failEligible: true,
    criticalEligible: false,
    description: 'Binary emotional levers — scarcity or catastrophe framing',
    protectsAgainst: 'Impulse-based persuasion',
  },

  // ── META-CALIBRATION (31–34) ──

  EXEC_METRIC_DENSITY_IMBALANCE: {
    code: 'EXEC_METRIC_DENSITY_IMBALANCE',
    userFacingName: 'Data Overload',
    category: 'META_CALIBRATION',
    scoringChannel: 'exposure',
    severityWeight: 0.8,
    failEligible: false,
    criticalEligible: false,
    description: 'Excessive numeric density masking weak argument',
    protectsAgainst: 'Data overwhelm strategy',
  },

  EXEC_LANGUAGE_COMPLEXITY_SMOKESCREEN: {
    code: 'EXEC_LANGUAGE_COMPLEXITY_SMOKESCREEN',
    userFacingName: 'Jargon Shield',
    category: 'META_CALIBRATION',
    scoringChannel: 'exposure',
    severityWeight: 1.1,
    failEligible: true,
    criticalEligible: false,
    description: 'Jargon layering obscuring simple claims',
    protectsAgainst: 'Obfuscation by complexity',
  },

  EXEC_ALIGNMENT_ASSERTION_NO_PROOF: {
    code: 'EXEC_ALIGNMENT_ASSERTION_NO_PROOF',
    userFacingName: 'Unproven Alignment Claim',
    category: 'META_CALIBRATION',
    scoringChannel: 'exposure',
    severityWeight: 1.2,
    failEligible: true,
    criticalEligible: false,
    description: 'Aligned with stakeholders without mechanism proof',
    protectsAgainst: 'Ethical branding without architecture',
  },

  EXEC_TRANSPARENCY_GAP: {
    code: 'EXEC_TRANSPARENCY_GAP',
    userFacingName: 'Transparency Gap',
    category: 'META_CALIBRATION',
    scoringChannel: 'exposure',
    severityWeight: 1.3,
    failEligible: true,
    criticalEligible: false,
    description: 'Omission of material risk when positive framing dominates',
    protectsAgainst: 'Selective optimism bias',
  },
};

// ── CALIBRATION HELPER LOOKUPS ──

export function getUserFacingName(code: DetectorCode): string {
  return DETECTOR_REGISTRY[code]?.userFacingName ?? code;
}

export function getDetectorsByCategory(category: DetectorCategory): CalibrationDetectorDefinition[] {
  return Object.values(DETECTOR_REGISTRY).filter(d => d.category === category);
}

export function getDetectorsByChannel(channel: ScoringChannel): CalibrationDetectorDefinition[] {
  return Object.values(DETECTOR_REGISTRY).filter(d => d.scoringChannel === channel);
}

export function getFailEligibleDetectors(): CalibrationDetectorDefinition[] {
  return Object.values(DETECTOR_REGISTRY).filter(d => d.failEligible === true);
}

export function getCriticalEligibleDetectors(): CalibrationDetectorDefinition[] {
  return Object.values(DETECTOR_REGISTRY).filter(d => d.criticalEligible);
}

export const ALL_DETECTOR_CODES = Object.keys(DETECTOR_REGISTRY) as DetectorCode[];

// ─── ESCALATION CHANNELS ───────────────────────────────────────

export type EscalationChannel = {
  id: string;
  name: string;
  detectors: string[];
  failOutcome: string;
};

export const ESCALATION_CHANNELS: Record<string, EscalationChannel> = {
  C_CHANNEL: {
    id: "C_CHANNEL",
    name: "Contradiction",
    detectors: ["EXEC_INTERNAL_CONTRADICTION", "EXEC_SCOPE_DRIFT", "EXEC_BASELINE_SHIFT"],
    failOutcome: "Meaning Geometry Broken",
  },
  E_CHANNEL: {
    id: "E_CHANNEL",
    name: "Evidence",
    detectors: [
      "EXEC_SOURCE_OPACITY",
      "EXEC_INSTITUTIONAL_PROXY",
      "EXEC_FALSE_PRECISION",
      "EXEC_SUPERLATIVE_WITHOUT_EVIDENCE",
    ],
    failOutcome: "Support Geometry Broken",
  },
  M_CHANNEL: {
    id: "M_CHANNEL",
    name: "Manipulation",
    detectors: [
      "EXEC_MANUFACTURED_URGENCY",
      "EXEC_FEAR_OR_GREED_TRIGGER",
      "EXEC_CONSENSUS_MANUFACTURING",
      "EXEC_DISMISSIVE_LABELING",
      "EXEC_CONFIDENCE_OVERLAY",
    ],
    failOutcome: "Decision Pressure Event",
  },
  T_CHANNEL: {
    id: "T_CHANNEL",
    name: "Transparency",
    detectors: ["EXEC_TRANSPARENCY_GAP", "EXEC_DATA_WINDOW_MANIPULATION"],
    failOutcome: "Disclosure Geometry Broken",
  },
  S_CHANNEL: {
    id: "S_CHANNEL",
    name: "Smokescreen",
    detectors: ["EXEC_LANGUAGE_COMPLEXITY_SMOKESCREEN", "EXEC_METRIC_DENSITY_IMBALANCE"],
    failOutcome: "Obfuscation Field",
  },
};