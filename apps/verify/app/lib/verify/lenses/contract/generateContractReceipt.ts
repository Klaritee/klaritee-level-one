// app/lib/verify/lenses/contract/generateContractReceipt.ts
// Generates a verifiable receipt for a Contract Lens run.
// Matches the existing Executive receipt schema (run_id, engine_version,
// timestamp_utc, input_hash) with additive contractSummary fields.

import crypto from "crypto";
import type {
  ContractModel,
  ContractFinding,
  IntentMatchResult,
} from "./types";
import type { ContractScoreOutput } from "./scoring/scoreContractLens";

export type ContractSummary = {
  obligationCount: number;
  partyCount: number;
  superDetectorsFired: string[];
  powerBalance: {
    vendorLeverage: number;
    customerLeverage: number;
  };
  intentConflictCount: number;
};

export type ContractReceipt = {
  // Matches existing Executive receipt schema
  run_id: string;
  engine_version: string;
  timestamp_utc: string;
  input_hash: string;
  // Contract-specific additions (additive only)
  lens: "contract";
  composite_score: number;
  findings_count: number;
  critical_count: number;
  high_count: number;
  dimensions: ContractScoreOutput["dimensions"];
  contractSummary: ContractSummary;
  // Verifiable hash — sha256 of the full receipt body (excluding this field)
  receiptHash: string;
};

export type ContractReceiptInput = {
  run_id: string;
  inputHash: string;
  engineVersion: string;
  lens: "contract";
  documentText: string;
  model: ContractModel;
  findings: ContractFinding[];
  score: ContractScoreOutput;
  intentResults?: IntentMatchResult[];
  runDurationMs: number;
  timestamp: string;
};

export function generateContractReceipt(
  input: ContractReceiptInput
): ContractReceipt {
  const contractSummary: ContractSummary = {
    obligationCount: input.model.obligations.length,
    partyCount: input.model.parties.length,
    superDetectorsFired: input.score.superDetectorsFired,
    powerBalance: {
      vendorLeverage: input.score.powerBalance.vendorLeverage,
      customerLeverage: input.score.powerBalance.customerLeverage,
    },
    intentConflictCount: input.intentResults
      ? input.intentResults.filter((r) => r.status === "conflict").length
      : 0,
  };

  // Build receipt body without the hash
  const receiptBody = {
    run_id: input.run_id,
    engine_version: input.engineVersion,
    timestamp_utc: input.timestamp,
    input_hash: input.inputHash,
    lens: "contract" as const,
    composite_score: input.score.composite,
    findings_count: input.findings.length,
    critical_count: input.score.criticalCount,
    high_count: input.score.highCount,
    dimensions: input.score.dimensions,
    contractSummary,
  };

  // Compute verifiable hash of the full receipt body
  const receiptHash = crypto
    .createHash("sha256")
    .update(JSON.stringify(receiptBody))
    .digest("hex");

  return {
    ...receiptBody,
    receiptHash,
  };
}
