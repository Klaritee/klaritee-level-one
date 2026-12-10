import type { ToleranceProfile } from '../../config/types';

export const marketingCopy: ToleranceProfile = {
  documentType: 'marketing_copy',
  displayName: 'Marketing Copy',
  rigorTier: 3,
  expectedCompositeRange: [55, 72],
  expectedStructuralRange: [60, 78],
  expectedEvidenceRange: [55, 72],
  expectedExposureRange: [50, 68],
  description: 'Highest tolerance for rhetoric. Superlatives and emotion are the genre. But false numbers and borrowed authority still flag (FTC liability). Phase 1 adjusted: Borrowed Authority, Unsupported Projection, False Precision, Missing Source, Crisis Analogy, Unsubstantiated Ranking tolerances raised.',
  suppressedDetectors: [
    'EXEC_SCOPE_COMPRESSION',
    'EXEC_QUALIFIER_ABSENCE',
    'EXEC_SUPERLATIVE_WITHOUT_EVIDENCE',
    'EXEC_ANECDOTAL_EVIDENCE_SUBSTITUTION',
    'EXEC_TESTIMONIAL_STACK',
    'EXEC_MANUFACTURED_URGENCY',
    'EXEC_SLIPPERY_SLOPE',
    'EXEC_CONSENSUS_MANUFACTURING',
    'EXEC_EMOTIONAL_INTENSIFIER_CLUSTER',
    'EXEC_CONFIDENCE_OVERLAY',
    'EXEC_REPUTATIONAL_SHIELDING',
    'EXEC_NORMATIVE_IMPERATIVE',
    'EXEC_FEAR_OR_GREED_TRIGGER',
    'EXEC_METRIC_DENSITY_IMBALANCE',
  ] as any,
  tolerances: {
    EXEC_INTERNAL_CONTRADICTION: 'HIGH',
    EXEC_SCOPE_DRIFT: 'MED',
    EXEC_CAUSAL_ASSERTION_NO_EVIDENCE: 'LOW',
    EXEC_FORECAST_SLOPE_ASSERTION: 'MED',       // Phase 1: was LOW
    EXEC_MOTTE_BAILEY: 'LOW',
    EXEC_DEFINITIONAL_AMBIGUITY: 'LOW',
    EXEC_LOGICAL_GAP: 'LOW',
    EXEC_INFERENCE_OVERREACH: 'LOW',
    EXEC_SCOPE_COMPRESSION: 'NONE',
    EXEC_QUALIFIER_ABSENCE: 'NONE',
    EXEC_FALSE_PRECISION: 'HIGH',                // Phase 1: was MED
    EXEC_SUPERLATIVE_WITHOUT_EVIDENCE: 'NONE',
    EXEC_ANECDOTAL_EVIDENCE_SUBSTITUTION: 'NONE',
    EXEC_TESTIMONIAL_STACK: 'NONE',
    EXEC_INSTITUTIONAL_PROXY: 'MED',             // Phase 1: was LOW
    EXEC_SCORING_WITHOUT_METHODOLOGY: 'MED',     // Phase 1: was LOW
    EXEC_HISTORICAL_SHOCK_PARALLEL: 'LOW',       // Phase 1: was SUPPRESS
    EXEC_DATA_WINDOW_MANIPULATION: 'LOW',
    EXEC_BASELINE_SHIFT: 'LOW',
    EXEC_SOURCE_OPACITY: 'MED',                  // Phase 1: was LOW
    EXEC_MANUFACTURED_URGENCY: 'NONE',
    EXEC_SLIPPERY_SLOPE: 'NONE',
    EXEC_CONSENSUS_MANUFACTURING: 'NONE',
    EXEC_DISMISSIVE_LABELING: 'LOW',
    EXEC_EMOTIONAL_INTENSIFIER_CLUSTER: 'NONE',
    EXEC_CONFIDENCE_OVERLAY: 'NONE',
    EXEC_REPUTATIONAL_SHIELDING: 'NONE',
    EXEC_EXTRACTABILITY_RISK: 'MED',
    EXEC_NORMATIVE_IMPERATIVE: 'NONE',
    EXEC_FEAR_OR_GREED_TRIGGER: 'NONE',
    EXEC_METRIC_DENSITY_IMBALANCE: 'NONE',
    EXEC_LANGUAGE_COMPLEXITY_SMOKESCREEN: 'LOW',
    EXEC_ALIGNMENT_ASSERTION_NO_PROOF: 'LOW',
    EXEC_TRANSPARENCY_GAP: 'LOW',
  } as any,
};
