// Crane & Shoree — registry normalization and validation.
//
// A registry collision (duplicate ids, duplicate surface forms) is an authoring
// error and MUST fail loudly. Nothing here silently overwrites, deduplicates,
// or lets "last entry win". The output is a frozen, deterministically ordered
// registry safe for stable serialization and hashing.

import { CONTRACT_TERM_CATEGORY_IDS, type ContractTermCategory } from "./categories";
import type {
  ContractTermAlias,
  ContractTermEntry,
  ContractTermMatchMode,
} from "./types";

const SUPPORTED_MATCH_MODES: ReadonlySet<ContractTermMatchMode> = new Set([
  "BOUNDARY_TERM",
  "EXACT_PHRASE",
]);

export class CraneShoreeRegistryError extends Error {
  constructor(message: string) {
    super(`Crane & Shoree registry: ${message}`);
    this.name = "CraneShoreeRegistryError";
  }
}

// Fill only the two authorized alias defaults. Never mutates the input.
const completeAlias = (alias: ContractTermAlias): ContractTermAlias => ({
  ...alias,
  normalizedText: alias.normalizedText ?? alias.text.toLowerCase(),
  caseSensitive: alias.caseSensitive ?? false,
});

// Normalize a single entry: fill authorized defaults, sort aliases by aliasId
// for deterministic ordering. Field-level validation happens in
// normalizeTermRegistry so cross-entry collisions are caught in one place.
export const completeTermEntry = (entry: ContractTermEntry): ContractTermEntry => ({
  ...entry,
  aliases: entry.aliases
    .map(completeAlias)
    .slice()
    .sort((a, b) => a.aliasId.localeCompare(b.aliasId)),
});

function validateEntryShape(entry: ContractTermEntry): void {
  if (typeof entry.termId !== "string" || entry.termId.length === 0)
    throw new CraneShoreeRegistryError("entry has an empty termId");
  if (typeof entry.canonicalTerm !== "string" || entry.canonicalTerm.trim().length === 0)
    throw new CraneShoreeRegistryError(`entry ${entry.termId} has an empty canonicalTerm`);
  if (!CONTRACT_TERM_CATEGORY_IDS.has(entry.category as ContractTermCategory))
    throw new CraneShoreeRegistryError(`entry ${entry.termId} has an invalid category "${String(entry.category)}"`);
  if (!Number.isFinite(entry.matchPriority))
    throw new CraneShoreeRegistryError(`entry ${entry.termId} has a non-finite matchPriority`);
  if (typeof entry.version !== "string" || entry.version.length === 0)
    throw new CraneShoreeRegistryError(`entry ${entry.termId} has an empty version`);
  if (typeof entry.enabled !== "boolean")
    throw new CraneShoreeRegistryError(`entry ${entry.termId} has a non-boolean enabled flag`);
  if (!Array.isArray(entry.aliases) || entry.aliases.length === 0)
    throw new CraneShoreeRegistryError(`entry ${entry.termId} has no aliases`);
  for (const alias of entry.aliases) {
    if (typeof alias.aliasId !== "string" || alias.aliasId.length === 0)
      throw new CraneShoreeRegistryError(`entry ${entry.termId} has an alias with an empty aliasId`);
    if (typeof alias.text !== "string" || alias.text.trim().length === 0)
      throw new CraneShoreeRegistryError(`alias ${alias.aliasId} has empty text`);
    if (!SUPPORTED_MATCH_MODES.has(alias.matchMode))
      throw new CraneShoreeRegistryError(`alias ${alias.aliasId} has an unsupported matchMode "${String(alias.matchMode)}"`);
  }
}

/**
 * Validate, order, and freeze the registry.
 *
 * Collision rules (all fail loudly):
 *  - duplicate termId across entries
 *  - duplicate aliasId anywhere in the registry
 *  - duplicate normalized alias surface text anywhere in the registry
 *    (a surface form must map to exactly one term, or recognition is ambiguous)
 *
 * Deterministic order: matchPriority ascending, then termId ascending. This
 * order is for stable serialization/hashing only — it never governs the order
 * of matched occurrences (that is document reading order).
 */
export function normalizeTermRegistry(
  entries: readonly ContractTermEntry[],
): readonly ContractTermEntry[] {
  const completed = entries.map(completeTermEntry);

  const seenTermIds = new Set<string>();
  const seenAliasIds = new Set<string>();
  const seenAliasText = new Map<string, string>(); // normalizedText -> aliasId

  for (const entry of completed) {
    validateEntryShape(entry);

    if (seenTermIds.has(entry.termId))
      throw new CraneShoreeRegistryError(`duplicate termId "${entry.termId}"`);
    seenTermIds.add(entry.termId);

    for (const alias of entry.aliases) {
      if (seenAliasIds.has(alias.aliasId))
        throw new CraneShoreeRegistryError(`duplicate aliasId "${alias.aliasId}"`);
      seenAliasIds.add(alias.aliasId);

      const key = alias.normalizedText ?? alias.text.toLowerCase();
      const existing = seenAliasText.get(key);
      if (existing !== undefined)
        throw new CraneShoreeRegistryError(
          `alias surface form "${key}" is claimed by both ${existing} and ${alias.aliasId}`,
        );
      seenAliasText.set(key, alias.aliasId);
    }
  }

  const ordered = completed
    .slice()
    .sort((a, b) => a.matchPriority - b.matchPriority || a.termId.localeCompare(b.termId));

  return Object.freeze(ordered.map((entry) => Object.freeze({ ...entry, aliases: Object.freeze(entry.aliases.slice()) })));
}

export const enabledTermRegistry = (
  entries: readonly ContractTermEntry[],
): readonly ContractTermEntry[] => normalizeTermRegistry(entries).filter((entry) => entry.enabled);
