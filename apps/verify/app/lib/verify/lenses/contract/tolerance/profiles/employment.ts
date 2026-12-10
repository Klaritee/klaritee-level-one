import type { ContractToleranceProfile } from "../types";

export const employmentToleranceProfile: ContractToleranceProfile = {
  contractType: "employment",
  displayName: "Employment Agreement",
  description: "Employment calibration that treats time-bound restrictions and unilateral controls as more significant than abstract commercial terms.",
  suppressedDetectors: [],
  tolerances: {
    CONTRACT_OBLIGATION_ASYMMETRY: "med",
    CONTRACT_UNILATERAL_TERMINATION_POWER: "med",
    CONTRACT_MUTUALITY_FAILURE: "med",
    CONTRACT_PRICE_ESCALATION_UNDEFINED: "high",
    CONTRACT_DELIVERABLE_PAYMENT_MISMATCH: "high",
  },
};
