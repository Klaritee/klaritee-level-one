import assert from "node:assert/strict";
import test from "node:test";

import { matchTerms } from "../../src/craneShoree/matching/matchTerms";
import { CRANE_SHOREE_TERM_REGISTRY } from "../../src/craneShoree/terms/registry";
import {
  normalizeTermRegistry,
  enabledTermRegistry,
} from "../../src/craneShoree/terms/normalizeRegistry";
import { hashTermRegistry } from "../../src/craneShoree/terms/hashRegistry";
import { CONTRACT_TERM_CATEGORY_IDS } from "../../src/craneShoree/terms/categories";
import type { ContractTermEntry } from "../../src/craneShoree/terms/types";

const reg = CRANE_SHOREE_TERM_REGISTRY;
const canonicalSet = new Set(reg.map((t) => t.canonicalTerm));
const clone = (r: readonly ContractTermEntry[]): ContractTermEntry[] =>
  r.map((e) => ({ ...e, aliases: e.aliases.map((a) => ({ ...a })) }));

// The 100 approved phrase canonicals (batch 2).
const APPROVED_100: readonly string[] = [
  // Performance standards
  "reasonable efforts", "best efforts", "reasonable best efforts", "good faith efforts", "diligent efforts",
  "commercially reasonable manner", "substantially in accordance with", "industry standard practices",
  "time is of the essence", "material compliance",
  // Payment
  "due upon receipt", "net 30", "undisputed amounts", "late payment interest", "service credits",
  "non-refundable fees", "prepaid fees", "then-current pricing", "usage-based fees", "change order",
  // Term / renewal / termination
  "initial term", "renewal term", "notice of non-renewal", "termination for convenience", "termination for cause",
  "with or without cause", "cure period", "early termination fee", "survive termination", "in perpetuity",
  // Liability and damages
  "consequential damages", "indirect damages", "special damages", "incidental damages", "punitive damages",
  "lost profits", "aggregate liability", "liability cap", "liability supercap", "without limitation",
  // Indemnification
  "duty to defend", "third-party claims", "any and all claims", "arising out of", "related to",
  "in connection with", "regardless of cause", "acts or omissions", "defense and settlement", "counsel of its choosing",
  // Warranties and disclaimers
  "as is", "as available", "warranty of merchantability", "fitness for a particular purpose",
  "warranty of non-infringement", "express or implied warranties", "course of dealing", "usage of trade",
  "substantially conform to documentation", "exclusive remedy",
  // Confidentiality / data / security
  "confidential information", "trade secrets", "security incident", "data breach", "reasonable safeguards",
  "administrative, technical, and physical safeguards", "data processing addendum", "approved subprocessors",
  "data return", "deletion certification",
  // IP and licensing
  "work made for hire", "all right, title, and interest", "waiver of moral rights", "license back",
  "royalty-free license", "worldwide perpetual license", "derivative works", "field of use",
  "sublicensable license", "feedback and suggestions",
  // Disputes and remedies
  "binding arbitration", "mandatory arbitration", "exclusive jurisdiction", "prevailing party",
  "attorneys' fees and costs", "injunctive relief", "equitable relief", "class action waiver",
  "jury trial waiver", "forum selection clause",
  // M&A
  "material adverse effect", "change in control", "working capital adjustment", "closing net working capital",
  "purchase price adjustment", "reverse termination fee", "indemnity escrow", "appraisal rights",
  "dissenters' rights", "representations and warranties insurance",
];

// ── Registry tests (§21.1–10) ───────────────────────────────────────────────

test("all 100 approved phrase canonicals exist in the registry", () => {
  assert.equal(APPROVED_100.length, 100);
  for (const phrase of APPROVED_100) {
    assert.ok(canonicalSet.has(phrase), `missing approved canonical: ${phrase}`);
  }
});

test("active count is at least the batch-2 floor of 114", () => {
  // Batch 2 brought the registry to 114. Later batches add more, so this
  // asserts the floor; the exact current total is owned by the newest batch.
  assert.ok(reg.length >= 114);
});

test("every new entry is enabled, versioned, valid-category, non-empty fields, no banned fields", () => {
  const BANNED = ["severity", "riskScore", "confidence", "score", "harm", "remediation", "detectorId", "checkId", "riskReasonCode"];
  const newEntries = reg.filter((t) => APPROVED_100.includes(t.canonicalTerm));
  assert.equal(newEntries.length, 100);
  for (const t of newEntries) {
    assert.equal(t.enabled, true, `${t.termId} enabled`);
    assert.equal(t.version, "1.0.0", `${t.termId} version`);
    assert.ok(CONTRACT_TERM_CATEGORY_IDS.has(t.category), `${t.termId} category`);
    for (const f of ["technicalDefinition", "plainDefinition", "whyItMatters"] as const) {
      assert.ok(typeof t[f] === "string" && t[f].trim().length > 0, `${t.termId} ${f} non-empty`);
    }
    assert.ok(t.inspectNearby.length > 0, `${t.termId} inspectNearby non-empty`);
    for (const b of BANNED) assert.ok(!(b in t), `${t.termId} has banned field ${b}`);
  }
});

