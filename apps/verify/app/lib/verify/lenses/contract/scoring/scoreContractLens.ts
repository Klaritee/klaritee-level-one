// app/lib/verify/lenses/contract/scoring/scoreContractLens.ts
// Scoring mapper for Contract Lens — dimensions, composite, power balance.

import type { ContractFinding, ContractModel, ContractType } from "../types";
import { CONTRACT_DETECTORS } from "../detectors/registry";
import {
  BASE_SEVERITY_DEDUCTIONS,
  getContractScoringProfile,
} from "./contractScoringProfile";

export type ContractScoreOutput = {
  dimensions: {
    structural: number;
    obligation: number;
    liability: number;
    economic: number;
    temporal: number;
  };
  composite: number;
  criticalCount: number;
  highCount: number;
  superDetectorsFired: string[];
  powerBalance: {
    vendorLeverage: number;
    customerLeverage: number;
  };
  expectedRanges: ReturnType<typeof getContractScoringProfile>["expectedRanges"];
  contractType: ContractType;
};

const SUPER_DIMENSION_MAP: Record<string, keyof ContractScoreOutput["dimensions"]> = {
  CONTRACT_INDEMNITY_EXPLOSION: "liability",
  CONTRACT_LIABILITY_CAP_EVASION: "liability",
  CONTRACT_DATA_LIABILITY_VOID: "liability",
  CONTRACT_REMEDY_BLOCK: "liability",
  CONTRACT_TERMINATION_TRAP: "obligation",
  CONTRACT_PERPETUAL_RENEWAL_TRAP: "obligation",
  CONTRACT_SCOPE_EXPANSION_LOOP: "obligation",
  CONTRACT_PERFORMANCE_METRIC_VOID: "obligation",
  CONTRACT_PAYMENT_FRONTLOAD_RISK: "economic",
  CONTRACT_FORCE_MAJEURE_OVERREACH: "structural",
  CONTRACT_JURISDICTION_ADVANTAGE: "structural",
  CONTRACT_CONFIDENTIALITY_ASYMMETRY: "structural",
};

const DIMENSION_MAP: Record<string, keyof ContractScoreOutput["dimensions"]> = {
  CONTRACT_REFERENCE_BREAK: "structural",
  CONTRACT_INTERNAL_CONTRADICTION: "structural",
  CONTRACT_SCOPE_DRIFT: "structural",
  CONTRACT_DEFINITION_INCONSISTENCY: "structural",
  CONTRACT_AMBIGUOUS_TERM_USAGE: "structural",
  CONTRACT_OBLIGATION_TRIGGER_MISSING: "obligation",
  CONTRACT_OBLIGATION_ASYMMETRY: "obligation",
  CONTRACT_UNILATERAL_TERMINATION_POWER: "obligation",
  CONTRACT_MUTUALITY_FAILURE: "obligation",
  CONTRACT_PERFORMANCE_WITHOUT_COUNTERPART: "obligation",
  CONTRACT_UNLIMITED_LIABILITY: "liability",
  CONTRACT_INDEMNITY_ASYMMETRY: "liability",
  CONTRACT_LIABILITY_CAP_IMBALANCE: "liability",
  CONTRACT_INDEMNITY_SCOPE_EXPANSION: "liability",
  CONTRACT_REMEDY_WITHOUT_TRIGGER: "liability",
  CONTRACT_PAYMENT_TRIGGER_AMBIGUITY: "economic",
  CONTRACT_DELIVERABLE_PAYMENT_MISMATCH: "economic",
  CONTRACT_COMPENSATION_SCOPE_DRIFT: "economic",
  CONTRACT_PRICE_ESCALATION_UNDEFINED: "economic",
  CONTRACT_FINANCIAL_PENALTY_IMBALANCE: "economic",
  CONTRACT_DURATION_UNDEFINED: "temporal",
  CONTRACT_AUTO_RENEWAL_AMBIGUITY: "temporal",
  CONTRACT_TIMELINE_CONFLICT: "temporal",
  CONTRACT_NOTICE_WINDOW_CONFLICT: "temporal",
  CONTRACT_EVENT_SEQUENCE_FAILURE: "temporal",
  CONTRACT_WARRANTY_DISCLAIMER_OVERREACH: "liability",
  CONTRACT_SILENT_ASSIGNMENT: "structural",
  CONTRACT_SURVIVAL_OVERREACH: "temporal",
  CONTRACT_IP_ASSIGNMENT_OVERREACH: "liability",
  CONTRACT_RESTRICTIVE_COVENANT_OVERBREADTH: "obligation",
  CONTRACT_GENRE_PURPOSE_DEVIATION: "structural",
  ...SUPER_DIMENSION_MAP,
};

