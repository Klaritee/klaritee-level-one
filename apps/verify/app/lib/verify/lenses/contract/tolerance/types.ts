import type { ContractType } from "../types";

export type ToleranceSeverity = "suppress" | "low" | "med" | "high" | "critical";
export type FindingSeverity = "low" | "med" | "high" | "critical";

export type ContractToleranceProfile = {
  contractType: ContractType;
  displayName: string;
  description: string;
  suppressedDetectors: string[];
  tolerances: Record<string, ToleranceSeverity>;
};

export type ToleranceOutcome = {
  suppressed: boolean;
  rawSeverity: FindingSeverity;
  adjustedSeverity: FindingSeverity;
  toleranceMax: ToleranceSeverity | null;
  withinTolerance: boolean;
  exceedsTolerance: boolean;
  clamped: boolean;
};
