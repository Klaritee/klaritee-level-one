/**
 * Klaritee Focus MCP: receipt verification.
 *
 * Recomputes the four receipt hashes by running the Focus engine on the supplied source, then
 * compares each recomputed hash with the expected one. Nothing is taken on trust: every "actual"
 * value comes from a fresh engine run in this process. The analysis store is never consulted.
 *
 *   verified = every one of the four checks matches
 *
 * A registryHash mismatch means the receipt was produced against a different registry matching
 * surface. It is reported as a failed check like any other: no hash is weighted, skipped or
 * explained away.
 */

import { runCraneShoreeTermAnalysis } from "../../src/craneShoree/engine/runCraneShoreeTermAnalysis";
import { SCHEMA_VERSION, receiptHashFields } from "../schemas";
import { REGISTRY_IDENTITY } from "./projectAnalysis";

export type ReceiptHashField = (typeof receiptHashFields)[number];

export type ExpectedReceipt = Record<ReceiptHashField, string>;

export type ReceiptCheck = { field: ReceiptHashField; expected: string; actual: string; match: boolean };

export type ReceiptVerification = {
  schemaVersion: typeof SCHEMA_VERSION;
  verified: boolean;
  checks: ReceiptCheck[];
  registry: { registryName: string; registryVersion: string };
};

/** May throw on engine failure. */
export function verifyReceipt(sourceText: string, expected: ExpectedReceipt): ReceiptVerification {
  const recomputed = runCraneShoreeTermAnalysis(sourceText);
  const checks = receiptHashFields.map((field) => ({
    field,
    expected: expected[field],
    actual: recomputed[field],
    match: expected[field] === recomputed[field],
  }));
  return {
    schemaVersion: SCHEMA_VERSION,
    verified: checks.every((check) => check.match),
    checks,
    registry: { ...REGISTRY_IDENTITY },
  };
}
