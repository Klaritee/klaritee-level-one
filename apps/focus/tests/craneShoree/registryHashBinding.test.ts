import assert from "node:assert/strict";
import test from "node:test";

import { hashTermRegistry } from "../../src/craneShoree/terms/hashRegistry";
import { normalizeTermRegistry } from "../../src/craneShoree/terms/normalizeRegistry";
import { CRANE_SHOREE_TERM_REGISTRY } from "../../src/craneShoree/terms/registry";
import type { ContractTermEntry } from "../../src/craneShoree/terms/types";

// These tests bind the registry hashes to the APPROVED vocabulary content — they
// prove the hash is not merely "operational" but is derived from the correct
// payload. registryHash covers the matching surface (enabled entries: ids,
// canonical terms, categories, priorities, aliases); registryContentHash also
// covers definitions + inspectNearby. Definitions are intentionally OUTSIDE
// registryHash (see terms/hashRegistry.ts).

const enabled = normalizeTermRegistry(CRANE_SHOREE_TERM_REGISTRY).filter((e) => e.enabled);
const canonicalTerms = enabled.map((e) => e.canonicalTerm);
const termIds = enabled.map((e) => e.termId);
const aliasTexts = enabled.flatMap((e) => e.aliases.map((a) => a.text));

const clone = (r: readonly ContractTermEntry[]): ContractTermEntry[] =>
  r.map((e) => ({ ...e, aliases: e.aliases.map((a) => ({ ...a })) }));

test("registry hashes are stable byte-for-byte across repeated calls", () => {
  const a = hashTermRegistry(CRANE_SHOREE_TERM_REGISTRY);
  const b = hashTermRegistry(CRANE_SHOREE_TERM_REGISTRY);
  const c = hashTermRegistry(CRANE_SHOREE_TERM_REGISTRY);
  assert.equal(a.registryHash, b.registryHash);
  assert.equal(b.registryHash, c.registryHash);
  assert.equal(a.registryContentHash, b.registryContentHash);
  assert.equal(b.registryContentHash, c.registryContentHash);
});

test("matching surface INCLUDES the approved additions", () => {
  assert.ok(termIds.includes("CS_TERM_ENTIRE_AGREEMENT"));
  assert.ok(canonicalTerms.includes("entire agreement"));
  assert.ok(termIds.includes("CS_TERM_EARNOUT"));
  assert.ok(canonicalTerms.includes("earnout"));
  for (const alias of ["automatically renew", "automatically renews", "auto-renew", "auto-renewal"]) {
    assert.ok(aliasTexts.includes(alias), `expected revised auto-renewal alias: ${alias}`);
  }
});

test("matching surface EXCLUDES the removed / narrowed vocabulary", () => {
  assert.ok(!termIds.includes("CS_TERM_SHALL"));
  assert.ok(!aliasTexts.includes("shall"));
  assert.ok(!termIds.includes("CS_TERM_AGREEMENT"));
  assert.ok(!canonicalTerms.includes("agreement"));
  for (const verb of ["assign", "assigns", "assigned"]) {
    assert.ok(!aliasTexts.includes(verb), `bare verb alias must be gone: ${verb}`);
  }
});

test("inactive TERMS_TO_CONSIDER candidates are not recognized vocabulary", () => {
  // NOTE: "renewal term" and "notice of non-renewal" were promoted to active
  // approved terms in the phrase batch, so they are no longer candidates here.
  for (const candidate of ["evergreen", "notice period", "termination rights"]) {
    assert.ok(!canonicalTerms.includes(candidate), `candidate must not be a term: ${candidate}`);
    assert.ok(!aliasTexts.includes(candidate), `candidate must not be an alias: ${candidate}`);
  }
});

test("a one-byte active matching-surface change moves registryHash", () => {
  const base = hashTermRegistry(CRANE_SHOREE_TERM_REGISTRY).registryHash;
  const mutated = clone(CRANE_SHOREE_TERM_REGISTRY);
  const gl = mutated.find((e) => e.termId === "CS_TERM_GOVERNING_LAW")!;
  gl.aliases = [{ ...gl.aliases[0], text: gl.aliases[0].text + "x" }, ...gl.aliases.slice(1)];
  assert.notEqual(hashTermRegistry(mutated).registryHash, base);
  // original registry hash is unchanged (no shared mutation)
  assert.equal(hashTermRegistry(CRANE_SHOREE_TERM_REGISTRY).registryHash, base);
});

test("a definition-only edit moves registryContentHash but NOT registryHash", () => {
  const base = hashTermRegistry(CRANE_SHOREE_TERM_REGISTRY);
  const mutated = clone(CRANE_SHOREE_TERM_REGISTRY);
  const t = mutated.find((e) => e.termId === "CS_TERM_INDEMNIFY")!;
  t.plainDefinition = t.plainDefinition + " (edited)";
  const after = hashTermRegistry(mutated);
  assert.equal(after.registryHash, base.registryHash, "definition change must not move the matching hash");
  assert.notEqual(after.registryContentHash, base.registryContentHash, "definition change must move the content hash");
});

test("registry hashes are independent of source entry order", () => {
  const reversed = [...CRANE_SHOREE_TERM_REGISTRY].reverse();
  const base = hashTermRegistry(CRANE_SHOREE_TERM_REGISTRY);
  const rev = hashTermRegistry(reversed);
  assert.equal(rev.registryHash, base.registryHash);
  assert.equal(rev.registryContentHash, base.registryContentHash);
});
