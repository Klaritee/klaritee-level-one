// Crane & Shoree - focused validation for phrase batch 5 (KLR-VCT-QA-005
// expansion: 85 genuinely new active entries, priorities 397-481). No more than
// 16 tests. Matching, offsets, reading order, and registry binding only.

import assert from "node:assert/strict";
import test from "node:test";

import { matchTerms } from "../../src/craneShoree/matching/matchTerms";
import { CRANE_SHOREE_TERM_REGISTRY } from "../../src/craneShoree/terms/registry";
import { normalizeTermRegistry } from "../../src/craneShoree/terms/normalizeRegistry";
import { hashTermRegistry } from "../../src/craneShoree/terms/hashRegistry";
import { CONTRACT_TERM_CATEGORY_IDS } from "../../src/craneShoree/terms/categories";

const reg = CRANE_SHOREE_TERM_REGISTRY;
const batch5 = reg.filter((t) => t.matchPriority >= 397 && t.matchPriority <= 481);
const canonicalSet = new Set(reg.map((t) => t.canonicalTerm));

// Baseline captured before the batch (pre-expansion registry at 289 entries).
const PRE_REGISTRY_HASH = "70b5f695b91696ef53ed0f83009fbd70a8750f733b7c20dd998977ee55068b75";
const PRE_CONTENT_HASH = "4d532ee4104e6456ccf84171c8e82774251d2af6524f30e85e65c40b0128d55c";

// Synthetic fixture: every new canonical (or an approved alias) appears at least
// once, grouped by family. Not legal advice, just recognition coverage.
const FIXTURE = [
  "In no event shall either party be liable, even if advised of the possibility of such loss.",
  "A limited remedy may suffer a failure of essential purpose.",
  "Excluded damages include indirect, incidental, special, consequential losses to the maximum extent permitted.",
  "These limits are the basis of the bargain regardless of the theory of liability, including strict liability, and any exemplary award.",
  "This is the entire liability of the provider and reflects the allocation of risk.",
  "The vendor represents and warrants the service.",
  "No warranties, whether express, implied, statutory, are made.",
  "The software is not error-free and access may not be uninterrupted.",
  "Work follows generally accepted industry standards, materially in accordance with the documentation, in a workmanlike manner.",
  "No license is granted by implication, estoppel, or otherwise, and the provider reserves all rights.",
  "Use is limited to internal business purposes only.",
  "Customer will not reverse engineer, decompile, or disassemble the software or access the source code.",
  "The license is non-exclusive and non-transferable.",
  "The provider owns all intellectual property rights and any feedback.",
  "The vendor warrants the product infringes or misappropriates no rights and will provide a non-infringing version.",
  "The policy is incorporated herein by reference and follows data protection laws and the standard contractual clauses.",
  "The processor acts without undue delay to report unauthorized access to personal data.",
  "Transfers outside the European Economic Area require export in a machine-readable format.",
  "The provider may use machine learning and artificial intelligence for model training only with opt-in consent using de-identified, zero-retention data.",
  "Security includes administrative, physical, and technical safeguards, technical and organizational measures, data encrypted in transit, multi-factor authentication, and a penetration test.",
  "The service level agreement sets uptime and response time, excluding scheduled maintenance.",
  "Termination may follow a general assignment for the benefit of creditors, a petition in bankruptcy, or expiration or termination for cause.",
  "Any objection requires written notice.",
  "Fees are billed pro-rata, due and payable in advance, non-cancelable, plus governmental charges.",
  "The vendor will defend, indemnify, and hold harmless the customer, at its own expense, with sole control of the defense upon prompt written notice.",
  "This agreement is governed by and construed in accordance with the laws of the state, excluding conflict of laws rules.",
  "Notwithstanding anything to the contrary, the remaining terms stay in full force and effect even if one is invalid, illegal, or unenforceable.",
  "Neither party is liable for events beyond its reasonable control, including acts of God.",
  "This supersedes all prior and contemporaneous agreements and may be executed in counterparts, which together form one and the same instrument.",
  "There are no third-party beneficiaries, and policies may change from time to time.",
  "The parties are independent contractors and this is not a joint venture.",
  "Consent will not be unreasonably withheld, conditioned, or delayed and binds successors and permitted assigns; each party waives trial by jury.",
].join("\n");

