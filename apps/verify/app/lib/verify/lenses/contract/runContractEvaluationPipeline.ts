// app/lib/verify/lenses/contract/runContractEvaluationPipeline.ts
// Orchestrates the full Contract Lens evaluation pipeline.
// Keeps route.ts thin — all logic lives here.

import crypto from "crypto";
import type {
  ContractModel,
  ContractFinding,
  EnrichedContractFinding,
  IntentStatement,
  IntentMatchResult,
} from "./types";
import { runContractLens } from "./runContractLens";
import type { ContractScoreOutput } from "./scoring/scoreContractLens";
import { matchIntent } from "./intent/matchIntent";
import {
  generateNegotiationPlan,
  type NegotiationPlan,
} from "./negotiation/generateNegotiationPlan";
import {
  generateContractReceipt,
  type ContractReceipt,
} from "./generateContractReceipt";
import { runLLMLayer, type LLMLayerOutput } from "./llm/runLLMLayer";

const ENGINE_VERSION = "0.5.0";

// ─── RESULT TYPE ─────────────────────────────────────────────

export type ContractEvaluationResult = {
  run_id: string;
  lens: "contract";
  model: ContractModel;
  findings: ContractFinding[];
  enrichedFindings?: EnrichedContractFinding[];
  score: ContractScoreOutput;
  intentResults?: IntentMatchResult[];
  negotiationPlan?: NegotiationPlan;
  receipt: ContractReceipt;
  llmSummary?: LLMLayerOutput["llmSummary"];
  runDurationMs: number;
  engineVersion: string;
  inputHash: string;
  status: "complete" | "timeout" | "partial";
  contractType: import("./types").ContractType;
};

// ─── PIPELINE ────────────────────────────────────────────────

export async function runContractEvaluationPipeline(input: {
  documentText: string;
  intentStatements?: IntentStatement[];
  includeExplanations?: boolean;
  includeRedlines?: boolean;
  includeNegotiationPlan?: boolean;
  run_id?: string;
  documentType?: string;
  contractType?: import("./types").ContractType;
}): Promise<ContractEvaluationResult> {
  // 1. Sanitize input
  const documentText = input.documentText
    .replace(/\0/g, "")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\uFFFF]/g, "");

  const inputHash = crypto
    .createHash("sha256")
    .update(documentText)
    .digest("hex");
  const run_id = input.run_id || `run_${inputHash.slice(0, 16)}`;
  // Level One receipts are content-addressed. Runtime clock data is deliberately
  // excluded so identical inputs serialize identically across machines.
  const timestamp = "1970-01-01T00:00:00.000Z";

  // 2. buildContractModel + 3. runContractLens (all 37 detectors + scoring)
  const contractType = input.contractType ?? "general";
  const lensResult = runContractLens(documentText, contractType);

  // 4. matchIntent (if intentStatements provided)
  let intentResults: IntentMatchResult[] | undefined;
  if (
    input.intentStatements &&
    Array.isArray(input.intentStatements) &&
    input.intentStatements.length > 0
  ) {
    intentResults = matchIntent(
      { statements: input.intentStatements },
      lensResult.model,
      lensResult.findings
    );
  }

  // 5. generateNegotiationPlan (if includeNegotiationPlan or redlines needed)
  const needsPlan = input.includeNegotiationPlan || input.includeRedlines;
  let negotiationPlan: NegotiationPlan | undefined;
  if (needsPlan) {
    negotiationPlan = generateNegotiationPlan(
      lensResult.findings,
      lensResult.score,
      lensResult.model
    );
  }

  // 6. generateContractReceipt — deterministic ground truth locked here
  const receipt = generateContractReceipt({
    run_id,
    inputHash,
    engineVersion: ENGINE_VERSION,
    lens: "contract",
    documentText,
    model: lensResult.model,
    findings: lensResult.findings,
    score: lensResult.score,
    intentResults,
    runDurationMs: 0,
    timestamp,
  });

  // 7. runLLMLayer — always last, always optional
  let enrichedFindings: EnrichedContractFinding[] | undefined;
  let llmSummary: LLMLayerOutput["llmSummary"] | undefined;
  let status: "complete" | "timeout" | "partial" = "complete";

  const wantLLM = input.includeExplanations || input.includeRedlines;
  if (wantLLM && negotiationPlan) {
    try {
      const llmResult = await runLLMLayer({
        findings: lensResult.findings,
        model: lensResult.model,
        negotiationPlan,
        documentType: input.documentType ?? "generic",
        options: {
          includeExplanations: input.includeExplanations ?? false,
          includeRedlines: input.includeRedlines ?? false,
        },
      });

      enrichedFindings = llmResult.enrichedFindings;
      llmSummary = llmResult.llmSummary;

      // Determine status based on LLM outcome
      if (llmSummary.timedOut) {
        status = "timeout";
      } else {
        const totalAttempted =
          (llmSummary.explanationsGenerated + llmSummary.redlinesGenerated + llmSummary.fallbacksUsed);
        if (totalAttempted > 0 && llmSummary.fallbacksUsed === totalAttempted) {
          status = "partial";
        }
      }
    } catch {
      // LLM layer failure — degrade gracefully
      status = "partial";
    }
  }

  // 8. Return ContractEvaluationResult
  const runDurationMs = 0;

  return {
    run_id,
    lens: "contract",
    model: lensResult.model,
    findings: lensResult.findings,
    ...(enrichedFindings ? { enrichedFindings } : {}),
    score: lensResult.score,
    ...(intentResults ? { intentResults } : {}),
    ...(negotiationPlan ? { negotiationPlan } : {}),
    receipt,
    ...(llmSummary ? { llmSummary } : {}),
    runDurationMs,
    engineVersion: ENGINE_VERSION,
    inputHash,
    status,
    contractType,
  };
}
