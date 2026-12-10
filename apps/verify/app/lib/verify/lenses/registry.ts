// app/lib/verify/lenses/registry.ts
// Platform-level lens registry.
// The platform owns the lenses — lenses do not own the platform.

import { CONTRACT_TOTAL_COUNT } from "./contract/detectors/registry";

export type LensDefinition = {
  id: string;
  label: string;
  description: string;
  detectorCount: number;
  isAvailable: boolean;
};

export const lensRegistry: Record<string, LensDefinition> = {
  executive: {
    id: "executive",
    label: "Executive",
    description:
      "Evaluates executive communications for structural integrity, evidence quality, and rhetorical risk.",
    detectorCount: 45,
    isAvailable: true,
  },
  compliance: {
    id: "compliance",
    label: "Compliance",
    description:
      "Applies the Executive evaluation engine with compliance-oriented repair guidance and labeling.",
    detectorCount: 45,
    isAvailable: true,
  },
  contract: {
    id: "contract",
    label: "Contract",
    description:
      "Analyzes legal agreements for structural defects, obligation asymmetry, liability risk, economic misalignment, and temporal conflicts.",
    detectorCount: CONTRACT_TOTAL_COUNT,
    isAvailable: true,
  },
};

export const lensIds = Object.keys(lensRegistry) as Array<keyof typeof lensRegistry>;
