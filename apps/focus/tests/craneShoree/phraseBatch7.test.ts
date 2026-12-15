// Crane & Shoree - focused validation for phrase batch 7 (operational
// contract-qualifier phrases: 33 genuinely new active entries, priorities
// 587-619). No more than 14 tests. Matching, offsets, reading order, category
// placement, and registry binding only.

import assert from "node:assert/strict";
import test from "node:test";

import { matchTerms } from "../../src/craneShoree/matching/matchTerms";
import { CRANE_SHOREE_TERM_REGISTRY } from "../../src/craneShoree/terms/registry";
import { normalizeTermRegistry } from "../../src/craneShoree/terms/normalizeRegistry";
import { hashTermRegistry } from "../../src/craneShoree/terms/hashRegistry";
import { CONTRACT_TERM_CATEGORY_IDS } from "../../src/craneShoree/terms/categories";

const reg = CRANE_SHOREE_TERM_REGISTRY;
const batch7 = reg.filter((t) => t.matchPriority >= 587 && t.matchPriority <= 619);
const canonicalSet = new Set(reg.map((t) => t.canonicalTerm));

// Baseline captured before this batch (pre-batch-7 registry at 512-33=479 entries).
const PRE_REGISTRY_HASH = "0cd74fa1e7af9812dc01d02ae22067582b8a9042bd0043d8433c59b6b74b68ef";
const PRE_CONTENT_HASH = "9551b433b2c888225e4edc101ca04752f5cdd7a34328f4be89709e1ecbc6466e";

const EXPECTED_CANONICALS = [
  "materially decrease", "commercially reasonable", "reasonably practicable",
  "revocable right to access",
  "otherwise objectionable", "reasonably necessary", "reviewing and validating any output",
  "reasonable assistance", "reasonable opinion", "performance of its obligations",
  "reasonable control", "remaining provisions", "generally available",
  "immediately preceding term",
  "material security risk", "permanently unrecoverable", "benchmarking", "industry-standard",
  "encryption algorithms", "attestation", "identifiable natural person",
  "substantial portion", "affected subscription",
  "may contain inaccuracies",
  "confidentiality obligations", "written obligations of confidentiality",
  "claim would not have arisen", "service in breach",
  "rise to the claim",
  "payment obligations", "unused portion",
  "limited remedy",
  "technical specifications",
];

const EXPECTED_CATEGORY_COUNTS: Readonly<Record<string, number>> = {
  PERFORMANCE_STANDARDS: 3,
  DUTIES_AND_PERMISSIONS: 6,
  INTELLECTUAL_PROPERTY: 1,
  BOILERPLATE_AND_INTERPRETATION: 3,
  TERM_AND_RENEWAL: 1,
  DATA_PRIVACY_AND_SECURITY: 7,
  TERMINATION: 2,
  WARRANTIES_AND_DISCLAIMERS: 1,
  CONFIDENTIALITY: 2,
  INDEMNIFICATION: 2,
  LIABILITY_CAPS_AND_RISK_ALLOCATION: 1,
  PAYMENT_AND_FEES: 2,
  DISPUTES_AND_REMEDIES: 1,
  CONTRACT_BASICS: 1,
};

// Synthetic fixture: every genuinely new canonical (or an approved base alias)
// appears at least once, grouped by category. Not legal advice, just recognition
// coverage.
const FIXTURE = [
  // Performance standards
  "Provider shall not materially decrease the core functionality.",
  "The provider acts in a commercially reasonable manner.",
  "It will restore service as soon as reasonably practicable.",
  // Intellectual property
  "Customer receives a revocable right to access the service.",
  // Duties and permissions
  "Provider may block content it considers otherwise objectionable.",
  "Access is granted only as reasonably necessary for support.",
  "The customer is responsible for reviewing and validating any output.",
  "Each party will provide reasonable assistance with any audit.",
  "Suspension may follow the provider's reasonable opinion of the risk.",
  "Force majeure excuses the performance of its obligations.",
  // Boilerplate and interpretation
  "Neither party is liable for events beyond its reasonable control.",
  "If one clause is invalid, the remaining provisions stay in effect.",
  "The feature is generally available to customers today.",
  // Term and renewal
  "Fees may rise above the immediately preceding term.",
  // Data privacy and security
  "The provider may suspend service on a material security risk.",
  "Deleted data becomes permanently unrecoverable.",
  "Service data may be used for benchmarking.",
  "Encryption uses industry-standard controls.",
  "The provider maintains strong encryption algorithms.",
  "On request the provider shares an attestation.",
  "Personal data can point to an identifiable natural person.",
  // Termination
  "Termination follows if a receiver controls a substantial portion of assets.",
  "The refund covers only the affected subscription.",
  // Warranties and disclaimers
  "The AI output may contain inaccuracies.",
  // Confidentiality
  "The recipient's confidentiality obligations survive termination.",
  "Recipients must be under written obligations of confidentiality.",
  // Indemnification
  "Coverage is excluded where the claim would not have arisen but for the change.",
  "No indemnity applies for use of the service in breach of this agreement.",
  // Liability caps and risk allocation
  "The cap is measured from the event giving rise to the claim.",
  // Payment and fees
  "Payment obligations survive any suspension.",
  "Refunds apply to the unused portion of prepaid fees.",
  // Disputes and remedies
  "The exclusive remedy is a limited remedy of repair or replacement.",
  // Contract basics
  "The service conforms to the technical specifications.",
].join("\n");

