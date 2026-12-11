// app/lib/verify/lenses/contract/runContractLens.ts
// Runs buildContractModel then all 37 detectors + scoring mapper.

import type { ContractModel, ContractFinding, ContractType } from "./types";
import { buildContractModel } from "./model/buildContractModel";
import {
  scoreContractLens,
  type ContractScoreOutput,
} from "./scoring/scoreContractLens";
import { getToleranceOutcome } from "./tolerance";

import { detectReferenceBroken } from "./detectors/contractReferenceBroken";
import { detectObligationTriggerMissing } from "./detectors/contractObligationTriggerMissing";
import { detectObligationAsymmetry } from "./detectors/contractObligationAsymmetry";
import { detectDurationUndefined } from "./detectors/contractDurationUndefined";
import { detectAutoRenewalAmbiguity } from "./detectors/contractAutoRenewalAmbiguity";
import { detectPaymentTriggerAmbiguity } from "./detectors/contractPaymentTriggerAmbiguity";
import { detectDeliverablePaymentMismatch } from "./detectors/contractDeliverablePaymentMismatch";
import { detectUnlimitedLiability } from "./detectors/contractUnlimitedLiability";
import { detectAmbiguousTermUsage } from "./detectors/contractAmbiguousTermUsage";
import { detectIndemnityAsymmetry } from "./detectors/contractIndemnityAsymmetry";
import { detectInternalContradiction } from "./detectors/contractInternalContradiction";
import { detectScopeDrift } from "./detectors/contractScopeDrift";
import { detectDefinitionInconsistency } from "./detectors/contractDefinitionInconsistency";
import { detectUnilateralTermination } from "./detectors/contractUnilateralTermination";
import { detectMutualityFailure } from "./detectors/contractMutualityFailure";
import { detectPerformanceWithoutCounterpart } from "./detectors/contractPerformanceWithoutCounterpart";
import { detectLiabilityCapImbalance } from "./detectors/contractLiabilityCapImbalance";
import { detectIndemnityScopeExpansion } from "./detectors/contractIndemnityScopeExpansion";
import { detectRemedyWithoutTrigger } from "./detectors/contractRemedyWithoutTrigger";
import { detectCompensationScopeDrift } from "./detectors/contractCompensationScopeDrift";
import { detectPriceEscalationUndefined } from "./detectors/contractPriceEscalationUndefined";
import { detectFinancialPenaltyImbalance } from "./detectors/contractFinancialPenaltyImbalance";
import { detectTimelineConflict } from "./detectors/contractTimelineConflict";
import { detectNoticeWindowConflict } from "./detectors/contractNoticeWindowConflict";
import { detectEventSequenceFailure } from "./detectors/contractEventSequenceFailure";
import { detectIndemnityExplosion } from "./detectors/contractIndemnityExplosion";
import { detectLiabilityCapEvasion } from "./detectors/contractLiabilityCapEvasion";
import { detectTerminationTrap } from "./detectors/contractTerminationTrap";
import { detectPerpetualRenewalTrap } from "./detectors/contractPerpetualRenewalTrap";
import { detectScopeExpansionLoop } from "./detectors/contractScopeExpansionLoop";
import { detectPaymentFrontloadRisk } from "./detectors/contractPaymentFrontloadRisk";
import { detectDataLiabilityVoid } from "./detectors/contractDataLiabilityVoid";
import { detectConfidentialityAsymmetry } from "./detectors/contractConfidentialityAsymmetry";
import { detectPerformanceMetricVoid } from "./detectors/contractPerformanceMetricVoid";
import { detectForceMajeureOverreach } from "./detectors/contractForceMajeureOverreach";
import { detectJurisdictionAdvantage } from "./detectors/contractJurisdictionAdvantage";
import { detectRemedyBlock } from "./detectors/contractRemedyBlock";
import { detectWarrantyDisclaimerOverreach } from "./detectors/contractWarrantyDisclaimerOverreach";
import { detectSilentAssignment } from "./detectors/contractSilentAssignment";
import { detectSurvivalOverreach } from "./detectors/contractSurvivalOverreach";
import { detectIpAssignmentOverreach } from "./detectors/contractIpAssignmentOverreach";
import { detectRestrictiveCovenantOverbreadth } from "./detectors/contractRestrictiveCovenantOverbreadth";
import { detectGenrePurposeDeviation } from "./detectors/contractGenrePurposeDeviation";

