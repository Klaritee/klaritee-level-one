import { BAND_SEVERITY_RANK, BAND_TO_VISUAL_SEVERITY, DOCTRINE_ID_SET, DOCTRINE_LABELS } from "./constants";
import type { BandSeverity, DoctrineId, VisualSeverity } from "./types";

export const normalizeDoctrineId = (value: string): DoctrineId | null => {
  return DOCTRINE_ID_SET.has(value) ? (value as DoctrineId) : null;
};

export const getDoctrineLabel = (value: string): string => {
  const doctrineId = normalizeDoctrineId(value);
  return doctrineId ? DOCTRINE_LABELS[doctrineId] : value;
};

export const normalizeBand = (value: string): BandSeverity => {
  const upper = value.trim().toUpperCase();

  if (upper.includes("CRITICAL")) return "CRITICAL";
  if (upper.includes("HIGH")) return "HIGH";
  if (upper.includes("MODERATE")) return "MODERATE";
  if (upper.includes("LOW")) return "LOW";
  if (upper.includes("MINIMAL")) return "MINIMAL";
  if (upper.includes("CLEAN")) return "CLEAN";

  return "UNKNOWN";
};

export const compareBands = (a: string, b: string): number => {
  return BAND_SEVERITY_RANK[normalizeBand(a)] - BAND_SEVERITY_RANK[normalizeBand(b)];
};

export const mapBandToVisualSeverity = (band: string): VisualSeverity => {
  return BAND_TO_VISUAL_SEVERITY[normalizeBand(band)];
};

export const getTruthStateVisualVariant = (
  state: string,
): "success" | "danger" | "warning" | "neutral" => {
  const upper = state.trim().toUpperCase();
  if (upper === "TRUE") return "success";
  if (upper === "FALSE") return "danger";
  if (upper === "BLOCKED") return "warning";
  return "neutral";
};
