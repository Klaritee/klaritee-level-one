// engine/utils/hash.ts
// SHA-256 hashing (Node.js built-in crypto). Deterministic, no external deps.

import { createHash } from "crypto";

export function sha256Hex(input: string): string {
  return createHash("sha256").update(input, "utf8").digest("hex");
}

// Stable run_id: short prefix of input hash (deterministic)
export function runIdFromHash(inputHash: string): string {
  return `run_${inputHash.slice(0, 12)}`;
}

export function nowUtcIso(): string {
  return new Date().toISOString();
}
