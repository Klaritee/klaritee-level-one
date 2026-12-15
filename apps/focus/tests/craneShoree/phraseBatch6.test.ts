// Crane & Shoree - focused validation for phrase batch 6 (KLR-VCT-QA-006
// external-extraction reconciliation, TC-06: 105 genuinely new active entries,
// priorities 482-586). No more than 18 tests. Matching, offsets, reading order,
// category placement, and registry binding only.

import assert from "node:assert/strict";
import test from "node:test";

import { matchTerms } from "../../src/craneShoree/matching/matchTerms";
import { CRANE_SHOREE_TERM_REGISTRY } from "../../src/craneShoree/terms/registry";
import { normalizeTermRegistry } from "../../src/craneShoree/terms/normalizeRegistry";
import { hashTermRegistry } from "../../src/craneShoree/terms/hashRegistry";
import { CONTRACT_TERM_CATEGORY_IDS } from "../../src/craneShoree/terms/categories";

const reg = CRANE_SHOREE_TERM_REGISTRY;
const batch6 = reg.filter((t) => t.matchPriority >= 482 && t.matchPriority <= 586);
const canonicalSet = new Set(reg.map((t) => t.canonicalTerm));

// Baseline captured before this batch (pre-batch-6 registry at 374 entries).
const PRE_REGISTRY_HASH = "dcae457305fd22689516d81d6741b5a41a069518d0a9f959770a1eabcc480a90";
const PRE_CONTENT_HASH = "283083146f8ada24a0e8be8baa699d3db77385951e3053b349f63cc7e97a9f5e";

// Locked category assignments from the prompt (candidate counts per category).
const EXPECTED_CATEGORY_COUNTS: Readonly<Record<string, number>> = {
  CONTRACT_BASICS: 3,
  DATA_PRIVACY_AND_SECURITY: 20,
  NOTICES_AND_TIMING: 5,
  INTELLECTUAL_PROPERTY: 18,
  DUTIES_AND_PERMISSIONS: 4,
  PERFORMANCE_STANDARDS: 3,
  PAYMENT_AND_FEES: 4,
  TERMINATION: 2,
  CONFIDENTIALITY: 10,
  OWNERSHIP_AND_EQUITY: 3,
  WARRANTIES_AND_DISCLAIMERS: 6,
  INDEMNIFICATION: 2,
  LIABILITY_CAPS_AND_RISK_ALLOCATION: 2,
  BOILERPLATE_AND_INTERPRETATION: 17,
  ASSIGNMENT_AND_CONTROL: 5,
  DISPUTES_AND_REMEDIES: 1,
};

