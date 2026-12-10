// app/lib/verify/lenses/contract/llm/generateRedlineLanguage.ts
// Generates replacement clause language for contract findings.
// Falls back to template-based redlines when LLM is unavailable or schema fails.
// Never throws.

import type { ContractFinding, RedlineSuggestion } from "../types";
import type { ContractKnowledgeEntry } from "../knowledge/contractKnowledge";
import { getTemplateRedline } from "./redlineTemplates";
import { callLLM, LLMSchemaError } from "@/app/lib/llm/client";

type RedlineInput = {
  finding: ContractFinding;
  evidenceText: string;
  existingClause: string;
  ask: string;
  knowledgeEntry: ContractKnowledgeEntry | null;
};

type RedlineResult = {
  redline: RedlineSuggestion;
  fromLLM: boolean;
  inputTokens: number;
  outputTokens: number;
  durationMs: number;
};

const SYSTEM_PROMPT = `You are a commercial contracts attorney drafting replacement clause language. The analysis engine has identified a specific problem and determined the required outcome. Draft clause language that achieves that outcome.

Rules:
- The "ask" field is the required outcome — draft language to achieve it, do not decide what the outcome should be
- Never invent new business terms not present in the original clause or the ask unless structurally required to complete the clause
- Output must be syntactically valid as a standalone contract clause
- Match the drafting style and defined terms of the original clause where possible

Respond with ONLY a JSON object in this exact format, no markdown, no backticks:
{"suggestedClause": "full replacement clause text", "changesSummary": "2-3 sentences on what changed and why", "confidence": "high|med|low", "confidenceReason": "reason"}

Confidence logic:
- "high" with reason "Complete clause captured" — if the original clause is a complete clause
- "med" with reason "Sentence fragment only" — if the original clause is a fragment
- "low" with reason "Context ambiguous" — if there is insufficient context`;

function buildUserPrompt(input: RedlineInput): string {
  let prompt = `FINDING: ${input.finding.code}
ISSUE: ${input.finding.why}
REQUIRED OUTCOME: ${input.ask}
ORIGINAL CLAUSE: "${input.existingClause}"
EVIDENCE: "${input.evidenceText}"`;

  if (input.knowledgeEntry) {
    prompt += `\nMARKET PRECEDENT: ${input.knowledgeEntry.negotiationPrecedent}`;
  }

  return prompt;
}

function buildFallback(input: RedlineInput): RedlineSuggestion {
  const template = getTemplateRedline(input.finding.code);
  return {
    originalClause: input.existingClause,
    suggestedClause: template.suggestedClause,
    changesSummary: template.changesSummary,
    confidence: "low",
    confidenceReason: "Template-based fallback — LLM unavailable",
  };
}

function parseRedline(text: string, existingClause: string): RedlineSuggestion {
  const cleaned = text.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
  const parsed = JSON.parse(cleaned);

  if (typeof parsed.suggestedClause !== "string" || !parsed.suggestedClause) {
    throw new LLMSchemaError("Missing required field: suggestedClause");
  }
  if (typeof parsed.changesSummary !== "string" || !parsed.changesSummary) {
    throw new LLMSchemaError("Missing required field: changesSummary");
  }

  const validConfidence = ["high", "med", "low"];
  const confidence = validConfidence.includes(parsed.confidence) ? parsed.confidence : "low";

  return {
    originalClause: existingClause,
    suggestedClause: parsed.suggestedClause,
    changesSummary: parsed.changesSummary,
    confidence,
    confidenceReason: typeof parsed.confidenceReason === "string" ? parsed.confidenceReason : "Confidence not specified by LLM",
  };
}

export async function generateRedlineLanguage(input: RedlineInput): Promise<RedlineResult> {
  try {
    const response = await callLLM({
      systemPrompt: SYSTEM_PROMPT,
      userPrompt: buildUserPrompt(input),
      maxTokens: 1024,
      temperature: 0,
      purpose: `redline:${input.finding.code}`,
      timeoutMs: 10_000,
    });

    const redline = parseRedline(response.text, input.existingClause);

    return {
      redline,
      fromLLM: true,
      inputTokens: response.inputTokens,
      outputTokens: response.outputTokens,
      durationMs: response.durationMs,
    };
  } catch {
    // Fall back immediately — no retry
    return {
      redline: buildFallback(input),
      fromLLM: false,
      inputTokens: 0,
      outputTokens: 0,
      durationMs: 0,
    };
  }
}