export type ContractLensResult = {
  model: ContractModel;
  findings: ContractFinding[];
  score: ContractScoreOutput;
  detectorCount: number;
  runDurationMs: number;
  contractType: ContractType;
};

const DETECTORS: Array<
  (model: ContractModel, contractType?: ContractType) => ContractFinding[]
> = [
  detectReferenceBroken,
  detectObligationTriggerMissing,
  detectObligationAsymmetry,
  detectDurationUndefined,
  detectAutoRenewalAmbiguity,
  detectPaymentTriggerAmbiguity,
  detectDeliverablePaymentMismatch,
  detectUnlimitedLiability,
  detectAmbiguousTermUsage,
  detectIndemnityAsymmetry,
  detectInternalContradiction,
  detectScopeDrift,
  detectDefinitionInconsistency,
  detectUnilateralTermination,
  detectMutualityFailure,
  detectPerformanceWithoutCounterpart,
  detectLiabilityCapImbalance,
  detectIndemnityScopeExpansion,
  detectRemedyWithoutTrigger,
  detectCompensationScopeDrift,
  detectPriceEscalationUndefined,
  detectFinancialPenaltyImbalance,
  detectTimelineConflict,
  detectNoticeWindowConflict,
  detectEventSequenceFailure,
  detectIndemnityExplosion,
  detectLiabilityCapEvasion,
  detectTerminationTrap,
  detectPerpetualRenewalTrap,
  detectScopeExpansionLoop,
  detectPaymentFrontloadRisk,
  detectDataLiabilityVoid,
  detectConfidentialityAsymmetry,
  detectPerformanceMetricVoid,
  detectForceMajeureOverreach,
  detectJurisdictionAdvantage,
  detectRemedyBlock,
  detectWarrantyDisclaimerOverreach,
  detectSilentAssignment,
  detectSurvivalOverreach,
  detectIpAssignmentOverreach,
  detectRestrictiveCovenantOverbreadth,
  detectGenrePurposeDeviation,
];

function normalizeSeverity(severity: ContractFinding["severity"]): "low" | "med" | "high" | "critical" {
  return severity.toLowerCase() as "low" | "med" | "high" | "critical";
}

export function applyContractTolerance(findings: ContractFinding[], contractType: ContractType = "general"): ContractFinding[] {
  const calibratedFindings = findings
    .map((finding): ContractFinding | null => {
      const outcome = getToleranceOutcome(finding.code, contractType, normalizeSeverity(finding.severity));
      if (outcome.suppressed) {
        return null;
      }
      return {
        ...finding,
        reasonCode: finding.reasonCode ?? finding.code,
        rawSeverity: outcome.rawSeverity.toUpperCase() as ContractFinding["severity"],
        adjustedSeverity: outcome.adjustedSeverity.toUpperCase() as ContractFinding["severity"],
        toleranceMax: outcome.toleranceMax,
        withinTolerance: outcome.withinTolerance,
        exceedsTolerance: outcome.exceedsTolerance,
        clamped: outcome.clamped,
      };
    });

  return calibratedFindings.filter((finding): finding is ContractFinding => finding !== null);
}

function collapseObligationTriggerMissing(findings: ContractFinding[]): ContractFinding[] {
  const clustered = findings.filter((finding) => finding.code === "CONTRACT_OBLIGATION_TRIGGER_MISSING");
  if (clustered.length <= 1) return findings;

  const [first] = clustered;
  const merged: ContractFinding = {
    ...first,
    why: `${first.why} (${clustered.length} similar obligations)`,
    evidence: [...new Set(clustered.flatMap((finding) => finding.evidence))].slice(0, 8),
    occurrences: clustered.flatMap((finding) => finding.occurrences),
    tags: [...new Set([...first.tags, "clustered"])],
  };

  return [
    ...findings.filter((finding) => finding.code !== "CONTRACT_OBLIGATION_TRIGGER_MISSING"),
    merged,
  ];
}

export function runContractLens(raw: string, contractType: ContractType = "general"): ContractLensResult {
  const model = buildContractModel(raw);

  const rawFindings: ContractFinding[] = [];
  for (const detector of DETECTORS) {
    rawFindings.push(...detector(model, contractType));
  }

  const findings = collapseObligationTriggerMissing(
    applyContractTolerance(rawFindings, contractType)
  );
  const score = scoreContractLens(findings, model, contractType);
  const runDurationMs = 0;

  return {
    model,
    findings,
    score,
    detectorCount: DETECTORS.length,
    runDurationMs,
    contractType,
  };
}