test("assembled registry has no id / aliasId / surface collisions (normalizer would throw)", () => {
  assert.doesNotThrow(() => normalizeTermRegistry([...reg]));
  const ids = reg.map((t) => t.termId);
  assert.equal(new Set(ids).size, ids.length);
  const aliasIds = reg.flatMap((t) => t.aliases.map((a) => a.aliasId));
  assert.equal(new Set(aliasIds).size, aliasIds.length);
  const surfaces = reg.flatMap((t) => t.aliases.map((a) => a.normalizedText ?? a.text.toLowerCase()));
  assert.equal(new Set(surfaces).size, surfaces.length);
});

// ── Phrase-matching tests (§21.11–25) ───────────────────────────────────────

const hit = (text: string, termId: string) => matchTerms(text).filter((o) => o.termId === termId);
const expectOne = (text: string, termId: string, form: string) => {
  const occ = hit(text, termId);
  assert.equal(occ.length, 1, `${termId} in: ${text}`);
  assert.equal(occ[0].matchedText, form);
  assert.equal(text.slice(occ[0].startOffset, occ[0].endOffset), form, "exact slice");
};

test("required phrase list matches with exact slices", () => {
  expectOne("performed in a commercially reasonable manner.", "CS_TERM_COMMERCIALLY_REASONABLE_MANNER", "commercially reasonable manner");
  expectOne("time is of the essence for delivery.", "CS_TERM_TIME_IS_OF_THE_ESSENCE", "time is of the essence");
  expectOne("either party may effect termination for convenience.", "CS_TERM_TERMINATION_FOR_CONVENIENCE", "termination for convenience");
  expectOne("acting with or without cause.", "CS_TERM_WITH_OR_WITHOUT_CAUSE", "with or without cause");
  expectOne("no consequential damages shall be owed.", "CS_TERM_CONSEQUENTIAL_DAMAGES", "consequential damages");
  expectOne("claims arising out of this deal", "CS_TERM_ARISING_OUT_OF", "arising out of");
  expectOne("losses in connection with the services", "CS_TERM_IN_CONNECTION_WITH", "in connection with");
  expectOne("fitness for a particular purpose is disclaimed", "CS_TERM_FITNESS_FOR_A_PARTICULAR_PURPOSE", "fitness for a particular purpose");
  expectOne("uses administrative, technical, and physical safeguards", "CS_TERM_ADMIN_TECH_PHYSICAL_SAFEGUARDS", "administrative, technical, and physical safeguards");
  expectOne("a work made for hire arrangement", "CS_TERM_WORK_MADE_FOR_HIRE", "work made for hire");
  expectOne("assigns all right, title, and interest", "CS_TERM_ALL_RIGHT_TITLE_AND_INTEREST", "all right, title, and interest");
  expectOne("a material adverse effect occurred", "CS_TERM_MATERIAL_ADVERSE_EFFECT", "material adverse effect");
  expectOne("obtained representations and warranties insurance", "CS_TERM_REPS_AND_WARRANTIES_INSURANCE", "representations and warranties insurance");
});

test("all-caps heading preserves source casing", () => {
  expectOne('provided "AS IS" here', "CS_TERM_AS_IS", "AS IS");
});

test("comma-free variant of the safeguards phrase also matches", () => {
  expectOne("uses administrative technical and physical safeguards", "CS_TERM_ADMIN_TECH_PHYSICAL_SAFEGUARDS", "administrative technical and physical safeguards");
});

// ── Variant tests (§21.26–35) ───────────────────────────────────────────────

test("hyphenated and unhyphenated forms both match (single alias, hyphen folding)", () => {
  assert.equal(hit("a royalty-free license", "CS_TERM_ROYALTY_FREE_LICENSE").length, 1);
  assert.equal(hit("a royalty free license", "CS_TERM_ROYALTY_FREE_LICENSE").length, 1);
});

test("straight AND curly apostrophes both match attorneys' fees (matcher folds curly->straight)", () => {
  expectOne("recover attorneys' fees and costs", "CS_TERM_ATTORNEYS_FEES_AND_COSTS", "attorneys' fees and costs");
  const curly = "recover attorneys’ fees and costs";
  const occ = hit(curly, "CS_TERM_ATTORNEYS_FEES_AND_COSTS");
  assert.equal(occ.length, 1);
  assert.equal(curly.slice(occ[0].startOffset, occ[0].endOffset), "attorneys’ fees and costs");
});