// Synthetic fixture: every genuinely new canonical (or an approved base alias)
// appears at least once, grouped by category. Not legal advice, just recognition
// coverage.
const FIXTURE = [
  // Contract basics + notices
  "Each authorized user listed on the order form must review the documentation.",
  "Prior written notice may be sent by personal delivery or by a nationally recognized overnight courier, and is deemed given on receipt.",
  "The provider will supply advance notice before the change.",
  // Data privacy and security
  "The customer data and related systems or networks are protected by technical safeguards and role-based access controls.",
  "Before any vulnerability scan or load test, the customer must protect its account credentials.",
  "Deleted files may survive in routine backup archives, and notification obligations apply on any incident affecting production systems.",
  "The vendor may train machine learning models and artificial intelligence models on aggregated and de-identified data shared with third-party model providers.",
  "Automated scores are probabilistic in nature and are not used for legal or similarly significant effects.",
  "On request the vendor provides audit reports, penetration test summaries, a completed security questionnaire, and a recent security review.",
  // Intellectual property
  "The license covers object code only, not any competitive product or service.",
  "You may not remove proprietary notices or labels, and use is governed by the acceptable use policy.",
  "The licensors retain all know-how and any ownership interest.",
  "Improvement requests are provided on a voluntary basis.",
  "With consent, your name may appear on a customer list, in a case study, or in marketing material.",
  "The vendor warrants the product neither infringes nor misappropriates any patent, copyright, or trademark, and will deliver materially equivalent functionality.",
  // Duties and permissions
  "The customer is solely responsible for network connectivity and any third-party software.",
  "The signer represents it has authority to bind the company.",
  // Performance standards
  "The monthly uptime percentage excludes emergency maintenance, and technical support is provided during business hours.",
  // Payment and fees
  "Fees run from the invoice date at the then-current list price, credited on a pro-rata basis at no additional charge.",
  // Termination
  "Either party may terminate if the other becomes insolvent or has a receiver appointed.",
  // Confidentiality
  "The disclosing party shares non-public information, and the receiving party must use reasonable care and strict confidence.",
  "The duty ends for information generally available to the public or independently developed, and access is limited to those with a need to know.",
  "On a subpoena, the parties will seek a protective order.",
  // Ownership and equity
  "The company confirms its jurisdiction of formation, the execution and delivery of this agreement, and all necessary corporate action.",
  // Warranties and disclaimers
  "Services are performed in a professional and workmanlike manner.",
  "The software contains no time bomb, no trojan horse, and no harmful or malicious code.",
  "The provider disclaims all warranties, including any implied warranties.",
  // Indemnification
  "The vendor will defend the claim with reasonable cooperation from the customer.",
  // Liability caps and risk allocation
  "The vendor maintains cyber liability insurance and will provide a certificate of insurance.",
  // Boilerplate and interpretation
  "Force majeure covers labor disputes and governmental action.",
  "Any amendment or modification must be in writing and signed by an authorized representative.",
  "Conflicting terms on a purchase order have no effect.",
  "An invalid term is modified to the minimum extent necessary, and the rest remains in full force and effect.",
  "This creates no partnership, no agency, and no employment relationship.",
  "The governing law excludes its conflict of laws principles, and there are no third-party beneficiaries.",
  "This may be signed in counterparts, with original signatures, below the in witness whereof line.",
  // Assignment and control
  "A merger, an acquisition, or a corporate reorganization is permitted, and this agreement is binding upon and will inure to the benefit of the successors.",
  // Disputes and remedies
  "The parties agree that venue lies in the county courts.",
].join("\n");

const hit = (text: string, termId: string) => matchTerms(text).filter((o) => o.termId === termId);

// 1
test("batch 6 added 105 entries in priority range 482-586; registry total is 1967 after the category-home expansion", () => {
  assert.equal(reg.length, 1967);
  assert.equal(batch6.length, 105);
  assert.ok(batch6.every((t) => t.matchPriority >= 482 && t.matchPriority <= 586));
  assert.ok(batch6.every((t) => t.enabled));
});

// 2
test("no duplicate term ids, alias ids, or normalized alias surfaces", () => {
  assert.doesNotThrow(() => normalizeTermRegistry([...reg]));
  const ids = reg.map((t) => t.termId);
  assert.equal(new Set(ids).size, ids.length);
  const aliasIds = reg.flatMap((t) => t.aliases.map((a) => a.aliasId));
  assert.equal(new Set(aliasIds).size, aliasIds.length);
  const surfaces = reg.flatMap((t) => t.aliases.map((a) => a.normalizedText ?? a.text.toLowerCase()));
  assert.equal(new Set(surfaces).size, surfaces.length);
});

// 3
test("every match priority is unique across the whole registry", () => {
  const prios = reg.map((t) => t.matchPriority);
  assert.equal(new Set(prios).size, prios.length);
  // batch-6 priorities are exactly the contiguous block 482..586
  const b6 = batch6.map((t) => t.matchPriority).sort((a, b) => a - b);
  assert.deepEqual(b6, Array.from({ length: 105 }, (_, i) => 482 + i));
});