const hit = (text: string, termId: string) => matchTerms(text).filter((o) => o.termId === termId);

// 1
test("batch 5 added 85 entries in priority range 397-481; registry total is 1967 after the category-home expansion", () => {
  assert.equal(reg.length, 1967);
  assert.equal(batch5.length, 85);
  assert.ok(batch5.every((t) => t.matchPriority >= 397 && t.matchPriority <= 481));
  assert.ok(batch5.every((t) => t.enabled));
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
test("every batch-5 priority is unique across the whole registry", () => {
  const prios = reg.map((t) => t.matchPriority);
  assert.equal(new Set(prios).size, prios.length);
});

// 4
test("every batch-5 entry uses a valid existing category and complete fields", () => {
  const BANNED = ["severity", "riskScore", "confidence", "score", "detectorId", "checkId", "findingType", "sentenceSpan", "clauseSpan"];
  for (const t of batch5) {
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
test("no em dash appears in any batch-5 active field", () => {
  for (const t of batch5) {
    for (const v of [t.canonicalTerm, t.technicalDefinition, t.plainDefinition, t.whyItMatters, ...t.inspectNearby, ...t.aliases.map((a) => a.text)]) {
      assert.ok(!v.includes("—"), `em dash in ${t.termId}`);
    }
  }
});

// 6
test("the fixture recognizes every one of the 85 new term ids at least once", () => {
  const matchedIds = new Set(matchTerms(FIXTURE).map((o) => o.termId));
  const missing = batch5.filter((t) => !matchedIds.has(t.termId)).map((t) => t.termId);
  assert.deepEqual(missing, [], `unmatched new term ids: ${missing.join(", ")}`);
});

// 7
test("exact source slicing holds for every occurrence in the fixture", () => {
  const occ = matchTerms(FIXTURE);
  let mismatches = 0;
  for (const o of occ) {
    if (FIXTURE.slice(o.startOffset, o.endOffset) !== o.matchedText) mismatches++;
  }
  assert.equal(mismatches, 0);
});

// 8
test("fixture occurrences are returned in nondecreasing reading order", () => {
  const occ = matchTerms(FIXTURE);
  for (let i = 1; i < occ.length; i++) {
    assert.ok(occ[i].startOffset >= occ[i - 1].startOffset, `out of order at ${i}`);
  }
});

// 9
test("punctuation-bearing phrases match with exact slices", () => {
  const cases: ReadonlyArray<readonly [string, string, string]> = [
    ["losses that are indirect, incidental, special, consequential", "CS_TERM_INDIRECT_INCIDENTAL_SPECIAL_CONSEQUENTIAL", "indirect, incidental, special, consequential"],
    ["warranties express, implied, statutory are disclaimed", "CS_TERM_EXPRESS_IMPLIED_STATUTORY", "express, implied, statutory"],
    ["it will defend, indemnify, and hold harmless the buyer", "CS_TERM_DEFEND_INDEMNIFY_HOLD_HARMLESS", "defend, indemnify, and hold harmless"],
    ["if any term is invalid, illegal, or unenforceable", "CS_TERM_INVALID_ILLEGAL_OR_UNENFORCEABLE", "invalid, illegal, or unenforceable"],
    ["consent not unreasonably withheld, conditioned, or delayed", "CS_TERM_UNREASONABLY_WITHHELD_CONDITIONED_DELAYED", "unreasonably withheld, conditioned, or delayed"],
  ];
  for (const [text, termId, form] of cases) {
    const occ = hit(text, termId);
    assert.equal(occ.length, 1, `${termId} in ${text}`);
    assert.equal(occ[0].matchedText, form);
    assert.equal(text.slice(occ[0].startOffset, occ[0].endOffset), form);
  }
});

// 10
test("no-comma enumeration aliases match the same term", () => {
  assert.equal(hit("indirect incidental special consequential loss", "CS_TERM_INDIRECT_INCIDENTAL_SPECIAL_CONSEQUENTIAL").length, 1);
  assert.equal(hit("express implied statutory warranties", "CS_TERM_EXPRESS_IMPLIED_STATUTORY").length, 1);
  assert.equal(hit("defend indemnify and hold harmless the buyer", "CS_TERM_DEFEND_INDEMNIFY_HOLD_HARMLESS").length, 1);
  assert.equal(hit("administrative physical and technical safeguards", "CS_TERM_ADMIN_PHYSICAL_TECHNICAL_SAFEGUARDS").length, 1);
});

// 11
test("hyphen and spacing aliases both match", () => {
  assert.equal(hit("an error-free service", "CS_TERM_ERROR_FREE").length, 1);
  assert.equal(hit("an error free service", "CS_TERM_ERROR_FREE").length, 1);
  assert.equal(hit("a non-exclusive license", "CS_TERM_NON_EXCLUSIVE").length, 1);
  assert.equal(hit("a nonexclusive license", "CS_TERM_NON_EXCLUSIVE").length, 1);
  assert.equal(hit("a machine-readable format", "CS_TERM_MACHINE_READABLE_FORMAT").length, 1);
  assert.equal(hit("a machine readable format", "CS_TERM_MACHINE_READABLE_FORMAT").length, 1);
  assert.equal(hit("multifactor authentication required", "CS_TERM_MULTI_FACTOR_AUTHENTICATION").length, 1);
  assert.equal(hit("fees are noncancelable", "CS_TERM_NON_CANCELABLE").length, 1);
});

// 12
test("the two seven-word formulas match exactly with exact slices", () => {
  const a = "upon a general assignment for the benefit of creditors";
  const oa = hit(a, "CS_TERM_GENERAL_ASSIGNMENT_BENEFIT_CREDITORS");
  assert.equal(oa.length, 1);
  assert.equal(oa[0].matchedText, "general assignment for the benefit of creditors");
  assert.equal(a.slice(oa[0].startOffset, oa[0].endOffset), "general assignment for the benefit of creditors");

  const b = "this is governed by and construed in accordance with the law";
  const ob = hit(b, "CS_TERM_GOVERNED_BY_AND_CONSTRUED");
  assert.equal(ob.length, 1);
  assert.equal(ob[0].matchedText, "governed by and construed in accordance with");
  assert.equal(b.slice(ob[0].startOffset, ob[0].endOffset), "governed by and construed in accordance with");
});

// 13
test("single-word boundary candidates match on boundaries and not inside words", () => {
  for (const [text, termId, form] of [
    ["seeking exemplary damages", "CS_TERM_EXEMPLARY", "exemplary"],
    ["access is not uninterrupted", "CS_TERM_UNINTERRUPTED", "uninterrupted"],
    ["may not decompile it", "CS_TERM_DECOMPILE", "decompile"],
    ["may not disassemble it", "CS_TERM_DISASSEMBLE", "disassemble"],
    ["your feedback is ours", "CS_TERM_FEEDBACK", "feedback"],
    ["measured uptime this month", "CS_TERM_UPTIME", "uptime"],
    ["granted by implication only", "CS_TERM_IMPLICATION", "implication"],
    ["denied by estoppel here", "CS_TERM_ESTOPPEL", "estoppel"],
  ] as const) {
    const occ = hit(text, termId);
    assert.equal(occ.length, 1, `${termId} in ${text}`);
    assert.equal(occ[0].matchedText, form);
  }
  // boundary respected: no match inside a larger word
  assert.equal(hit("the feedbacks arrived", "CS_TERM_FEEDBACK").length, 0);
  assert.equal(hit("downtimes vary", "CS_TERM_UPTIME").length, 0);
  // The former combined "by implication, estoppel" entry is now two independent
  // terms, each recognized separately with its own clean span (no comma, no "by").
  const noRightsClause = "No rights are granted to Customer by implication, estoppel, or otherwise, other than as expressly set forth herein.";
  const imp = hit(noRightsClause, "CS_TERM_IMPLICATION");
  const est = hit(noRightsClause, "CS_TERM_ESTOPPEL");
  assert.equal(imp.length, 1);
  assert.equal(imp[0].matchedText, "implication");
  assert.equal(est.length, 1);
  assert.equal(est[0].matchedText, "estoppel");
  assert.equal(hit(noRightsClause, "CS_TERM_BY_IMPLICATION_ESTOPPEL").length, 0);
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
  assert.ok(hit("capped at available insurance proceeds", "CS_TERM_AVAILABLE_INSURANCE_PROCEEDS").length >= 1);
  assert.ok(hit("this deemed accepted deliverable", "CS_TERM_DEEMED_ACCEPTED").length >= 1);
  assert.ok(canonicalSet.has("umbrella coverage"));
});
