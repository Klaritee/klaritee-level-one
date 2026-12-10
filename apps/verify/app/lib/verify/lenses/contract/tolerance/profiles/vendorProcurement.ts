import type { ContractToleranceProfile } from "../types";

export const vendorProcurementToleranceProfile: ContractToleranceProfile = {
  contractType: "vendor_procurement",
  displayName: "Vendor / Procurement Agreement",
  description: "Buyer-vendor calibration centered on acceptance, deliverables, payment alignment, and performance accountability.",
  suppressedDetectors: [],
  tolerances: {
    CONTRACT_NOTICE_WINDOW_CONFLICT: "high",
    CONTRACT_OBLIGATION_ASYMMETRY: "med",
    CONTRACT_UNILATERAL_TERMINATION_POWER: "med",
    CONTRACT_INDEMNITY_ASYMMETRY: "med",
    CONTRACT_LIABILITY_CAP_IMBALANCE: "med",
    CONTRACT_FINANCIAL_PENALTY_IMBALANCE: "med",
  },
};
