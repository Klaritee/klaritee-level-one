// Crane & Shoree — deterministic term proof (Wampler Layer 5).
//
// Produces only deterministic values. No timestamp, no random id, no
// environment-dependent metadata. This is NOT the substantive Contracts
// receipt; it is the Crane & Shoree term proof.
//
// The baton into this layer is the ORDERED occurrence ledger. This layer does
// not re-run matching; it only hashes what it was handed.

import { hashCanonical, sha256Hex } from "./canonicalHash";
import { hashTermRegistry } from "../terms/hashRegistry";
import type { ContractTermEntry, ContractTermOccurrence } from "../terms/types";

export type CraneShoreeTermProof = {
  inputHash: string;
  registryHash: string;
  occurrencesHash: string;
  deterministicOutputHash: string;
  occurrenceCount: number;
  uniqueTermCount: number;
};

export function buildTermProof(
  sourceText: string,
  registryEntries: readonly ContractTermEntry[],
  occurrences: readonly ContractTermOccurrence[],
): CraneShoreeTermProof {
  const inputHash = sha256Hex(sourceText);
  const registryHash = hashTermRegistry(registryEntries).registryHash;
  const occurrencesHash = hashCanonical(occurrences);
  const occurrenceCount = occurrences.length;
  const uniqueTermCount = new Set(occurrences.map((occurrence) => occurrence.termId)).size;

  const deterministicOutputHash = hashCanonical({
    inputHash,
    registryHash,
    occurrencesHash,
    occurrenceCount,
    uniqueTermCount,
  });

  return {
    inputHash,
    registryHash,
    occurrencesHash,
    deterministicOutputHash,
    occurrenceCount,
    uniqueTermCount,
  };
}