test("curly apostrophe on dissenters' rights matches via the straight alias", () => {
  const occ = hit("preserve dissenters’ rights here", "CS_TERM_DISSENTERS_RIGHTS");
  assert.equal(occ.length, 1);
  assert.equal(occ[0].matchedText, "dissenters’ rights");
});

test("singular and plural forms match", () => {
  assert.equal(hit("one third-party claim", "CS_TERM_THIRD_PARTY_CLAIMS").length, 1);
  assert.equal(hit("several third-party claims", "CS_TERM_THIRD_PARTY_CLAIMS").length, 1);
  assert.equal(hit("one trade secret", "CS_TERM_TRADE_SECRETS").length, 1);
  assert.equal(hit("many trade secrets", "CS_TERM_TRADE_SECRETS").length, 1);
});

test("capitalized defined term matches and preserves casing", () => {
  expectOne("Consequential Damages are excluded", "CS_TERM_CONSEQUENTIAL_DAMAGES", "Consequential Damages");
});

test("phrase adjacent to commas, quotes, and parentheses keeps exact offsets", () => {
  for (const text of ["x, consequential damages, y", 'the "consequential damages" clause', "(consequential damages)"]) {
    const occ = hit(text, "CS_TERM_CONSEQUENTIAL_DAMAGES");
    assert.equal(occ.length, 1, text);
    assert.equal(text.slice(occ[0].startOffset, occ[0].endOffset), "consequential damages");
  }
});

test("phrase split across a line break and with multiple spaces still matches with exact offsets", () => {
  for (const text of ["consequential\ndamages apply", "consequential  damages apply"]) {
    const occ = hit(text, "CS_TERM_CONSEQUENTIAL_DAMAGES");
    assert.equal(occ.length, 1, text);
    assert.equal(text.slice(occ[0].startOffset, occ[0].endOffset), occ[0].matchedText);
  }
});

// ── Offset & ordering tests (§21.36–42) ─────────────────────────────────────

test("every occurrence over a mixed paragraph satisfies the exact-slice invariant", () => {
  const doc =
    "The provider will use commercially reasonable efforts and act in a commercially reasonable manner. " +
    "It provides the service AS IS, excludes consequential damages, caps aggregate liability, and requires " +
    "binding arbitration with attorneys' fees and costs to the prevailing party.";
  const occ = matchTerms(doc);
  assert.ok(occ.length >= 6);
  for (const o of occ) assert.equal(doc.slice(o.startOffset, o.endOffset), o.matchedText);
});

test("repeated phrase occurrences are preserved with distinct stable ids and offsets", () => {
  const occ = hit("data breach ... data breach ... data breach", "CS_TERM_DATA_BREACH");
  assert.equal(occ.length, 3);
  assert.equal(new Set(occ.map((o) => o.occurrenceId)).size, 3);
  assert.equal(new Set(occ.map((o) => o.startOffset)).size, 3);
});

test("results follow document reading order", () => {
  const doc = "First consequential damages. Then binding arbitration. Finally governing law.";
  const occ = matchTerms(doc);
  const starts = occ.map((o) => o.startOffset);
  assert.deepEqual(starts, [...starts].sort((a, b) => a - b));
  // "damages" is its own vocabulary entry, so it overlaps "consequential damages"
  // by design; cross-term overlaps are preserved rather than collapsed.
  assert.deepEqual(occ.map((o) => o.canonicalTerm), ["consequential damages", "damages", "binding arbitration", "governing law"]);
});

test("same-start same-term aliases collapse to the longest phrase", () => {
  // 'royalty-free' and 'royalty-free license' share a start; longest wins.
  const occ = hit("a royalty-free license grant", "CS_TERM_ROYALTY_FREE_LICENSE");
  assert.equal(occ.length, 1);
  assert.equal(occ[0].matchedText, "royalty-free license");
});

test("occurrence identity is content-derived, not array-index based", () => {
  const a = matchTerms("consequential damages")[0];
  const b = matchTerms("consequential damages")[0];
  assert.equal(a.occurrenceId, b.occurrenceId); // stable across runs
  assert.ok(!/^\d+$/.test(a.occurrenceId)); // not a bare index
});

// ── Editorial tests (§21.43–50) ─────────────────────────────────────────────

