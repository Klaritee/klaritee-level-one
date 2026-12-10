import type { FindingSeverity, ToleranceSeverity } from "./types";

const order: Record<FindingSeverity, number> = {
  low: 1,
  med: 2,
  high: 3,
  critical: 4,
};

export function isSeverityAboveTolerance(
  raw: FindingSeverity,
  tolerance: Exclude<ToleranceSeverity, "suppress">
): boolean {
  return order[raw] > order[tolerance];
}

export function clampSeverityToTolerance(
  raw: FindingSeverity,
  tolerance: Exclude<ToleranceSeverity, "suppress">
): FindingSeverity {
  return order[raw] > order[tolerance] ? tolerance : raw;
}
