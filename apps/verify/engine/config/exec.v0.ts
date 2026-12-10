// engine/config/exec.v0.ts
// v0 Executive config: constants + thresholds.
// Keep deterministic: changes require golden-vector updates + version bump.

export const EXEC_CONFIG_V0 = {
  engine_version: "0.1.0",

  // Discounts (multipliers applied to raw severity)
  discounts: {
    EVIDENCE_DISCOUNT: 0.35, // numbers/ranges/metrics reduce hype penalties a lot
    SUPPORT_DISCOUNT: 0.45,  // mechanism/evidence reduces causal penalties
    HEDGE_DISCOUNT: 0.55,    // hedging reduces dominance penalties (not erase)
  },

  // Severity band cutoffs
  bands: {
    LOW: 0.10,
    MED: 0.30,
    HIGH: 0.55,
    CRITICAL: 0.80,
  },

  // Verdict thresholds
  thresholds: {
    FAIL_CRITICAL_DOMINANCE: 0.80,
    FAIL_CRITICAL_CAUSAL: 0.80,
    FAIL_STRUCTURAL_INTEGRITY_LT: 65,

    WARN_MAX_SEVERITY_GTE: 0.55,
    WARN_STRUCTURAL_INTEGRITY_RANGE: [65, 79] as const,
    WARN_EVIDENCE_SUPPORT_LT: 70,
  },

  // Deterministic tie-break priority (higher wins)
  reason_priority: [
    "EXEC_FORWARD_DOMINANCE_CLAIM",
    "EXEC_CAUSAL_ASSERTION_NO_EVIDENCE",
    "EXEC_UNSUPPORTED_SUPERLATIVE",
  ] as const,
} as const;
