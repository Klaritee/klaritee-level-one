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
const hit = (text: string, termId: string) => matchTerms(text).filter((o) => o.termId === termId);

const BATCH4: readonly string[] = [
  // caps
  "standard cap", "ordinary cap", "fixed dollar cap", "multiple of fees", "fees paid", "fees payable",
  "fees paid or payable", "prior twelve months", "preceding twelve months", "cap measured against fees",
  "look-back window", "claim date", "incident date", "demand date", "applicable services",
  // insurance (incl. reserve substitutions applicable order / applicable statement of work)
  "available insurance proceeds", "per-occurrence limit", "aggregate limit", "excess coverage", "umbrella coverage",
  "insurance-linked super cap", "available insurance", "insurance proceeds", "applicable insurance limits", "policy limit",
  "insurer",
  // carve-outs
  "liability carve-out", "indemnity carve-out", "confidentiality carve-out", "data breach carve-out",
  "IP infringement carve-out", "gross negligence carve-out", "willful misconduct carve-out", "fraud carve-out",
  "bodily injury carve-out", "enhanced carve-outs", "fully carved out", "subject to a super cap", "fully uncapped",
  "uncapped liability", "unlimited exposure",
  // damages
  "disclaimer of consequential damages", "exclusion of consequential damages", "direct damages", "loss of revenue",
  "loss of data", "loss of business", "loss of goodwill", "business interruption", "remediation costs", "data loss claim",
  "goodwill", "remediation", "foreseeability", "negligence", "gross negligence",
  "willful misconduct", "bad faith", "bodily injury",
  // interaction / claim (incl. reserve entire relationship in core terms)
  "standard-cap bucket", "super-cap bucket", "uncapped bucket", "exception to an exception", "conflicting cross-reference",
  "circular cross-reference", "mutual limitation of liability", "cap applies to indemnity", "indemnity subject to cap",
  "limitation of liabilities", "tort", "cross-reference", "direct loss", "indirect loss",
  // core terms
  "carve-out", "disclaimer", "ceiling", "bucket", "supercap", "uncapped", "mutuality", "exposure",
];

// Deactivated in the Batch 4 cleanup (moved to TERMS_TO_CONSIDER.md).
// Batch 4 occupies priorities 298-396; batch 5 (KLR-VCT-QA-005) starts at 397.
const batch4 = reg.filter((t) => t.matchPriority >= 298 && t.matchPriority <= 396);

// 1
test("Batch 3 category summary reconciles to 94 after the SaaS-benchmark cleanup", () => {
  const b3 = reg.filter((t) => t.matchPriority >= 201 && t.matchPriority <= 297);
  assert.equal(b3.length, 94);
  const counts: Record<string, number> = {};
  for (const t of b3) counts[t.category] = (counts[t.category] ?? 0) + 1;
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  assert.equal(total, 94);
  // Counts after the cleanup: "retention" and "compensation"
  // (EMPLOYMENT_AND_RESTRICTIVE_COVENANTS) and "remedy" (DISPUTES_AND_REMEDIES)
  // were deactivated, and "deemed accepted" moved from MERGERS_AND_TRANSACTIONS
  // to DUTIES_AND_PERMISSIONS.
  assert.equal(counts.BOILERPLATE_AND_INTERPRETATION, 22);
  assert.equal(counts.MERGERS_AND_TRANSACTIONS, 21);
  assert.equal(counts.OWNERSHIP_AND_EQUITY, 16);
  assert.equal(counts.DISPUTES_AND_REMEDIES, 7);
  assert.equal(counts.PAYMENT_AND_FEES, 3);
});

