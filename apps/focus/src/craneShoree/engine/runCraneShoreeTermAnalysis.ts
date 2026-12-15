// Crane & Shoree — legal-term analysis engine entry point.
//
// Pure and deterministic. Given the same source text and registry version, it
// returns byte-identical output. It never calls the substantive Contracts
// engine, never assigns severity, never requires a contract type, and never
// runs an LLM.
//
// Baton chain (IGI): source custody -> registered lexical authority ->
// exact occurrence detection -> ordered occurrence ledger -> deterministic
// proof. Each stage consumes the prior stage's authorized output.

import { matchTerms } from "../matching/matchTerms";
import { buildTermProof } from "../proof/buildTermProof";
import { CRANE_SHOREE_TERM_REGISTRY } from "../terms/registry";
import type {
  ContractTermEntry,
  CraneShoreeTermAnalysisResult,
} from "../terms/types";

export function runCraneShoreeTermAnalysis(
  sourceText: string,
  registryEntries: readonly ContractTermEntry[] = CRANE_SHOREE_TERM_REGISTRY,
): CraneShoreeTermAnalysisResult {
  const occurrences = matchTerms(sourceText, registryEntries);
  const proof = buildTermProof(sourceText, registryEntries, occurrences);

  return {
    sourceText,
    inputHash: proof.inputHash,
    registryHash: proof.registryHash,
    occurrencesHash: proof.occurrencesHash,
    deterministicOutputHash: proof.deterministicOutputHash,
    occurrenceCount: proof.occurrenceCount,
    uniqueTermCount: proof.uniqueTermCount,
    occurrences,
  };
}
