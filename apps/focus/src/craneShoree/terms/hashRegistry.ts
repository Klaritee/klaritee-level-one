// Crane & Shoree — deterministic registry hashing.
//
// registryHash covers the MATCHING SURFACE (the fields that actually drive
// recognition + occurrence identity). Definitions are intentionally excluded
// from registryHash so an editorial wording change to an explanation does not
// move the matching hash; they are captured separately in registryContentHash.

import { hashCanonical } from "../proof/canonicalHash";
import { enabledTermRegistry, normalizeTermRegistry } from "./normalizeRegistry";
import type { ContractTermEntry } from "./types";

const matchingSurface = (entries: readonly ContractTermEntry[]) =>
  entries.map((entry) => ({
    termId: entry.termId,
    canonicalTerm: entry.canonicalTerm,
    category: entry.category,
    matchPriority: entry.matchPriority,
    enabled: entry.enabled,
    version: entry.version,
    aliases: entry.aliases.map((alias) => ({
      aliasId: alias.aliasId,
      text: alias.text,
      normalizedText: alias.normalizedText ?? alias.text.toLowerCase(),
      matchMode: alias.matchMode,
      caseSensitive: alias.caseSensitive ?? false,
    })),
  }));

export type TermRegistryHashes = {
  registryHash: string;
  registryContentHash: string;
};

export function hashTermRegistry(entries: readonly ContractTermEntry[]): TermRegistryHashes {
  const enabled = enabledTermRegistry(entries);
  const full = normalizeTermRegistry(entries);
  return {
    // Matching-surface hash of enabled entries — this is the authority that
    // recognition uses, and it is what feeds the deterministic output hash.
    registryHash: hashCanonical(matchingSurface(enabled)),
    // Full-content hash incl. definitions and disabled entries.
    registryContentHash: hashCanonical(full),
  };
}
