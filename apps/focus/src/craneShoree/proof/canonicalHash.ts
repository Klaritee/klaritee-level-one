// Crane & Shoree — deterministic serialization + hashing primitives.
//
// Reproduced locally (not imported from Jargonee) so this product has zero
// cross-product coupling. The algorithm mirrors the repository's proven
// canonical-JSON + SHA-256 approach: object keys are sorted at every level,
// arrays keep their order, and any nondeterministic/unsupported value throws
// rather than silently entering a hash.

import { createHash } from "node:crypto";

export function canonicalJson(value: unknown): string {
  if (value === null || typeof value === "boolean" || typeof value === "string")
    return JSON.stringify(value);
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("Cannot canonicalize non-finite number");
    return JSON.stringify(value);
  }
  if (
    typeof value === "bigint" ||
    typeof value === "symbol" ||
    typeof value === "function" ||
    value === undefined
  )
    throw new Error(`Cannot canonicalize ${typeof value}`);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (typeof value === "object") {
    if (value instanceof Date) throw new Error("Cannot canonicalize Date");
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .sort()
      .map((key) => {
        const item = record[key];
        if (item === undefined || typeof item === "function")
          throw new Error(`Cannot canonicalize ${key}`);
        return `${JSON.stringify(key)}:${canonicalJson(item)}`;
      })
      .join(",")}}`;
  }
  throw new Error(`Cannot canonicalize ${typeof value}`);
}

export const sha256Hex = (text: string): string =>
  createHash("sha256").update(text).digest("hex");

export const hashCanonical = (value: unknown): string => sha256Hex(canonicalJson(value));
