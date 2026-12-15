import assert from "node:assert/strict";
import test from "node:test";

import { matchTerms } from "../../src/craneShoree/matching/matchTerms";
import { CRANE_SHOREE_TERM_REGISTRY } from "../../src/craneShoree/terms/registry";
import { normalizeTermRegistry } from "../../src/craneShoree/terms/normalizeRegistry";
import { hashTermRegistry } from "../../src/craneShoree/terms/hashRegistry";
import { CONTRACT_TERM_CATEGORY_IDS } from "../../src/craneShoree/terms/categories";
import type { ContractTermEntry } from "../../src/craneShoree/terms/types";

const reg = CRANE_SHOREE_TERM_REGISTRY;
const canonicalSet = new Set(reg.map((t) => t.canonicalTerm));
const clone = (r: readonly ContractTermEntry[]): ContractTermEntry[] =>
  r.map((e) => ({ ...e, aliases: e.aliases.map((a) => ({ ...a })) }));

// The batch-3 canonicals still active. The approved 100 minus three that
// already exist in the registry and are recognized ("any and all claims",
// "sole and exclusive remedy", and "survival") gave 97; the SaaS-benchmark
// cleanup then deactivated three broad single words ("retention",
// "compensation", "remedy"), leaving 94.
const BATCH3_ADDED: readonly string[] = [
  // interpretation + knowledge
  "subject to material revision", "capitalized terms", "good and valuable consideration", "receipt and sufficiency",
  "for the avoidance of doubt", "individually or in the aggregate", "oral or written", "no force or effect",
  "in accordance with their terms", "expressly set forth", "actual knowledge", "constructive knowledge",
  "actual or constructive knowledge", "due inquiry and investigation", "reasonably prudent person", "to the knowledge of",
  "materiality qualifier", "in all material respects", "true and correct in all respects", "reasonably expected to occur",
  // closing + finance
  "conditions to closing", "satisfaction or waiver", "closing consideration", "cash consideration", "contingent consideration",
  "letter of transmittal", "paying agent", "effective immediately prior to", "converted into the right to receive",
  "subject to adjustment", "estimated closing statement", "final closing statement", "written notice of objection",
  "deemed accepted", "final binding and conclusive", "right of setoff", "pending or asserted claims", "release of escrow",
  "first dollar", "recovery in excess of escrow",
  // corporate authority + ownership + transaction/payment terms
  "duly organized", "validly existing", "in good standing", "requisite corporate power and authority",
  "duly authorized and validly issued", "free and clear of all liens", "wholly owned subsidiary", "prior written consent",
  "successor or financing source", "ordinary course consistent with past practice", "consideration", "escrow", "holdback",
  "setoff", "deductible", "tranche", "milestone", "leakage", "adjustment", "shortfall", "affiliate", "subsidiary",
  "successor", "stockholder", "securityholder", "capitalization", "lien", "encumbrance", "repurchase", "lockup",
  // remedies/releases/survival + employment + legal mechanics
  "irrevocably releases", "jointly and severally", "severally and not jointly", "survive the closing",
  "statute of limitations", "court of competent jurisdiction", "specific performance", "without regard to materiality",
  "vesting", "acceleration", "forfeiture", "severance", "noncompetition", "nonsolicitation", "at-will",
  "redundancy", "covenant", "waiver", "consent", "release", "reliance", "nonreliance", "fraud",
  "default",
];

const isBatch3 = (t: ContractTermEntry) => BATCH3_ADDED.includes(t.canonicalTerm) && t.matchPriority >= 201;
const batch3 = reg.filter(isBatch3);
const hit = (text: string, termId: string) => matchTerms(text).filter((o) => o.termId === termId);

// 1
test("all 94 active batch-3 canonicals are present (97 minus 3 cleanup deactivations)", () => {
  assert.equal(BATCH3_ADDED.length, 94);
  for (const phrase of BATCH3_ADDED) assert.ok(canonicalSet.has(phrase), `missing: ${phrase}`);
});

