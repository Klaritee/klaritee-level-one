// Crane & Shoree - focused validation for the category-home vocabulary
// expansion (1454 new entries, priorities 621-2080, filed directly into their
// semantic category homes). Matching, exact offsets, reading order, category
// placement, priority uniqueness, and registry binding only.

import assert from "node:assert/strict";
import test from "node:test";

import { matchTerms } from "../../src/craneShoree/matching/matchTerms";
import { CRANE_SHOREE_TERM_REGISTRY } from "../../src/craneShoree/terms/registry";
import { normalizeTermRegistry } from "../../src/craneShoree/terms/normalizeRegistry";
import { hashTermRegistry } from "../../src/craneShoree/terms/hashRegistry";
import { CONTRACT_TERM_CATEGORY_IDS } from "../../src/craneShoree/terms/categories";

const reg = CRANE_SHOREE_TERM_REGISTRY;
const added = reg.filter((t) => t.matchPriority >= 621 && t.matchPriority <= 2080);
const canonicalSet = new Set(reg.map((t) => t.canonicalTerm));

const EXPECTED_CATEGORY_COUNTS: Readonly<Record<string, number>> = {
  CONTRACT_BASICS: 62,
  DUTIES_AND_PERMISSIONS: 100,
  PERFORMANCE_STANDARDS: 45,
  PAYMENT_AND_FEES: 90,
  PAYMENT_CONSEQUENCES: 15,
  TERM_AND_RENEWAL: 14,
  TERMINATION: 14,
  LIABILITY_AND_DAMAGES: 31,
  LIABILITY_CAPS_AND_RISK_ALLOCATION: 14,
  INDEMNIFICATION: 24,
  WARRANTIES_AND_DISCLAIMERS: 54,
  CONFIDENTIALITY: 30,
  INTELLECTUAL_PROPERTY: 62,
  DATA_PRIVACY_AND_SECURITY: 419,
  EMPLOYMENT_AND_RESTRICTIVE_COVENANTS: 27,
  ASSIGNMENT_AND_CONTROL: 12,
  DISPUTES_AND_REMEDIES: 45,
  NOTICES_AND_TIMING: 40,
  BOILERPLATE_AND_INTERPRETATION: 234,
  MERGERS_AND_TRANSACTIONS: 88,
  OWNERSHIP_AND_EQUITY: 34,
};

// 1
test("the expansion added 1454 entries and the registry totals 1967", () => {
  assert.equal(added.length, 1454);
  assert.equal(reg.length, 1967);
  assert.ok(reg.every((t) => t.enabled));
});

// 2
test("every added entry lands in a valid existing category, in expected counts", () => {
  const counts: Record<string, number> = {};
  for (const t of added) {
    assert.ok(CONTRACT_TERM_CATEGORY_IDS.has(t.category), `invalid category: ${t.category}`);
    counts[t.category] = (counts[t.category] ?? 0) + 1;
  }
  assert.deepEqual(counts, EXPECTED_CATEGORY_COUNTS);
});

// 3
test("no duplicate term ids, alias ids, normalized alias surfaces, or priorities", () => {
  assert.doesNotThrow(() => normalizeTermRegistry([...reg]));
  const priorities = reg.map((t) => t.matchPriority);
  assert.equal(new Set(priorities).size, priorities.length);
});

// 4
test("every added entry carries the full required shape", () => {
  for (const t of added) {
    assert.ok(t.termId.startsWith("CS_TERM_"), t.termId);
    assert.ok(t.canonicalTerm.trim().length > 0, t.termId);
    assert.ok(t.aliases.length >= 1, t.termId);
    assert.ok(t.technicalDefinition.trim().length > 0, t.termId);
    assert.ok(t.plainDefinition.trim().length > 0, t.termId);
    assert.ok(t.whyItMatters.trim().length > 0, t.termId);
    assert.ok(t.inspectNearby.length > 0, t.termId);
    assert.equal(t.version, "1.0.0");
    for (const a of t.aliases) {
      assert.ok(a.aliasId.startsWith("CS_ALIAS_"), a.aliasId);
      assert.ok(["BOUNDARY_TERM", "EXACT_PHRASE"].includes(a.matchMode), a.aliasId);
    }
  }
});

// 5
test("definitions carry no em dashes and no invented placeholders", () => {
  for (const t of added) {
    const blob = `${t.technicalDefinition} ${t.plainDefinition} ${t.whyItMatters}`;
    assert.ok(!blob.includes("—"), `em dash in ${t.termId}`);
    assert.ok(!/TODO|TBD|placeholder/i.test(blob), `placeholder in ${t.termId}`);
  }
});