const FOUNDATIONAL_IDS = [
  "CS_TERM_ENTIRE_AGREEMENT", "CS_TERM_EFFECTIVE_DATE", "CS_TERM_MATERIAL_BREACH", "CS_TERM_AUTOMATIC_RENEWAL",
  "CS_TERM_COMMERCIALLY_REASONABLE_EFFORTS", "CS_TERM_SOLE_DISCRETION", "CS_TERM_INDEMNIFY", "CS_TERM_HOLD_HARMLESS",
  "CS_TERM_LIMITATION_OF_LIABILITY", "CS_TERM_GOVERNING_LAW", "CS_TERM_ASSIGNMENT", "CS_TERM_SEVERABILITY",
  "CS_TERM_FORCE_MAJEURE", "CS_TERM_EARNOUT",
];

test("commercially reasonable efforts uses the approved direct framing", () => {
  const t = reg.find((e) => e.termId === "CS_TERM_COMMERCIALLY_REASONABLE_EFFORTS")!;
  assert.equal(t.plainDefinition, "This sounds like a commitment, but it may not require any specific action.");
});

test("rewritten foundational entries carry practical consequence + guidance, without old dictionary filler", () => {
  const OLD_FILLER = ["manifestation of mutual assent", "word of obligation traditionally used", "The deal itself — what the parties have agreed to"];
  for (const id of FOUNDATIONAL_IDS) {
    const t = reg.find((e) => e.termId === id)!;
    assert.ok(t.whyItMatters.length > 40, `${id} whyItMatters has substance`);
    assert.ok(t.inspectNearby.length > 0, `${id} tells reader what to inspect`);
    for (const filler of OLD_FILLER) {
      for (const f of [t.technicalDefinition, t.plainDefinition, t.whyItMatters]) {
        assert.ok(!f.includes(filler), `${id} still contains old filler: ${filler}`);
      }
    }
  }
});

test("no explanatory copy asserts severity, a fired detector, unenforceability, or gives advice", () => {
  const BANNED_COPY = ["severity", "risk score", "detector", "resonance check", "unenforceable", "we recommend", "you should sue", "guaranteed to win"];
  for (const t of reg) {
    const blob = [t.technicalDefinition, t.plainDefinition, t.whyItMatters, ...t.inspectNearby].join(" ").toLowerCase();
    for (const bad of BANNED_COPY) assert.ok(!blob.includes(bad), `${t.termId} copy contains banned phrase: ${bad}`);
  }
});

// ── Hash tests (§21.51–57) ──────────────────────────────────────────────────

test("new phrases appear in the matching-surface payload; removed terms stay absent", () => {
  const enabled = enabledTermRegistry([...reg]);
  const surfaceCanon = enabled.map((e) => e.canonicalTerm);
  assert.ok(surfaceCanon.includes("consequential damages"));
  assert.ok(surfaceCanon.includes("attorneys' fees and costs"));
  assert.ok(surfaceCanon.includes("material adverse effect"));
  // removed vocabulary from prior work remains gone
  assert.ok(!enabled.some((e) => e.termId === "CS_TERM_SHALL"));
  assert.ok(!enabled.some((e) => e.canonicalTerm === "agreement"));
  const aliasTexts = enabled.flatMap((e) => e.aliases.map((a) => a.text));
  for (const gone of ["shall", "assign", "assigns", "assigned"]) assert.ok(!aliasTexts.includes(gone));
});

test("MD-only candidates are not recognized vocabulary", () => {
  const surface = reg.flatMap((e) => [e.canonicalTerm, ...e.aliases.map((a) => a.text)]);
  for (const cand of ["evergreen", "notice period", "termination rights", "notices and timing"]) {
    assert.ok(!surface.includes(cand), `candidate leaked into vocabulary: ${cand}`);
  }
});

test("repeated hash computation is stable and order-independent", () => {
  const a = hashTermRegistry([...reg]);
  const b = hashTermRegistry([...reg].reverse());
  assert.equal(a.registryHash, hashTermRegistry([...reg]).registryHash);
  assert.equal(a.registryHash, b.registryHash);
  assert.equal(a.registryContentHash, b.registryContentHash);
});

test("an alias change moves registryHash; a definition-only change moves only registryContentHash", () => {
  const base = hashTermRegistry([...reg]);

  const aliasMut = clone(reg);
  const t1 = aliasMut.find((e) => e.termId === "CS_TERM_CONSEQUENTIAL_DAMAGES")!;
  t1.aliases = [{ ...t1.aliases[0], text: t1.aliases[0].text + "x" }, ...t1.aliases.slice(1)];
  assert.notEqual(hashTermRegistry(aliasMut).registryHash, base.registryHash);

  const defMut = clone(reg);
  const t2 = defMut.find((e) => e.termId === "CS_TERM_AS_IS")!;
  t2.plainDefinition = t2.plainDefinition + " (edited)";
  const after = hashTermRegistry(defMut);
  assert.equal(after.registryHash, base.registryHash, "definition edit must not move matching hash");
  assert.notEqual(after.registryContentHash, base.registryContentHash, "definition edit must move content hash");
});
