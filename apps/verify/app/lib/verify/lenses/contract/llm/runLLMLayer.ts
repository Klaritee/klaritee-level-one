// app/lib/verify/lenses/contract/llm/runLLMLayer.ts
// LLM orchestrator — single entry point for all LLM work.
// Called ONLY after runContractLens completes.
// 15-second total timeout. Returns whatever completed if exceeded.
// If all LLM calls fail or DISABLE_LLM=true: returns original findings unmodified.

import type {
  ContractFinding,
  ContractModel,
  EnrichedContractFinding,
} from "../types";
import type { NegotiationPlan } from "../negotiation/generateNegotiationPlan";
import { getKnowledgeForFinding } from "../knowledge/contractKnowledge";
import { explainFinding } from "./explainFinding";
import { generateRedlineLanguage } from "./generateRedlineLanguage";

// ─── PRICING CONSTANTS ──────────────────────────────────────
// GPT-4o-mini pricing as of 2025 — update here when pricing changes.
const INPUT_PRICE_PER_TOKEN = 0.00000015; // $0.150 per 1M input tokens
const OUTPUT_PRICE_PER_TOKEN = 0.0000006; // $0.600 per 1M output tokens

export type LLMLayerOutput = {
  enrichedFindings: EnrichedContractFinding[];
  enrichedNegotiationPlan: NegotiationPlan;
  llmSummary: {
    explanationsGenerated: number;
    redlinesGenerated: number;
    fallbacksUsed: number;
    llmDurationMs: number;
    inputTokens: number;
    outputTokens: number;
    estimatedCostUsd: number;
    timedOut: boolean;
  };
};

type LLMLayerInput = {
  findings: ContractFinding[];
  model: ContractModel;
  negotiationPlan: NegotiationPlan;
  documentType: string;
  options: {
    includeExplanations: boolean;
    includeRedlines: boolean;
  };
};

function inferDocumentType(
  dt: string
): "SaaS" | "procurement" | "employment" | "NDA" | "generic" {
  const lower = dt.toLowerCase();
  if (lower.includes("saas") || lower.includes("software") || lower.includes("subscription")) return "SaaS";
  if (lower.includes("procurement") || lower.includes("purchase") || lower.includes("vendor")) return "procurement";
  if (lower.includes("employ") || lower.includes("offer") || lower.includes("hire")) return "employment";
  if (lower.includes("nda") || lower.includes("non-disclosure") || lower.includes("confidential")) return "NDA";
  return "generic";
}

export async function runLLMLayer(input: LLMLayerInput): Promise<LLMLayerOutput> {
  const t0 = performance.now();

  const parties = input.model.parties.map((p) => p.name);
  const documentType = inferDocumentType(input.documentType);

  // Build lookup of priority items (for redlines)
  const priorityCodes = new Set(
    input.negotiationPlan.priority.map((item) => item.reasonCode)
  );
  const askByCode = new Map<string, string>();
  for (const item of [
    ...input.negotiationPlan.priority,
    ...input.negotiationPlan.recommended,
    ...input.negotiationPlan.optional,
  ]) {
    askByCode.set(item.reasonCode, item.ask);
  }

  // Determine which findings get explanations (CRITICAL + HIGH only)
  const explainTargets = input.options.includeExplanations
    ? input.findings.filter(
        (f) => f.severity === "CRITICAL" || f.severity === "HIGH"
      )
    : [];

  // Determine which findings get redlines (priority items only)
  const redlineTargets = input.options.includeRedlines
    ? input.findings.filter((f) => priorityCodes.has(f.code))
    : [];

  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let explanationsGenerated = 0;
  let redlinesGenerated = 0;
  let fallbacksUsed = 0;

  // Maps to collect results
  const explanationMap = new Map<string, Awaited<ReturnType<typeof explainFinding>>>();
  const redlineMap = new Map<string, Awaited<ReturnType<typeof generateRedlineLanguage>>>();

  // 15-second total timeout
  const deadline = t0 + 15_000;

  // Run explanations and redlines concurrently
  const allPromises: Promise<void>[] = [];

  for (const finding of explainTargets) {
    const knowledge = getKnowledgeForFinding(finding.code);
    const evidenceText = finding.occurrences[0]?.text ?? finding.evidence[0] ?? "";

    allPromises.push(
      explainFinding({
        finding,
        evidenceText,
        contractContext: { parties, documentType },
        knowledgeEntry: knowledge,
      }).then((result) => {
        explanationMap.set(finding.code, result);
      })
    );
  }

  for (const finding of redlineTargets) {
    const knowledge = getKnowledgeForFinding(finding.code);
    const evidenceText = finding.occurrences[0]?.text ?? finding.evidence[0] ?? "";
    const existingClause = evidenceText;
    const ask = askByCode.get(finding.code) ?? "";

    allPromises.push(
      generateRedlineLanguage({
        finding,
        evidenceText,
        existingClause,
        ask,
        knowledgeEntry: knowledge,
      }).then((result) => {
        redlineMap.set(finding.code, result);
      })
    );
  }

  // Race all promises against the deadline
  const remainingMs = Math.max(0, deadline - performance.now());
  const TIMEOUT_SENTINEL = "TIMEOUT";
  let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
  const raceResult = await Promise.race([
    Promise.allSettled(allPromises).then(() => "SETTLED" as const),
    new Promise<typeof TIMEOUT_SENTINEL>((resolve) => {
      timeoutHandle = setTimeout(() => resolve(TIMEOUT_SENTINEL), remainingMs);
    }),
  ]);
  if (timeoutHandle) {
    clearTimeout(timeoutHandle);
  }
  const timedOut = raceResult === TIMEOUT_SENTINEL;

  // Build enriched findings
  const enrichedFindings: EnrichedContractFinding[] = input.findings.map(
    (finding) => {
      const enriched: EnrichedContractFinding = { ...finding };

      const explainResult = explanationMap.get(finding.code);
      if (explainResult) {
        enriched.explanation = explainResult.explanation;
        totalInputTokens += explainResult.inputTokens;
        totalOutputTokens += explainResult.outputTokens;
        if (explainResult.fromLLM) {
          explanationsGenerated++;
        } else {
          fallbacksUsed++;
        }
      }

      const redlineResult = redlineMap.get(finding.code);
      if (redlineResult) {
        enriched.redline = redlineResult.redline;
        totalInputTokens += redlineResult.inputTokens;
        totalOutputTokens += redlineResult.outputTokens;
        if (redlineResult.fromLLM) {
          redlinesGenerated++;
        } else {
          fallbacksUsed++;
        }
      }

      return enriched;
    }
  );

  const llmDurationMs = Math.round(performance.now() - t0);
  const estimatedCostUsd = parseFloat(
    (
      totalInputTokens * INPUT_PRICE_PER_TOKEN +
      totalOutputTokens * OUTPUT_PRICE_PER_TOKEN
    ).toFixed(6)
  );

  return {
    enrichedFindings,
    enrichedNegotiationPlan: input.negotiationPlan,
    llmSummary: {
      explanationsGenerated,
      redlinesGenerated,
      fallbacksUsed,
      llmDurationMs,
      inputTokens: totalInputTokens,
      outputTokens: totalOutputTokens,
      estimatedCostUsd,
      timedOut,
    },
  };
}