// 6
test("representative new terms are recognized at their exact source offsets", () => {
  const cases: ReadonlyArray<readonly [string, string, string]> = [
    ["The parties are concurrently executing the ancillary agreements.", "CS_TERM_CONCURRENTLY_EXECUTING", "concurrently executing"],
    ["Parent may act in its absolute discretion here.", "CS_TERM_ABSOLUTE_DISCRETION", "absolute discretion"],
    ["Deferred revenue is treated as a current liability.", "CS_TERM_CURRENT_LIABILITY", "current liability"],
    ["Vendor disclaims Hallucination Liability entirely.", "CS_TERM_HALLUCINATION_LIABILITY", "Hallucination Liability"],
    ["The vendor asserts Data Training Rights over submissions.", "CS_TERM_DATA_TRAINING_RIGHTS", "Data Training Rights"],
    ["Ownership of fine-tuned weights remains with Vendor.", "CS_TERM_FINE_TUNED_WEIGHTS", "fine-tuned weights"],
    ["The board may consider an unsolicited written proposal.", "CS_TERM_UNSOLICITED_WRITTEN_PROPOSAL", "unsolicited written proposal"],
    ["Each Company stock option shall be cancelled at the Effective Time.", "CS_TERM_SHALL_BE_CANCELLED", "shall be cancelled"],
    ["Seller shall prepare and deliver the final statement.", "CS_TERM_FINAL_STATEMENT", "final statement"],
    ["Notwithstanding the foregoing, the cap applies.", "CS_TERM_NOTWITHSTANDING_THE_FOREGOING", "Notwithstanding the foregoing"],
  ];
  for (const [text, termId, surface] of cases) {
    const occ = matchTerms(text).filter((o) => o.termId === termId);
    assert.equal(occ.length, 1, `${termId} in: ${text}`);
    const start = text.indexOf(surface);
    assert.equal(occ[0].startOffset, start, termId);
    assert.equal(occ[0].endOffset, start + surface.length, termId);
    assert.equal(text.slice(occ[0].startOffset, occ[0].endOffset), occ[0].matchedText, termId);
  }
});

// 7
test("unrelated text produces no match for the new terms", () => {
  const text = "The weather turned cold and the garden needed water before winter.";
  const occ = matchTerms(text).filter((o) => o.matchPriority >= 621);
  assert.equal(occ.length, 0);
});

// 8
test("boundary terms do not fire inside longer words", () => {
  assert.equal(matchTerms("The reallocation was unrelated.").filter((o) => o.termId === "CS_TERM_VESTED").length, 0);
  assert.equal(matchTerms("An investor divested quickly.").filter((o) => o.termId === "CS_TERM_VESTED").length, 0);
  assert.equal(matchTerms("The shares vested last year.").filter((o) => o.termId === "CS_TERM_VESTED").length, 1);
  assert.equal(matchTerms("Reported inaccuracy was minor.").filter((o) => o.termId === "CS_TERM_ACCURACY").length, 0);
});

// 9
test("hyphen folding recognizes the supplied hyphenated forms either way", () => {
  assert.equal(matchTerms("a net-new subscription").filter((o) => o.termId === "CS_TERM_NET_NEW_SUBSCRIPTION").length, 1);
  assert.equal(matchTerms("a net new subscription").filter((o) => o.termId === "CS_TERM_NET_NEW_SUBSCRIPTION").length, 1);
  assert.equal(matchTerms("good-faith efforts").filter((o) => o.termId === "CS_TERM_GOOD_FAITH").length, 1);
  assert.equal(matchTerms("good faith efforts").filter((o) => o.termId === "CS_TERM_GOOD_FAITH").length, 1);
});

// 10
test("same-term overlapping aliases collapse to the longest single occurrence", () => {
  const occ = matchTerms("No broker is entitled to any fee.").filter(
    (o) => o.termId === "CS_TERM_NO_BROKER_IS_ENTITLED_TO_ANY_FEE",
  );
  assert.equal(occ.length, 1);
  assert.equal(occ[0].matchedText, "No broker is entitled to any fee");
});

// 11
test("results stay in document reading order", () => {
  const text = "Following the Closing, the Surviving Corporation shall expire obligations.";
  const occ = matchTerms(text);
  const starts = occ.map((o) => o.startOffset);
  assert.deepEqual(starts, [...starts].sort((a, b) => a - b));
});

// 13
test("registry hashes are deterministic and order independent", () => {
  const a = hashTermRegistry(reg);
  const b = hashTermRegistry(reg);
  const c = hashTermRegistry([...reg].reverse());
  assert.equal(a.registryHash, b.registryHash);
  assert.equal(a.registryHash, c.registryHash);
  assert.equal(a.registryContentHash, c.registryContentHash);
});

// 14
test("matching the same text twice is byte-for-byte identical", () => {
  const text = "Subject to the conditions, Parent shall prepare and deliver the final statement within ten Business Days after the Closing Date.";
  assert.deepEqual(matchTerms(text), matchTerms(text));
});
