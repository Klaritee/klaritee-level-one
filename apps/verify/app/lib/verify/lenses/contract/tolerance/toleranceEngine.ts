import type { ContractType } from "../types";
import type { ContractToleranceProfile, FindingSeverity, ToleranceOutcome, ToleranceSeverity } from "./types";
import { clampSeverityToTolerance, isSeverityAboveTolerance } from "./severity";
import { employmentToleranceProfile } from "./profiles/employment";
import { generalToleranceProfile } from "./profiles/general";
import { licensingToleranceProfile } from "./profiles/licensing";
import { msaToleranceProfile } from "./profiles/msa";
import { ndaToleranceProfile } from "./profiles/nda";
import { nonCompeteToleranceProfile } from "./profiles/nonCompete";
import { partnershipJvToleranceProfile } from "./profiles/partnershipJv";
import { saasLicenseToleranceProfile } from "./profiles/saasLicense";
import { vendorProcurementToleranceProfile } from "./profiles/vendorProcurement";

const PROFILES: Record<ContractType, ContractToleranceProfile> = {
  general: generalToleranceProfile,
  msa: msaToleranceProfile,
  nda: ndaToleranceProfile,
  saas_license: saasLicenseToleranceProfile,
  employment: employmentToleranceProfile,
  non_compete: nonCompeteToleranceProfile,
  licensing: licensingToleranceProfile,
  partnership_jv: partnershipJvToleranceProfile,
  vendor_procurement: vendorProcurementToleranceProfile,
};

export function getContractToleranceProfile(contractType: ContractType = "general"): ContractToleranceProfile {
  return PROFILES[contractType] ?? PROFILES.general;
}

export function isDetectorSuppressed(reasonCode: string, contractType: ContractType = "general"): boolean {
  const profile = getContractToleranceProfile(contractType);
  return profile.suppressedDetectors.includes(reasonCode) || profile.tolerances[reasonCode] === "suppress";
}

export function getMaxTolerance(reasonCode: string, contractType: ContractType = "general"): ToleranceSeverity {
  const profile = getContractToleranceProfile(contractType);
  return profile.tolerances[reasonCode] ?? "med";
}

export function getToleranceOutcome(
  reasonCode: string,
  contractType: ContractType = "general",
  rawSeverity: FindingSeverity
): ToleranceOutcome {
  const toleranceMax = getMaxTolerance(reasonCode, contractType);
  if (isDetectorSuppressed(reasonCode, contractType) || toleranceMax === "suppress") {
    return {
      suppressed: true,
      rawSeverity,
      adjustedSeverity: rawSeverity,
      toleranceMax: "suppress",
      withinTolerance: true,
      exceedsTolerance: false,
      clamped: false,
    };
  }
  const exceedsTolerance = isSeverityAboveTolerance(rawSeverity, toleranceMax);
  return {
    suppressed: false,
    rawSeverity,
    adjustedSeverity: clampSeverityToTolerance(rawSeverity, toleranceMax),
    toleranceMax,
    withinTolerance: !exceedsTolerance,
    exceedsTolerance,
    clamped: exceedsTolerance,
  };
}