const hit = (text: string, termId: string) => matchTerms(text).filter((o) => o.termId === termId);

// 1
test("registry grew by 33 in priority range 587-619; total is 1967 after the category-home expansion", () => {
  assert.equal(reg.length, 1967);
  assert.equal(batch7.length, 33);
  assert.ok(batch7.every((t) => t.matchPriority >= 587 && t.matchPriority <= 619));
  assert.ok(batch7.every((t) => t.enabled));
});

// 2
test("every expected batch-7 canonical is active exactly once", () => {
  for (const c of EXPECTED_CANONICALS) {
    const found = batch7.filter((t) => t.canonicalTerm === c);
    assert.equal(found.length, 1, `expected canonical: ${c}`);
  }
  assert.equal(EXPECTED_CANONICALS.length, 33);
});

// 3
test("no duplicate term ids, alias ids, or normalized alias surfaces", () => {
  assert.doesNotThrow(() => normalizeTermRegistry([...reg]));
  const ids = reg.map((t) => t.termId);
  assert.equal(new Set(ids).size, ids.length);
  const aliasIds = reg.flatMap((t) => t.aliases.map((a) => a.aliasId));
  assert.equal(new Set(aliasIds).size, aliasIds.length);
  const surfaces = reg.flatMap((t) => t.aliases.map((a) => a.normalizedText ?? a.text.toLowerCase()));
  assert.equal(new Set(surfaces).size, surfaces.length);
});

// 4
test("every match priority is unique; batch-7 fills the contiguous block 587-619", () => {
  const prios = reg.map((t) => t.matchPriority);
  assert.equal(new Set(prios).size, prios.length);
  const b7 = batch7.map((t) => t.matchPriority).sort((a, b) => a - b);
  assert.deepEqual(b7, Array.from({ length: 33 }, (_, i) => 587 + i));
});

// 5
test("batch-7 category placement matches the locked assignments", () => {
  const counts: Record<string, number> = {};
  for (const t of batch7) counts[t.category] = (counts[t.category] ?? 0) + 1;
  assert.deepEqual(counts, EXPECTED_CATEGORY_COUNTS);
  for (const t of batch7) assert.ok(CONTRACT_TERM_CATEGORY_IDS.has(t.category), `${t.termId} category`);
});

// 6
test("no em dash appears in any batch-7 active field", () => {
  for (const t of batch7) {
    for (const v of [t.canonicalTerm, t.technicalDefinition, t.plainDefinition, t.whyItMatters, ...t.inspectNearby, ...t.aliases.map((a) => a.text)]) {
      assert.ok(!v.includes("—"), `em dash in ${t.termId}`);
    }
  }
});

// 7
test("the fixture recognizes every one of the 33 new term ids at least once", () => {
  const matchedIds = new Set(matchTerms(FIXTURE).map((o) => o.termId));
  const missing = batch7.filter((t) => !matchedIds.has(t.termId)).map((t) => t.termId);
  assert.deepEqual(missing, [], `unmatched new term ids: ${missing.join(", ")}`);
});

// 8
test("exact source slicing holds for every occurrence in the fixture", () => {
  const occ = matchTerms(FIXTURE);
  let mismatches = 0;
  for (const o of occ) {
    if (FIXTURE.slice(o.startOffset, o.endOffset) !== o.matchedText) mismatches++;
  }
  assert.equal(mismatches, 0);
});