const VENDOR_ADVANTAGE_CODES = new Set([
  "CONTRACT_UNILATERAL_TERMINATION_POWER",
  "CONTRACT_INDEMNITY_ASYMMETRY",
  "CONTRACT_LIABILITY_CAP_IMBALANCE",
  "CONTRACT_FINANCIAL_PENALTY_IMBALANCE",
  "CONTRACT_OBLIGATION_ASYMMETRY",
  "CONTRACT_TERMINATION_TRAP",
  "CONTRACT_SCOPE_EXPANSION_LOOP",
  "CONTRACT_INDEMNITY_EXPLOSION",
  "CONTRACT_LIABILITY_CAP_EVASION",
  "CONTRACT_PERPETUAL_RENEWAL_TRAP",
  "CONTRACT_PAYMENT_FRONTLOAD_RISK",
  "CONTRACT_DATA_LIABILITY_VOID",
  "CONTRACT_CONFIDENTIALITY_ASYMMETRY",
  "CONTRACT_JURISDICTION_ADVANTAGE",
  "CONTRACT_REMEDY_BLOCK",
  "CONTRACT_RESTRICTIVE_COVENANT_OVERBREADTH",
]);

const DETECTOR_TYPE_BOOSTS: Partial<
  Record<ContractType, Partial<Record<string, number>>>
> = {
  employment: {
    CONTRACT_OBLIGATION_ASYMMETRY: 1.5,
    CONTRACT_UNLIMITED_LIABILITY: 1.5,
    CONTRACT_INDEMNITY_ASYMMETRY: 1.5,
    CONTRACT_FINANCIAL_PENALTY_IMBALANCE: 1.5,
    CONTRACT_JURISDICTION_ADVANTAGE: 1.5,
    CONTRACT_DURATION_UNDEFINED: 2.0,
  },
  non_compete: {
    CONTRACT_OBLIGATION_ASYMMETRY: 1.5,
    CONTRACT_UNLIMITED_LIABILITY: 1.5,
    CONTRACT_FINANCIAL_PENALTY_IMBALANCE: 1.5,
    CONTRACT_JURISDICTION_ADVANTAGE: 1.5,
    CONTRACT_DURATION_UNDEFINED: 2.0,
    CONTRACT_RESTRICTIVE_COVENANT_OVERBREADTH: 2.0,
  },
  nda: {
    CONTRACT_OBLIGATION_ASYMMETRY: 1.5,
    CONTRACT_UNLIMITED_LIABILITY: 1.5,
    CONTRACT_INDEMNITY_ASYMMETRY: 1.5,
    CONTRACT_JURISDICTION_ADVANTAGE: 1.5,
    CONTRACT_GENRE_PURPOSE_DEVIATION: 1.75,
  },
  vendor_procurement: {
    CONTRACT_OBLIGATION_ASYMMETRY: 1.5,
    CONTRACT_INDEMNITY_ASYMMETRY: 1.5,
    CONTRACT_FINANCIAL_PENALTY_IMBALANCE: 1.5,
    CONTRACT_UNILATERAL_TERMINATION_POWER: 1.5,
  },
};

const POWER_BALANCE_TYPE_MULTIPLIER: Partial<Record<ContractType, number>> = {
  non_compete: 2.8,
  employment: 2.2,
  nda: 2.2,
  vendor_procurement: 2.0,
};

const TYPE_PENALTY_MULTIPLIER: Partial<Record<ContractType, number>> = {
  nda: 1.8,
  msa: 2.7,
  saas_license: 2.6,
  employment: 2.0,
  non_compete: 2.2,
  licensing: 2.7,
  partnership_jv: 2.3,
  vendor_procurement: 3.0,
};

