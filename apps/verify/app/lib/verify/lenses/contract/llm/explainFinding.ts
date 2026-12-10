// app/lib/verify/lenses/contract/llm/explainFinding.ts
// Generates plain-English explanations for contract findings.
// Falls back to deterministic content when LLM is unavailable or schema fails.
// Never throws.

import type { ContractFinding, FindingExplanation } from "../types";
import type { ContractKnowledgeEntry } from "../knowledge/contractKnowledge";
import { callLLM, LLMSchemaError } from "@/app/lib/llm/client";

type ExplainInput = {
  finding: ContractFinding;
  evidenceText: string;
  contractContext: {
    parties: string[];
    documentType: "SaaS" | "procurement" | "employment" | "NDA" | "generic";
  };
  knowledgeEntry: ContractKnowledgeEntry | null;
};

type ExplainResult = {
  explanation: FindingExplanation;
  fromLLM: boolean;
  inputTokens: number;
  outputTokens: number;
  durationMs: number;
};

const SYSTEM_PROMPT = `You are explaining a finding that has already been verified by a deterministic analysis engine. You are not deciding whether this finding is valid — it is valid. Your job is to explain it clearly to a business user.

Rules:
- Do not hedge the existence of the finding — it fired, state what it means as fact
- Avoid hedging language (may, could, possibly, might) when describing the finding itself
- When discussing general market context or historical patterns, you may use appropriately calibrated language — do not force absolute statements onto inherently probabilistic market observations
- Plain English only — no legal jargon
- If negotiationPrecedent context is provided, use it to populate historicalContext

Respond with ONLY a JSON object in this exact format, no markdown, no backticks:
{"plainEnglish": "2-3 sentences", "whyItMatters": "1-2 sentences", "historicalContext": "1-2 sentences or null if no context provided"}`;

function buildUserPrompt(input: ExplainInput): string {
  let prompt = `FINDING: ${input.finding.code}
SUMMARY: ${input.finding.why}
SEVERITY: ${input.finding.severity}
EVIDENCE: "${input.evidenceText}"
PARTIES: ${input.contractContext.parties.join(", ") || "Unknown"}
DOCUMENT TYPE: ${input.contractContext.documentType}`;

  if (input.knowledgeEntry) {
    prompt += `\n\nMARKET CONTEXT: ${input.knowledgeEntry.context}
NEGOTIATION PRECEDENT: ${input.knowledgeEntry.negotiationPrecedent}`;
  }

  return prompt;
}

function buildFallback(input: ExplainInput): FindingExplanation {
  return {
    plainEnglish: input.finding.why,
    whyItMatters: `This finding is rated ${input.finding.severity} severity and affects the ${input.finding.contractCategory} dimension of the contract.`,
    ...(input.knowledgeEntry ? { historicalContext: input.knowledgeEntry.context } : {}),
  };
}

function parseExplanation(text: string): FindingExplanation {
  const cleaned = text.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
  const parsed = JSON.parse(cleaned);

  if (typeof parsed.plainEnglish !== "string" || !parsed.plainEnglish) {
    throw new LLMSchemaError("Missing required field: plainEnglish");
  }
  if (typeof parsed.whyItMatters !== "string" || !parsed.whyItMatters) {
    throw new LLMSchemaError("Missing required field: whyItMatters");
  }

  return {
    plainEnglish: parsed.plainEnglish,
    whyItMatters: parsed.whyItMatters,
    ...(typeof parsed.historicalContext === "string" && parsed.historicalContext
      ? { historicalContext: parsed.historicalContext }
      : {}),
  };
}

export async function explainFinding(input: ExplainInput): Promise<ExplainResult> {
  try {
    const response = await callLLM({
      systemPrompt: SYSTEM_PROMPT,
      userPrompt: buildUserPrompt(input),
      maxTokens: 512,
      temperature: 0,
      purpose: `explain:${input.finding.code}`,
      timeoutMs: 8_000,
    });

    const explanation = parseExplanation(response.text);

    return {
      explanation,
      fromLLM: true,
      inputTokens: response.inputTokens,
      outputTokens: response.outputTokens,
      durationMs: response.durationMs,
    };
  } catch {
    // Fall back immediately — no retry
    return {
      explanation: buildFallback(input),
      fromLLM: false,
      inputTokens: 0,
      outputTokens: 0,
      durationMs: 0,
    };
  }
}