// 2
test("81 Batch 4 canonicals remain active; registry total is 1967 after the category-home expansion", () => {
  assert.equal(BATCH4.length, 81);
  for (const c of BATCH4) assert.ok(canonicalSet.has(c), `missing: ${c}`);
  assert.equal(batch4.length, 81);
  assert.equal(reg.length, 1967);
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
test("every Batch 4 entry is enabled, versioned, valid-category, non-empty, unique-priority, no banned fields", () => {
  const BANNED = ["severity", "riskScore", "confidence", "detectorId", "checkId", "findingType", "sentenceSpan", "clauseSpan"];
  const priorities = new Set<number>();
  for (const t of batch4) {
    assert.equal(t.enabled, true, `${t.termId} enabled`);
    assert.equal(t.version, "1.0.0", `${t.termId} version`);
    assert.ok(CONTRACT_TERM_CATEGORY_IDS.has(t.category), `${t.termId} category`);
    for (const f of ["technicalDefinition", "plainDefinition", "whyItMatters"] as const) {
      assert.ok(typeof t[f] === "string" && t[f].trim().length > 0, `${t.termId} ${f}`);
    }
    assert.ok(t.inspectNearby.length > 0, `${t.termId} inspectNearby`);
    for (const b of BANNED) assert.ok(!(b in t), `${t.termId} banned ${b}`);
    assert.ok(!priorities.has(t.matchPriority), `dup priority ${t.matchPriority}`);
    priorities.add(t.matchPriority);
    assert.ok(t.matchPriority >= 298 && t.matchPriority <= 396, `${t.termId} priority range`);
  }
});

// 5
test("no em dash in any active registry field", () => {
  for (const t of reg) {
    for (const v of [t.technicalDefinition, t.plainDefinition, t.whyItMatters, ...t.inspectNearby]) {
      assert.ok(!v.includes("—"), `em dash in ${t.termId}`);
    }
  }
});

// 6
test("hyphen and spaced forms match (look-back window, carve-out, super cap)", () => {
  assert.equal(hit("the look-back window", "CS_TERM_LOOK_BACK_WINDOW").length, 1);
  assert.equal(hit("the look back window", "CS_TERM_LOOK_BACK_WINDOW").length, 1);
  assert.equal(hit("a carve-out", "CS_TERM_CARVE_OUT").length, 1);
  assert.equal(hit("a carveout", "CS_TERM_CARVE_OUT").length, 1);
  assert.equal(hit("a super cap", "CS_TERM_SUPERCAP").length, 1);
  assert.equal(hit("a super-cap", "CS_TERM_SUPERCAP").length, 1);
  assert.equal(hit("a supercap", "CS_TERM_SUPERCAP").length, 1);
});

// 7
test("fees-paid, insurance-linked, and carve-out phrases match with exact slices", () => {
  const cases: ReadonlyArray<readonly [string, string, string]> = [
    ["cap based on fees paid or payable", "CS_TERM_FEES_PAID_OR_PAYABLE", "fees paid or payable"],
    ["capped at available insurance proceeds", "CS_TERM_AVAILABLE_INSURANCE_PROCEEDS", "available insurance proceeds"],
    ["an insurance-linked super cap", "CS_TERM_INSURANCE_LINKED_SUPER_CAP", "insurance-linked super cap"],
    ["subject to a liability carve-out", "CS_TERM_LIABILITY_CARVE_OUT", "liability carve-out"],
    ["these are fully uncapped", "CS_TERM_FULLY_UNCAPPED", "fully uncapped"],
    ["an exclusion of consequential damages", "CS_TERM_EXCLUSION_OF_CONSEQUENTIAL_DAMAGES", "exclusion of consequential damages"],
    ["no recovery for loss of goodwill", "CS_TERM_LOSS_OF_GOODWILL", "loss of goodwill"],
    ["a conflicting cross-reference", "CS_TERM_CONFLICTING_CROSS_REFERENCE", "conflicting cross-reference"],
  ];
  for (const [text, termId, form] of cases) {
    const occ = hit(text, termId);
    assert.equal(occ.length, 1, `${termId} in ${text}`);
    assert.equal(occ[0].matchedText, form);
    assert.equal(text.slice(occ[0].startOffset, occ[0].endOffset), form);
  }
});

// 8
test("willful misconduct and standalone misconduct are both recognized, and stay distinct", () => {
  // Standalone "misconduct" was reinstated as vocabulary at the owner's direction.
  // The two terms are separate entries, so the precise phrase keeps its own
  // meaning while the bare word is also recognized where it stands alone.
  const both = matchTerms("willful misconduct differs from misconduct");
  assert.ok(both.some((o) => o.termId === "CS_TERM_WILLFUL_MISCONDUCT"));
  assert.ok(both.some((o) => o.termId === "CS_TERM_MISCONDUCT"));
  const bare = matchTerms("The misconduct was investigated.");
  assert.equal(bare.filter((o) => o.canonicalTerm === "misconduct").length, 1);
});

// 9
test("Batch 4 categories are valid and placement is sensible", () => {
  const byId = new Map(reg.map((t) => [t.termId, t]));
  assert.equal(byId.get("CS_TERM_LIABILITY_CARVE_OUT")!.category, "LIABILITY_CAPS_AND_RISK_ALLOCATION");
  assert.equal(byId.get("CS_TERM_LOOK_BACK_WINDOW")!.category, "NOTICES_AND_TIMING");
  assert.equal(byId.get("CS_TERM_LOSS_OF_GOODWILL")!.category, "LIABILITY_AND_DAMAGES");
  assert.equal(byId.get("CS_TERM_INDEMNITY_CARVE_OUT")!.category, "INDEMNIFICATION");
  assert.equal(byId.get("CS_TERM_WILLFUL_MISCONDUCT")!.category, "DUTIES_AND_PERMISSIONS");
});

// 10
test("prior removed vocabulary stays absent", () => {
  assert.ok(!reg.some((t) => t.termId === "CS_TERM_SHALL"));
  assert.ok(!canonicalSet.has("agreement"));
  const aliasTexts = reg.flatMap((t) => t.aliases.map((a) => a.text));
  for (const gone of ["shall", "assign", "assigns", "assigned", "limit", "policy", "premium"]) {
    assert.ok(!aliasTexts.includes(gone), `noisy/removed surface present: ${gone}`);
  }
});

// 11
test("a Batch 4 alias change moves registryHash", () => {
  const base = hashTermRegistry([...reg]).registryHash;
  const mut = clone(reg);
  const t = mut.find((e) => e.termId === "CS_TERM_SUPERCAP")!;
  t.aliases = [{ ...t.aliases[0], text: t.aliases[0].text + "x" }, ...t.aliases.slice(1)];
  assert.notEqual(hashTermRegistry(mut).registryHash, base);
  assert.equal(hashTermRegistry([...reg]).registryHash, base);
});

// 12
test("a Batch 4 definition change moves registryContentHash but not registryHash", () => {
  const base = hashTermRegistry([...reg]);
  const mut = clone(reg);
  const t = mut.find((e) => e.termId === "CS_TERM_CARVE_OUT")!;
  t.plainDefinition = t.plainDefinition + " (edited)";
  const after = hashTermRegistry(mut);
  assert.equal(after.registryHash, base.registryHash);
  assert.notEqual(after.registryContentHash, base.registryContentHash);
});
