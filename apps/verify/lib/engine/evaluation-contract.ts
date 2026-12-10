import type { EngineResult, LensType, Verdict, EvaluationScores } from "./types";

export type SourceValue =
  | "claude"
  | "chatgpt"
  | "gemini"
  | "grok"
  | "harvey"
  | "other_ai"
  | "user";

export type DocumentTypeValue =
  | "client_memo"
  | "legal_brief"
  | "investor_update"
  | "earnings_communication"
  | "internal_policy"
  | "compliance"
  | "press_release"
  | "board_communication"
  | "regulatory_filing"
  | "marketing_copy"
  | "general";

export type EvaluationInput = {
  text: string;
  lens: LensType;
  source: SourceValue;
  documentType: DocumentTypeValue;
};

export type EvaluationOutput = EngineResult;

export type EvaluationSummary = {
  lens: LensType;
  verdict: Verdict;
  scores: EvaluationScores;
  reasonCount: number;
  thresholdCount: number;
  runId: string;
};

export function toEvaluationSummary(result: EngineResult): EvaluationSummary {
  return {
    lens: result.lens,
    verdict: result.verdict,
    scores: result.scores,
    reasonCount: result.reasons.length,
    thresholdCount: result.thresholds_triggered.length,
    runId: result.receipt.run_id,
  };
}
