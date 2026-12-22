import { CANONICAL_DOCTRINE_ORDER, type BandSeverity, type DoctrineId, type VisualSeverity } from "./types";

export const BAND_SEVERITY_RANK: Record<BandSeverity, number> = {
  UNKNOWN: 0,
  CLEAN: 1,
  MINIMAL: 2,
  LOW: 3,
  MODERATE: 4,
  HIGH: 5,
  CRITICAL: 6,
};

export const BAND_TO_VISUAL_SEVERITY: Record<BandSeverity, VisualSeverity> = {
  UNKNOWN: "unknown",
  CLEAN: "clean",
  MINIMAL: "minimal",
  LOW: "low",
  MODERATE: "moderate",
  HIGH: "high",
  CRITICAL: "critical",
};

export const DOCTRINE_ID_SET = new Set<string>(CANONICAL_DOCTRINE_ORDER);

export const DOCTRINE_LABELS: Record<DoctrineId, string> = {
  ILS: "Internal Lexical Structure",
  RTI: "Relational Truth Integrity",
  CTS: "Clause Tension Scan",
  ESG: "Explicit Signal Geometry",
  OGC: "Obligation Geometry Check",
  RPI: "Role Pressure Integrity",
  NTI: "Narrative Tension Integrity",
  FVR: "Friction Vector Ratio",
  MTE: "Meaning Transfer Efficiency",
  MFDX: "Meaning Friction Differential",
  RATH: "Relational Attribution Truth Harmonics",
  MCI: "Meaning Coherence Integrity",
};
