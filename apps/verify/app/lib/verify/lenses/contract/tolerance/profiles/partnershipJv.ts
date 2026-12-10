import type { ContractToleranceProfile } from "../types";

export const partnershipJvToleranceProfile: ContractToleranceProfile = {
  contractType: "partnership_jv",
  displayName: "Partnership / Joint Venture",
  description: "Governance-heavy calibration where allocation and control asymmetries remain important but some structural complexity is expected.",
  suppressedDetectors: [],
  tolerances: {
    CONTRACT_REFERENCE_BREAK: "high",
    CONTRACT_AMBIGUOUS_TERM_USAGE: "high",
    CONTRACT_OBLIGATION_ASYMMETRY: "med",
    CONTRACT_MUTUALITY_FAILURE: "med",
    CONTRACT_JURISDICTION_ADVANTAGE: "med",
  },
};
