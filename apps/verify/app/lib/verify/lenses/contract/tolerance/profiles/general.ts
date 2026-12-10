import type { ContractToleranceProfile } from "../types";

export const generalToleranceProfile: ContractToleranceProfile = {
  contractType: "general",
  displayName: "General Contract Assessment",
  description: "Balanced baseline tolerance profile for contracts without a specific genre override.",
  suppressedDetectors: [],
  tolerances: {
    CONTRACT_JURISDICTION_ADVANTAGE: "low",
  },
};