// 2
test("active count is at least the batch-3 floor of 211, with 94 batch-3 entries", () => {
  // Batch 3 brought the registry to 211. Later batches add more, so the total
  // is a floor here; the exact current total is owned by the newest batch.
  assert.ok(reg.length >= 211);
  assert.equal(batch3.length, 94);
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
test("every batch-3 entry is enabled, versioned, valid-category, non-empty, unique-priority, no banned fields", () => {
  const BANNED = ["severity", "riskScore", "confidence", "score", "detectorId", "checkId", "findingType", "sentenceSpan", "clauseSpan"];
  const priorities = new Set<number>();
  for (const t of batch3) {
    assert.equal(t.enabled, true, `${t.termId} enabled`);
    assert.equal(t.version, "1.0.0", `${t.termId} version`);
    assert.ok(CONTRACT_TERM_CATEGORY_IDS.has(t.category), `${t.termId} category`);
    for (const f of ["technicalDefinition", "plainDefinition", "whyItMatters"] as const) {
      assert.ok(typeof t[f] === "string" && t[f].trim().length > 0, `${t.termId} ${f}`);
    }
    assert.ok(t.inspectNearby.length > 0, `${t.termId} inspectNearby`);
    for (const b of BANNED) assert.ok(!(b in t), `${t.termId} banned ${b}`);
    assert.ok(!priorities.has(t.matchPriority), `duplicate priority ${t.matchPriority}`);
    priorities.add(t.matchPriority);
  }
});

// 5
test("no em dash appears in any active registry field", () => {
  for (const t of reg) {
    for (const value of [t.technicalDefinition, t.plainDefinition, t.whyItMatters, ...t.inspectNearby]) {
      assert.ok(!value.includes("—"), `em dash in ${t.termId}: ${value}`);
    }
  }
});

// 6
test("representative batch-3 phrases match with exact source slices", () => {
  const cases: ReadonlyArray<readonly [string, string, string]> = [
    ["For the avoidance of doubt, the fee is fixed.", "CS_TERM_FOR_THE_AVOIDANCE_OF_DOUBT", "For the avoidance of doubt"],
    ["The number is final, binding and conclusive.", "CS_TERM_FINAL_BINDING_AND_CONCLUSIVE", "final, binding and conclusive"],
    ["Buyer has a right of setoff.", "CS_TERM_RIGHT_OF_SETOFF", "right of setoff"],
    ["shares free and clear of all liens", "CS_TERM_FREE_AND_CLEAR_OF_ALL_LIENS", "free and clear of all liens"],
    ["Seller irrevocably releases Buyer.", "CS_TERM_IRREVOCABLY_RELEASES", "irrevocably releases"],
    ["they are jointly and severally liable", "CS_TERM_JOINTLY_AND_SEVERALLY", "jointly and severally"],
  ];
  for (const [text, termId, form] of cases) {
    const occ = hit(text, termId);
    assert.equal(occ.length, 1, `${termId} in ${text}`);
    assert.equal(occ[0].matchedText, form);
    assert.equal(text.slice(occ[0].startOffset, occ[0].endOffset), form);
  }
});

// 7
test("noncompetition matches hyphenated, unhyphenated, and spaced forms", () => {
  for (const [text, form] of [
    ["a noncompetition covenant", "noncompetition"],
    ["a non-competition covenant", "non-competition"],
    ["a non competition covenant", "non competition"],
    ["a noncompete clause", "noncompete"],
  ] as const) {
    const occ = hit(text, "CS_TERM_NONCOMPETITION");
    assert.equal(occ.length, 1, text);
    assert.equal(occ[0].matchedText, form);
  }
});

// 8
test("setoff matches setoff, set-off, and set off variants", () => {
  assert.equal(hit("a setoff applies", "CS_TERM_SETOFF").length, 1);
  assert.equal(hit("a set-off applies", "CS_TERM_SETOFF").length, 1);
  assert.equal(hit("they set off the amount", "CS_TERM_SETOFF").length, 1);
});

// 9
test("batch-3 entries are placed in valid, sensible categories", () => {
  const byId = new Map(reg.map((t) => [t.termId, t]));
  assert.equal(byId.get("CS_TERM_NONCOMPETITION")!.category, "EMPLOYMENT_AND_RESTRICTIVE_COVENANTS");
  assert.equal(byId.get("CS_TERM_FREE_AND_CLEAR_OF_ALL_LIENS")!.category, "OWNERSHIP_AND_EQUITY");
  assert.equal(byId.get("CS_TERM_RIGHT_OF_SETOFF")!.category, "PAYMENT_CONSEQUENCES");
  assert.equal(byId.get("CS_TERM_FOR_THE_AVOIDANCE_OF_DOUBT")!.category, "BOILERPLATE_AND_INTERPRETATION");
  assert.equal(byId.get("CS_TERM_ESCROW")!.category, "MERGERS_AND_TRANSACTIONS");
});

// 10
test("prior removed vocabulary stays absent", () => {
  assert.ok(!reg.some((t) => t.termId === "CS_TERM_SHALL"));
  assert.ok(!canonicalSet.has("agreement"));
  const aliasTexts = reg.flatMap((t) => t.aliases.map((a) => a.text));
  for (const gone of ["shall", "assign", "assigns", "assigned"]) assert.ok(!aliasTexts.includes(gone), gone);
});

// 11
test("registry hash and content hash are stable and move on alias vs definition edits", () => {
  const base = hashTermRegistry([...reg]);
  assert.equal(hashTermRegistry([...reg]).registryHash, base.registryHash);
  assert.equal(hashTermRegistry([...reg].reverse()).registryHash, base.registryHash);

  const aliasMut = clone(reg);
  const t1 = aliasMut.find((e) => e.termId === "CS_TERM_ESCROW")!;
  t1.aliases = [{ ...t1.aliases[0], text: t1.aliases[0].text + "x" }, ...t1.aliases.slice(1)];
  assert.notEqual(hashTermRegistry(aliasMut).registryHash, base.registryHash);

  const defMut = clone(reg);
  const t2 = defMut.find((e) => e.termId === "CS_TERM_FRAUD")!;
  t2.plainDefinition = t2.plainDefinition + " (edited)";
  const after = hashTermRegistry(defMut);
  assert.equal(after.registryHash, base.registryHash);
  assert.notEqual(after.registryContentHash, base.registryContentHash);
});

// 12
test("three pre-existing approved surfaces remain recognized (collision-avoided, not lost)", () => {
  // ">= 1" because a longer surface can also contain a shorter alias of the
  // same term (e.g. "exclusive remedy" nests inside "sole and exclusive remedy").
  assert.ok(hit("waives any and all claims", "CS_TERM_ANY_AND_ALL_CLAIMS").length >= 1);
  assert.ok(hit("the sole and exclusive remedy is repair", "CS_TERM_EXCLUSIVE_REMEDY").length >= 1);
  assert.ok(hit("clauses that survive termination and survival", "CS_TERM_SURVIVE_TERMINATION").length >= 1);
});
