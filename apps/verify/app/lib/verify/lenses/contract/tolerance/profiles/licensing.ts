import type { ContractToleranceProfile } from "../types";

export const licensingToleranceProfile: ContractToleranceProfile = {
  contractType: "licensing",
  displayName: "Licensing Agreement",
  description: "IP licensing calibration with elevated attention on economic scope, royalties, and liability carve-outs.",
  suppressedDetectors: [],
  tolerances: {
    CONTRACT_REFERENCE_BREAK: "high",
    CONTRACT_NOTICE_WINDOW_CONFLICT: "high",
    CONTRACT_PERFORMANCE_METRIC_VOID: "low",
    CONTRACT_PRICE_ESCALATION_UNDEFINED: "med",
  },
};
