import type { ContractToleranceProfile } from "../types";

export const nonCompeteToleranceProfile: ContractToleranceProfile = {
  contractType: "non_compete",
  displayName: "Non-Compete Agreement",
  description: "Restrictive-covenant calibration emphasizing duration, notice, renewal, and termination mechanics.",
  suppressedDetectors: [],
  tolerances: {
    CONTRACT_CONFIDENTIALITY_ASYMMETRY: "low",
    CONTRACT_PAYMENT_TRIGGER_AMBIGUITY: "high",
    CONTRACT_DELIVERABLE_PAYMENT_MISMATCH: "high",
    CONTRACT_PRICE_ESCALATION_UNDEFINED: "high",
  },
};
