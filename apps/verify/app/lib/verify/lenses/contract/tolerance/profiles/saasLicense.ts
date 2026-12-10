import type { ContractToleranceProfile } from "../types";

export const saasLicenseToleranceProfile: ContractToleranceProfile = {
  contractType: "saas_license",
  displayName: "SaaS / Software License",
  description: "Technology-license calibration that keeps liability and service-performance findings highly consequential.",
  suppressedDetectors: [],
  tolerances: {
    CONTRACT_AUTO_RENEWAL_AMBIGUITY: "med",
    CONTRACT_PRICE_ESCALATION_UNDEFINED: "med",
    CONTRACT_FORCE_MAJEURE_OVERREACH: "high",
    CONTRACT_JURISDICTION_ADVANTAGE: "high",
  },
};