// 4
test("every batch-6 entry uses a valid existing category and complete fields", () => {
  const BANNED = ["severity", "riskScore", "confidence", "score", "detectorId", "checkId", "findingType", "sentenceSpan", "clauseSpan", "densityClass", "visibilityWeight"];
  for (const t of batch6) {
    assert.ok(CONTRACT_TERM_CATEGORY_IDS.has(t.category), `${t.termId} category`);
    assert.equal(t.version, "1.0.0", `${t.termId} version`);
    for (const f of ["technicalDefinition", "plainDefinition", "whyItMatters"] as const) {
      assert.ok(typeof t[f] === "string" && t[f].trim().length > 0, `${t.termId} ${f}`);
    }
    assert.ok(t.inspectNearby.length > 0, `${t.termId} inspectNearby`);
    for (const b of BANNED) assert.ok(!(b in t), `${t.termId} banned ${b}`);
  }
});

// 5
test("batch-6 category placement matches the locked assignments", () => {
  const counts: Record<string, number> = {};
  for (const t of batch6) counts[t.category] = (counts[t.category] ?? 0) + 1;
  assert.deepEqual(counts, EXPECTED_CATEGORY_COUNTS);
});

// 6
test("no em dash appears in any batch-6 active field", () => {
  for (const t of batch6) {
    for (const v of [t.canonicalTerm, t.technicalDefinition, t.plainDefinition, t.whyItMatters, ...t.inspectNearby, ...t.aliases.map((a) => a.text)]) {
      assert.ok(!v.includes("—"), `em dash in ${t.termId}`);
    }
  }
});

