import type { ContractType } from "../types";

export type ContractScoringDimension =
  | "structural"
  | "obligation"
  | "liability"
  | "economic"
  | "temporal";

export type ContractScoreRange = [number, number];

export type ContractExpectedRanges = {
  composite: ContractScoreRange;
  structural: ContractScoreRange;
  obligation: ContractScoreRange;
  liability: ContractScoreRange;
  economic: ContractScoreRange;
  temporal: ContractScoreRange;
};

export type ContractScoringProfile = {
  contractType: ContractType;
  dimensionWeights: Record<ContractScoringDimension, number>;
  categoryMultipliers: Record<ContractScoringDimension | "super", number>;
  powerBalanceMultiplier: number;
  expectedRanges: ContractExpectedRanges;
};

export const BASE_SEVERITY_DEDUCTIONS = {
  low: 3,
  med: 8,
  high: 15,
  critical: 25,
} as const;

export const CONTRACT_SCORING_PROFILES: Record<
  ContractType,
  ContractScoringProfile
> = {
  general: {
    contractType: "general",
    dimensionWeights: {
      structural: 0.2,
      obligation: 0.2,
      liability: 0.25,
      economic: 0.2,
      temporal: 0.15,
    },
    categoryMultipliers: {
      structural: 1.0,
      obligation: 1.0,
      liability: 1.0,
      economic: 1.0,
      temporal: 1.0,
      super: 1.2,
    },
    powerBalanceMultiplier: 1.0,
    expectedRanges: {
      composite: [78, 90],
      structural: [85, 96],
      obligation: [78, 90],
      liability: [72, 86],
      economic: [76, 90],
      temporal: [78, 90],
    },
  },
  msa: {
    contractType: "msa",
    dimensionWeights: {
      structural: 0.18,
      obligation: 0.22,
      liability: 0.28,
      economic: 0.18,
      temporal: 0.14,
    },
    categoryMultipliers: {
      structural: 1.0,
      obligation: 1.05,
      liability: 1.1,
      economic: 1.0,
      temporal: 0.95,
      super: 1.2,
    },
    powerBalanceMultiplier: 1.0,
    expectedRanges: {
      composite: [74, 88],
      structural: [84, 95],
      obligation: [74, 88],
      liability: [68, 84],
      economic: [74, 88],
      temporal: [76, 90],
    },
  },
  nda: {
    contractType: "nda",
    dimensionWeights: {
      structural: 0.28,
      obligation: 0.18,
      liability: 0.26,
      economic: 0.08,
      temporal: 0.2,
    },
    categoryMultipliers: {
      structural: 1.1,
      obligation: 0.95,
      liability: 1.05,
      economic: 0.7,
      temporal: 0.9,
      super: 1.15,
    },
    powerBalanceMultiplier: 0.9,
    expectedRanges: {
      composite: [84, 95],
      structural: [88, 98],
      obligation: [82, 94],
      liability: [78, 92],
      economic: [92, 99],
      temporal: [82, 94],
    },
  },
  saas_license: {
    contractType: "saas_license",
    dimensionWeights: {
      structural: 0.18,
      obligation: 0.2,
      liability: 0.28,
      economic: 0.17,
      temporal: 0.17,
    },
    categoryMultipliers: {
      structural: 1.0,
      obligation: 1.05,
      liability: 1.15,
      economic: 1.05,
      temporal: 1.05,
      super: 1.25,
    },
    powerBalanceMultiplier: 1.05,
    expectedRanges: {
      composite: [72, 86],
      structural: [84, 95],
      obligation: [74, 88],
      liability: [66, 82],
      economic: [72, 86],
      temporal: [72, 86],
    },
  },
  employment: {
    contractType: "employment",
    dimensionWeights: {
      structural: 0.16,
      obligation: 0.24,
      liability: 0.16,
      economic: 0.18,
      temporal: 0.26,
    },
    categoryMultipliers: {
      structural: 0.95,
      obligation: 1.1,
      liability: 0.95,
      economic: 1.0,
      temporal: 1.1,
      super: 1.2,
    },
    powerBalanceMultiplier: 1.2,
    expectedRanges: {
      composite: [70, 84],
      structural: [84, 95],
      obligation: [68, 84],
      liability: [72, 88],
      economic: [74, 88],
      temporal: [66, 82],
    },
  },
  non_compete: {
    contractType: "non_compete",
    dimensionWeights: {
      structural: 0.18,
      obligation: 0.28,
      liability: 0.1,
      economic: 0.06,
      temporal: 0.38,
    },
    categoryMultipliers: {
      structural: 1.0,
      obligation: 1.15,
      liability: 0.8,
      economic: 0.6,
      temporal: 1.2,
      super: 1.1,
    },
    powerBalanceMultiplier: 1.25,
    expectedRanges: {
      composite: [68, 82],
      structural: [84, 95],
      obligation: [64, 80],
      liability: [84, 96],
      economic: [94, 99],
      temporal: [60, 78],
    },
  },
  licensing: {
    contractType: "licensing",
    dimensionWeights: {
      structural: 0.2,
      obligation: 0.18,
      liability: 0.22,
      economic: 0.25,
      temporal: 0.15,
    },
    categoryMultipliers: {
      structural: 1.05,
      obligation: 1.0,
      liability: 1.05,
      economic: 1.1,
      temporal: 1.0,
      super: 1.2,
    },
    powerBalanceMultiplier: 1.0,
    expectedRanges: {
      composite: [72, 86],
      structural: [84, 95],
      obligation: [74, 88],
      liability: [68, 84],
      economic: [70, 86],
      temporal: [74, 88],
    },
  },
  partnership_jv: {
    contractType: "partnership_jv",
    dimensionWeights: {
      structural: 0.26,
      obligation: 0.2,
      liability: 0.18,
      economic: 0.2,
      temporal: 0.16,
    },
    categoryMultipliers: {
      structural: 1.1,
      obligation: 1.05,
      liability: 1.0,
      economic: 1.05,
      temporal: 0.95,
      super: 1.25,
    },
    powerBalanceMultiplier: 0.95,
    expectedRanges: {
      composite: [66, 82],
      structural: [80, 92],
      obligation: [68, 84],
      liability: [66, 82],
      economic: [68, 84],
      temporal: [70, 86],
    },
  },
  vendor_procurement: {
    contractType: "vendor_procurement",
    dimensionWeights: {
      structural: 0.18,
      obligation: 0.24,
      liability: 0.2,
      economic: 0.24,
      temporal: 0.14,
    },
    categoryMultipliers: {
      structural: 1.0,
      obligation: 1.1,
      liability: 1.05,
      economic: 1.1,
      temporal: 1.0,
      super: 1.2,
    },
    powerBalanceMultiplier: 1.05,
    expectedRanges: {
      composite: [70, 86],
      structural: [84, 95],
      obligation: [72, 86],
      liability: [68, 84],
      economic: [72, 88],
      temporal: [74, 88],
    },
  },
};

export function getContractScoringProfile(
  contractType: ContractType
): ContractScoringProfile {
  return CONTRACT_SCORING_PROFILES[contractType] ?? CONTRACT_SCORING_PROFILES.general;
}