const POWER_SHIFT_BY_SEVERITY: Record<string, number> = {
  CRITICAL: 8,
  HIGH: 5,
  MED: 2,
  LOW: 0,
};

function getEffectiveSeverity(finding: ContractFinding): ContractFinding["severity"] {
  return finding.adjustedSeverity ?? finding.severity;
}

function getClusteredTriggerPenalty(
  occurrenceCount: number,
  basePenalty: number
): number {
  let total = 0;
  for (let index = 0; index < occurrenceCount; index++) {
    total += index < 3 ? basePenalty : 2;
  }
  return total;
}

export function scoreContractLens(
  findings: ContractFinding[],
  _model: ContractModel,
  contractType: ContractType = "general"
): ContractScoreOutput {
  const profile = getContractScoringProfile(contractType);
  const dimensions = {
    structural: 100,
    obligation: 100,
    liability: 100,
    economic: 100,
    temporal: 100,
  };

  let criticalCount = 0;
  let highCount = 0;
  const superDetectorsFired: string[] = [];
  let vendorShift = 0;

  for (const finding of findings) {
    const severity = getEffectiveSeverity(finding);
    const deductionKey = severity.toLowerCase() as keyof typeof BASE_SEVERITY_DEDUCTIONS;
    const regEntry = CONTRACT_DETECTORS.find((detector) => detector.reasonCode === finding.code);
    const dim = DIMENSION_MAP[finding.code];
    const categoryKey = dim ?? (finding.contractCategory === "super" ? SUPER_DIMENSION_MAP[finding.code] : undefined);
    const categoryMultiplier = categoryKey ? profile.categoryMultipliers[categoryKey] : 1;
    const superMultiplier = regEntry?.isSuper || finding.contractCategory === "super"
      ? profile.categoryMultipliers.super
      : 1;
    const detectorBoost = DETECTOR_TYPE_BOOSTS[contractType]?.[finding.code] ?? 1;
    const repeatedTriggerPenalty =
      finding.code === "CONTRACT_OBLIGATION_TRIGGER_MISSING" && finding.occurrences.length > 0
        ? getClusteredTriggerPenalty(
            finding.occurrences.length,
            BASE_SEVERITY_DEDUCTIONS[deductionKey]
          )
        : BASE_SEVERITY_DEDUCTIONS[deductionKey];
    const deduction = Math.round(
      repeatedTriggerPenalty *
        categoryMultiplier *
        superMultiplier *
        detectorBoost *
        (TYPE_PENALTY_MULTIPLIER[contractType] ?? 1)
    );

    if (categoryKey) {
      dimensions[categoryKey] = Math.max(0, dimensions[categoryKey] - deduction);
    }

    if (severity === "CRITICAL") criticalCount++;
    if (severity === "HIGH") highCount++;

    if (regEntry?.isSuper && !superDetectorsFired.includes(finding.code)) {
      superDetectorsFired.push(finding.code);
    }

    if (VENDOR_ADVANTAGE_CODES.has(finding.code)) {
      const shift = Math.round(
        (POWER_SHIFT_BY_SEVERITY[severity] || 4) *
          profile.powerBalanceMultiplier *
          (POWER_BALANCE_TYPE_MULTIPLIER[contractType] ?? 1)
      );
      const summary = finding.why.toLowerCase();
      vendorShift += summary.includes("customer") && summary.includes("advantage") ? -shift : shift;
    }
  }

  const composite = Math.round(
    dimensions.structural * profile.dimensionWeights.structural +
      dimensions.obligation * profile.dimensionWeights.obligation +
      dimensions.liability * profile.dimensionWeights.liability +
      dimensions.economic * profile.dimensionWeights.economic +
      dimensions.temporal * profile.dimensionWeights.temporal
  );

  const vendorLeverage = Math.min(100, Math.max(0, 50 + vendorShift));
  const customerLeverage = 100 - vendorLeverage;

  return {
    dimensions,
    composite,
    criticalCount,
    highCount,
    superDetectorsFired,
    powerBalance: {
      vendorLeverage,
      customerLeverage,
    },
    expectedRanges: profile.expectedRanges,
    contractType,
  };
}