// 7
test("the fixture recognizes every one of the 105 new term ids at least once", () => {
  const matchedIds = new Set(matchTerms(FIXTURE).map((o) => o.termId));
  const missing = batch6.filter((t) => !matchedIds.has(t.termId)).map((t) => t.termId);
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
test("single-word boundary candidates match on boundaries and not inside words", () => {
  for (const [text, termId, form] of [
    ["the vendor must defend it", "CS_TERM_DEFEND", "defend"],
    ["proper venue in the county", "CS_TERM_VENUE", "venue"],
    ["the debtor is insolvent now", "CS_TERM_INSOLVENT", "insolvent"],
    ["signed in counterparts today", "CS_TERM_COUNTERPARTS", "counterparts"],
    ["served with a subpoena", "CS_TERM_SUBPOENA", "subpoena"],
    ["a single patent claim", "CS_TERM_PATENT", "patent"],
  ] as const) {
    const occ = hit(text, termId);
    assert.equal(occ.length, 1, `${termId} in ${text}`);
    assert.equal(occ[0].matchedText, form);
    assert.equal(text.slice(occ[0].startOffset, occ[0].endOffset), form);
  }
  // boundary respected: no match inside a larger word
  assert.equal(hit("the defendant appeared", "CS_TERM_DEFEND").length, 0);
  assert.equal(hit("several venues nearby", "CS_TERM_VENUE").length, 0);
  assert.equal(hit("a patented process", "CS_TERM_PATENT").length, 0);
});

// 11
test("hyphen and spacing aliases both match the same term", () => {
  assert.equal(hit("third-party software here", "CS_TERM_THIRD_PARTY_SOFTWARE").length, 1);
  assert.equal(hit("third party software here", "CS_TERM_THIRD_PARTY_SOFTWARE").length, 1);
  assert.equal(hit("non-public information kept", "CS_TERM_NON_PUBLIC_INFORMATION").length, 1);
  assert.equal(hit("nonpublic information kept", "CS_TERM_NON_PUBLIC_INFORMATION").length, 1);
  assert.equal(hit("role-based access controls apply", "CS_TERM_ROLE_BASED_ACCESS_CONTROLS").length, 1);
  assert.equal(hit("role based access controls apply", "CS_TERM_ROLE_BASED_ACCESS_CONTROLS").length, 1);
  assert.equal(hit("protected know-how stays", "CS_TERM_KNOW_HOW").length, 1);
  assert.equal(hit("protected knowhow stays", "CS_TERM_KNOW_HOW").length, 1);
  assert.equal(hit("the then-current list price applies", "CS_TERM_THEN_CURRENT_LIST_PRICE").length, 1);
  assert.equal(hit("the then current list price applies", "CS_TERM_THEN_CURRENT_LIST_PRICE").length, 1);
  assert.equal(hit("on a pro-rata basis only", "CS_TERM_PRO_RATA_BASIS").length, 1);
  assert.equal(hit("on a pro rata basis only", "CS_TERM_PRO_RATA_BASIS").length, 1);
  assert.equal(hit("no third-party beneficiaries exist", "CS_TERM_NO_THIRD_PARTY_BENEFICIARIES").length, 1);
  assert.equal(hit("no third party beneficiaries exist", "CS_TERM_NO_THIRD_PARTY_BENEFICIARIES").length, 1);
});

// 12
test("plural and singular aliases match the same canonical", () => {
  assert.equal(hit("all authorized users listed", "CS_TERM_AUTHORIZED_USER").length, 1);
  assert.equal(hit("two order forms today", "CS_TERM_ORDER_FORM").length, 1);
  assert.equal(hit("several subpoenas arrived", "CS_TERM_SUBPOENA").length, 1);
  assert.equal(hit("competing patents filed", "CS_TERM_PATENT").length, 1);
  assert.equal(hit("recent mergers announced", "CS_TERM_MERGER").length, 1);
  assert.equal(hit("planned acquisitions announced", "CS_TERM_ACQUISITION").length, 1);
  assert.equal(hit("a single audit report shared", "CS_TERM_AUDIT_REPORTS").length, 1);
  assert.equal(hit("a penetration test summary shared", "CS_TERM_PENETRATION_TEST_SUMMARIES").length, 1);
  assert.equal(hit("valid certificates of insurance provided", "CS_TERM_CERTIFICATE_OF_INSURANCE").length, 1);
});

// 13
test("long phrases match exactly with exact slices", () => {
  const cases: ReadonlyArray<readonly [string, string, string]> = [
    ["sent by a nationally recognized overnight courier today", "CS_TERM_NATIONALLY_RECOGNIZED_OVERNIGHT_COURIER", "nationally recognized overnight courier"],
    ["the clause is modified to the minimum extent necessary here", "CS_TERM_MODIFIED_TO_MINIMUM_EXTENT_NECESSARY", "modified to the minimum extent necessary"],
    ["decisions with legal or similarly significant effects arise", "CS_TERM_LEGAL_OR_SIMILARLY_SIGNIFICANT_EFFECTS", "legal or similarly significant effects"],
    ["trained on aggregated and de-identified data only", "CS_TERM_AGGREGATED_AND_DE_IDENTIFIED_DATA", "aggregated and de-identified data"],
    ["provides materially equivalent functionality instead", "CS_TERM_MATERIALLY_EQUIVALENT_FUNCTIONALITY", "materially equivalent functionality"],
  ];
  for (const [text, termId, form] of cases) {
    const occ = hit(text, termId);
    assert.equal(occ.length, 1, `${termId} in ${text}`);
    assert.equal(occ[0].matchedText, form);
    assert.equal(text.slice(occ[0].startOffset, occ[0].endOffset), form);
  }
});

// 14
test("registryHash changed from the pre-batch baseline and is order-stable", () => {
  const a = hashTermRegistry(reg);
  const b = hashTermRegistry([...reg].reverse());
  assert.equal(a.registryHash, b.registryHash);
  assert.notEqual(a.registryHash, PRE_REGISTRY_HASH);
});

// 15
test("registryContentHash changed from the pre-batch baseline and is order-stable", () => {
  const a = hashTermRegistry(reg);
  const b = hashTermRegistry([...reg].reverse());
  assert.equal(a.registryContentHash, b.registryContentHash);
  assert.notEqual(a.registryContentHash, PRE_CONTENT_HASH);
});

// 16
test("existing representative terms from earlier batches still match", () => {
  assert.ok(hit("subject to prior written consent", "CS_TERM_PRIOR_WRITTEN_CONSENT").length >= 1);
  assert.ok(hit("performed in a workmanlike manner", "CS_TERM_WORKMANLIKE_MANNER").length >= 1);
  assert.ok(hit("uses machine learning today", "CS_TERM_MACHINE_LEARNING").length >= 1);
  assert.ok(hit("billed pro-rata this month", "CS_TERM_PRO_RATA").length >= 1);
  assert.ok(canonicalSet.has("penetration test"));
});
