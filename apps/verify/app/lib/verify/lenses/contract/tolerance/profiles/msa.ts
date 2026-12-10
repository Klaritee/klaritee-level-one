import type { ContractToleranceProfile } from "../types";

export const msaToleranceProfile: ContractToleranceProfile = {
  contractType: "msa",
  displayName: "Master Services Agreement",
  description: "Balanced services-contract calibration with slightly higher tolerance for timing mechanics than liability allocation issues.",
  suppressedDetectors: [],
  tolerances: {
    CONTRACT_INDEMNITY_ASYMMETRY: "med",
    CONTRACT_LIABILITY_CAP_IMBALANCE: "med",
    CONTRACT_AUTO_RENEWAL_AMBIGUITY: "med",
    CONTRACT_NOTICE_WINDOW_CONFLICT: "high",
    CONTRACT_REFERENCE_BREAK: "high",
  },
};
