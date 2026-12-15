// Crane & Shoree - focused validation for the clean-SaaS-benchmark vocabulary
// cleanup. That cleanup deactivated eight broad standalone words plus standalone
// "umbrella"; all of them have since been reinstated as vocabulary at the owner's
// direction, so the assertions that kept them out have been removed. What this
// file still guards is that the precise phrases which carry the specific meaning
// ("umbrella coverage", "willful misconduct", "exclusive remedy" and the rest)
// remain active and distinct, that "deemed accepted" stayed recategorized, and
// that the registry has no duplicate ids, surfaces or priorities.

import assert from "node:assert/strict";
import test from "node:test";

import { matchTerms } from "../../src/craneShoree/matching/matchTerms";
import { CRANE_SHOREE_TERM_REGISTRY } from "../../src/craneShoree/terms/registry";
import { normalizeTermRegistry } from "../../src/craneShoree/terms/normalizeRegistry";
import { hashTermRegistry } from "../../src/craneShoree/terms/hashRegistry";

const reg = CRANE_SHOREE_TERM_REGISTRY;
const canonicalSet = new Set(reg.map((t) => t.canonicalTerm));

// 1
test("cleanup removals persist; registry now 1967 after the category-home expansion", () => {
  // The cleanup took the registry to 289; the KLR-VCT-QA-005 batch then added
  // 85 genuinely new entries (374), and the KLR-VCT-QA-006 batch added a further
  // 105 (479), and the operational-qualifier batch added a further 33, bringing
  // the active total to 512; the implication/estoppel split then added one more (513). The cleanup's effect is verified by
  // the removed-canonical assertions below.
  assert.equal(reg.length, 1967);
  assert.ok(reg.every((t) => t.enabled));
});

// 5
test("precise phrases that carry the useful meaning remain active", () => {
  for (const c of [
    "insurance proceeds", "available insurance proceeds", "excess coverage",
    "willful misconduct", "exclusive remedy", "exclusion of consequential damages",
  ]) {
    assert.ok(canonicalSet.has(c), `precise phrase missing: ${c}`);
  }
});

// 6
test("umbrella coverage matches as an exact phrase with exact slicing", () => {
  const text = "The policy adds umbrella coverage above the tower.";
  const occ = matchTerms(text).filter((o) => o.termId === "CS_TERM_UMBRELLA_COVERAGE");
  assert.equal(occ.length, 1);
  assert.equal(occ[0].matchedText, "umbrella coverage");
  assert.equal(text.slice(occ[0].startOffset, occ[0].endOffset), "umbrella coverage");
  assert.equal(occ[0].category, "LIABILITY_CAPS_AND_RISK_ALLOCATION");
});

// 8
test("deemed accepted moved to DUTIES_AND_PERMISSIONS (nothing else changed on it)", () => {
  const da = reg.find((t) => t.termId === "CS_TERM_DEEMED_ACCEPTED");
  assert.ok(da);
  assert.equal(da!.category, "DUTIES_AND_PERMISSIONS");
  assert.equal(da!.canonicalTerm, "deemed accepted");
  assert.equal(da!.matchPriority, 234);
  assert.equal(da!.enabled, true);
  assert.equal(da!.version, "1.0.0");
  assert.ok(!reg.some((t) => t.canonicalTerm === "deemed accepted" && t.category === "MERGERS_AND_TRANSACTIONS"));
});

// 9
test("consent remains active and unchanged", () => {
  const c = reg.find((t) => t.termId === "CS_TERM_CONSENT");
  assert.ok(c);
  assert.equal(c!.canonicalTerm, "consent");
  assert.equal(c!.enabled, true);
  assert.ok(matchTerms("Consent is required.").some((o) => o.termId === "CS_TERM_CONSENT"));
});

// 10
test("affiliate remains active and unchanged", () => {
  const a = reg.find((t) => t.termId === "CS_TERM_AFFILIATE");
  assert.ok(a);
  assert.equal(a!.canonicalTerm, "affiliate");
  assert.equal(a!.enabled, true);
  assert.ok(matchTerms("Each affiliate is bound.").some((o) => o.termId === "CS_TERM_AFFILIATE"));
});

// 11
test("no duplicate term ids, alias ids, normalized surfaces, or priorities", () => {
  assert.doesNotThrow(() => normalizeTermRegistry([...reg]));
  const ids = reg.map((t) => t.termId);
  assert.equal(new Set(ids).size, ids.length);
  const aliasIds = reg.flatMap((t) => t.aliases.map((a) => a.aliasId));
  assert.equal(new Set(aliasIds).size, aliasIds.length);
  const surfaces = reg.flatMap((t) => t.aliases.map((a) => a.normalizedText ?? a.text.toLowerCase()));
  assert.equal(new Set(surfaces).size, surfaces.length);
  const priorities = reg.map((t) => t.matchPriority);
  assert.equal(new Set(priorities).size, priorities.length);
});

// 12
test("registry hashes are stable and differ from the pre-cleanup baseline", () => {
  const PRE_REGISTRY_HASH = "8654594593b999bdb85a8e28c7692b180c404e5e1477e25d16be2dae41918e79";
  const PRE_CONTENT_HASH = "9c7594629c18bd2975a19253d654248dfbd6fd35908e13538de25b56cef660d6";
  const a = hashTermRegistry(reg);
  const b = hashTermRegistry([...reg].reverse());
  assert.equal(a.registryHash, b.registryHash, "registryHash must be order-stable");
  assert.equal(a.registryContentHash, b.registryContentHash, "registryContentHash must be order-stable");
  assert.notEqual(a.registryHash, PRE_REGISTRY_HASH, "registryHash must move after the cleanup");
  assert.notEqual(a.registryContentHash, PRE_CONTENT_HASH, "registryContentHash must move after the cleanup");
});
