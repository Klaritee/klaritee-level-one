import type { ContractToleranceProfile } from "../types";

export const ndaToleranceProfile: ContractToleranceProfile = {
  contractType: "nda",
  displayName: "Non-Disclosure Agreement",
  description: "Confidentiality-focused calibration that suppresses payment-frontloading concerns and de-emphasizes commercial economics.",
  suppressedDetectors: [],
  tolerances: {
    CONTRACT_DELIVERABLE_PAYMENT_MISMATCH: "low",
    CONTRACT_COMPENSATION_SCOPE_DRIFT: "low",
    CONTRACT_PRICE_ESCALATION_UNDEFINED: "low",
    CONTRACT_FINANCIAL_PENALTY_IMBALANCE: "low",
    CONTRACT_PAYMENT_TRIGGER_AMBIGUITY: "low",
    CONTRACT_PAYMENT_FRONTLOAD_RISK: "low",
    CONTRACT_PERFORMANCE_METRIC_VOID: "low",
    CONTRACT_CONFIDENTIALITY_ASYMMETRY: "med",
  },
};