// 9
test("fixture occurrences are returned in nondecreasing reading order", () => {
  const occ = matchTerms(FIXTURE);
  for (let i = 1; i < occ.length; i++) {
    assert.ok(occ[i].startOffset >= occ[i - 1].startOffset, `out of order at ${i}`);
  }
});

// 10
test("benchmarking and attestation match on boundaries and not inside words", () => {
  assert.equal(hit("used for benchmarking today", "CS_TERM_BENCHMARKING").length, 1);
  assert.equal(hit("an independent attestation", "CS_TERM_ATTESTATION").length, 1);
  assert.equal(hit("two recent attestations", "CS_TERM_ATTESTATION").length, 1);
  // boundary respected: no match inside a larger word
  assert.equal(hit("rebenchmarkingx run", "CS_TERM_BENCHMARKING").length, 0);
  assert.equal(hit("attestational language", "CS_TERM_ATTESTATION").length, 0);
});

// 11
test("hyphen, spacing, singular, and plural aliases match the same canonical", () => {
  assert.equal(hit("industry-standard encryption", "CS_TERM_INDUSTRY_STANDARD").length, 1);
  assert.equal(hit("industry standard encryption", "CS_TERM_INDUSTRY_STANDARD").length, 1);
  assert.equal(hit("a strong encryption algorithm", "CS_TERM_ENCRYPTION_ALGORITHMS").length, 1);
  assert.equal(hit("strong encryption algorithms", "CS_TERM_ENCRYPTION_ALGORITHMS").length, 1);
  assert.equal(hit("one technical specification", "CS_TERM_TECHNICAL_SPECIFICATIONS").length, 1);
  assert.equal(hit("the technical specifications", "CS_TERM_TECHNICAL_SPECIFICATIONS").length, 1);
  assert.equal(hit("a payment obligation", "CS_TERM_PAYMENT_OBLIGATIONS").length, 1);
  assert.equal(hit("a confidentiality obligation", "CS_TERM_CONFIDENTIALITY_OBLIGATIONS").length, 1);
});

// 12
test("multiword qualifier phrases match exactly with exact slices", () => {
  const cases: ReadonlyArray<readonly [string, string, string]> = [
    ["the customer is reviewing and validating any output first", "CS_TERM_REVIEWING_AND_VALIDATING_ANY_OUTPUT", "reviewing and validating any output"],
    ["recipients under written obligations of confidentiality only", "CS_TERM_WRITTEN_OBLIGATIONS_OF_CONFIDENTIALITY", "written obligations of confidentiality"],
    ["the claim would not have arisen otherwise", "CS_TERM_CLAIM_WOULD_NOT_HAVE_ARISEN", "claim would not have arisen"],
    ["priced against the immediately preceding term here", "CS_TERM_IMMEDIATELY_PRECEDING_TERM", "immediately preceding term"],
    ["can identify an identifiable natural person directly", "CS_TERM_IDENTIFIABLE_NATURAL_PERSON", "identifiable natural person"],
  ];
  for (const [text, termId, form] of cases) {
    const occ = hit(text, termId);
    assert.equal(occ.length, 1, `${termId} in ${text}`);
    assert.equal(occ[0].matchedText, form);
    assert.equal(text.slice(occ[0].startOffset, occ[0].endOffset), form);
  }
});

// 13
test("registry hashes changed from the pre-batch baseline and are order-stable", () => {
  const a = hashTermRegistry(reg);
  const b = hashTermRegistry([...reg].reverse());
  assert.equal(a.registryHash, b.registryHash);
  assert.equal(a.registryContentHash, b.registryContentHash);
  assert.notEqual(a.registryHash, PRE_REGISTRY_HASH);
  assert.notEqual(a.registryContentHash, PRE_CONTENT_HASH);
});

// 14
test("existing representative terms from earlier batches still match", () => {
  assert.ok(hit("using commercially reasonable efforts", "CS_TERM_COMMERCIALLY_REASONABLE_EFFORTS").length >= 1);
  assert.ok(hit("information generally available to the public", "CS_TERM_GENERALLY_AVAILABLE_TO_THE_PUBLIC").length >= 1);
  assert.ok(hit("performed in a workmanlike manner", "CS_TERM_WORKMANLIKE_MANNER").length >= 1);
  assert.ok(canonicalSet.has("venue"));
});
