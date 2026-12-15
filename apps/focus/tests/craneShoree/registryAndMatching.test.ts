import assert from "node:assert/strict";
import test from "node:test";

import {
  normalizeTermRegistry,
  CraneShoreeRegistryError,
} from "../../src/craneShoree/terms/normalizeRegistry";
import { hashTermRegistry } from "../../src/craneShoree/terms/hashRegistry";
import { CRANE_SHOREE_TERM_REGISTRY } from "../../src/craneShoree/terms/registry";
import { matchTerms } from "../../src/craneShoree/matching/matchTerms";
import type {
  ContractTermAlias,
  ContractTermEntry,
} from "../../src/craneShoree/terms/types";

// ── helpers ─────────────────────────────────────────────────────────────────

const makeEntry = (
  termId: string,
  canonicalTerm: string,
  aliases: ContractTermAlias[],
  category: ContractTermEntry["category"] = "CONTRACT_BASICS",
  matchPriority = 100,
  enabled = true,
): ContractTermEntry => ({
  termId,
  canonicalTerm,
  aliases,
  category,
  technicalDefinition: "t",
  plainDefinition: "p",
  whyItMatters: "w",
  inspectNearby: [],
  matchPriority,
  enabled,
  version: "1.0.0",
});

const offsetsOf = (text: string, term: string) => {
  const start = text.indexOf(term);
  return { start, end: start + term.length };
};

// ── Registry Gauntlet ───────────────────────────────────────────────────────

test("seed registry normalizes without collisions", () => {
  assert.ok(CRANE_SHOREE_TERM_REGISTRY.length > 0);
});

test("duplicate termId fails loudly", () => {
  assert.throws(
    () =>
      normalizeTermRegistry([
        makeEntry("CS_TERM_X", "x", [{ aliasId: "A1", text: "x", matchMode: "BOUNDARY_TERM" }]),
        makeEntry("CS_TERM_X", "y", [{ aliasId: "A2", text: "y", matchMode: "BOUNDARY_TERM" }]),
      ]),
    CraneShoreeRegistryError,
  );
});

test("duplicate aliasId fails loudly", () => {
  assert.throws(
    () =>
      normalizeTermRegistry([
        makeEntry("CS_TERM_X", "x", [{ aliasId: "DUP", text: "x", matchMode: "BOUNDARY_TERM" }]),
        makeEntry("CS_TERM_Y", "y", [{ aliasId: "DUP", text: "y", matchMode: "BOUNDARY_TERM" }]),
      ]),
    CraneShoreeRegistryError,
  );
});

test("duplicate alias surface form across entries fails loudly", () => {
  assert.throws(
    () =>
      normalizeTermRegistry([
        makeEntry("CS_TERM_X", "x", [{ aliasId: "A1", text: "shared", matchMode: "BOUNDARY_TERM" }]),
        makeEntry("CS_TERM_Y", "y", [{ aliasId: "A2", text: "Shared", matchMode: "BOUNDARY_TERM" }]),
      ]),
    CraneShoreeRegistryError,
  );
});

test("entry with no aliases fails loudly", () => {
  assert.throws(
    () => normalizeTermRegistry([makeEntry("CS_TERM_X", "x", [])]),
    CraneShoreeRegistryError,
  );
});

test("empty alias text fails loudly", () => {
  assert.throws(
    () => normalizeTermRegistry([makeEntry("CS_TERM_X", "x", [{ aliasId: "A1", text: "   ", matchMode: "BOUNDARY_TERM" }])]),
    CraneShoreeRegistryError,
  );
});

test("invalid category fails loudly", () => {
  const bad = makeEntry("CS_TERM_X", "x", [{ aliasId: "A1", text: "x", matchMode: "BOUNDARY_TERM" }]);
  // @ts-expect-error deliberately invalid category for the runtime guard
  bad.category = "NOT_A_CATEGORY";
  assert.throws(() => normalizeTermRegistry([bad]), CraneShoreeRegistryError);
});

test("unsupported match mode fails loudly", () => {
  const alias = { aliasId: "A1", text: "x", matchMode: "REGEX" } as unknown as ContractTermAlias;
  assert.throws(
    () => normalizeTermRegistry([makeEntry("CS_TERM_X", "x", [alias])]),
    CraneShoreeRegistryError,
  );
});

test("registry order does not affect the registry hash", () => {
  const a = makeEntry("CS_TERM_A", "a", [{ aliasId: "AA", text: "alpha", matchMode: "BOUNDARY_TERM" }], "CONTRACT_BASICS", 5);
  const b = makeEntry("CS_TERM_B", "b", [{ aliasId: "BB", text: "bravo", matchMode: "BOUNDARY_TERM" }], "CONTRACT_BASICS", 9);
  assert.equal(hashTermRegistry([a, b]).registryHash, hashTermRegistry([b, a]).registryHash);
});

test("disabled terms do not match", () => {
  const entries = [
    makeEntry("CS_TERM_ON", "on", [{ aliasId: "ON1", text: "widget", matchMode: "BOUNDARY_TERM" }], "CONTRACT_BASICS", 10, true),
    makeEntry("CS_TERM_OFF", "off", [{ aliasId: "OFF1", text: "gadget", matchMode: "BOUNDARY_TERM" }], "CONTRACT_BASICS", 20, false),
  ];
  const occ = matchTerms("a widget and a gadget", entries);
  assert.deepEqual(occ.map((o) => o.termId), ["CS_TERM_ON"]);
});

// ── Boundary / Phrase Gauntlet (using the seed registry) ────────────────────

test("single-word term matches standalone", () => {
  const occ = matchTerms("The Company shall indemnify the Buyer.");
  const indemnify = occ.filter((o) => o.termId === "CS_TERM_INDEMNIFY");
  assert.equal(indemnify.length, 1);
  const { start, end } = offsetsOf("The Company shall indemnify the Buyer.", "indemnify");
  assert.equal(indemnify[0].startOffset, start);
  assert.equal(indemnify[0].endOffset, end);
});

test("single-word alias does not match inside a larger word", () => {
  const occ = matchTerms("Any reassignment or reassignments here.");
  assert.equal(occ.filter((o) => o.termId === "CS_TERM_ASSIGNMENT").length, 0);
});

test("assignment matches as a standalone word", () => {
  const occ = matchTerms("No assignment is permitted.");
  assert.equal(occ.filter((o) => o.termId === "CS_TERM_ASSIGNMENT").length, 1);
});

test("multi-word phrase matches", () => {
  const text = "This Limitation of Liability section caps damages.";
  const occ = matchTerms(text);
  const lol = occ.filter((o) => o.termId === "CS_TERM_LIMITATION_OF_LIABILITY");
  assert.equal(lol.length, 1);
  assert.equal(lol[0].matchedText, "Limitation of Liability");
});

test("matching is case-insensitive and preserves source casing", () => {
  for (const spelling of ["indemnify", "Indemnify", "INDEMNIFY"]) {
    const occ = matchTerms(`They ${spelling} us.`);
    const hit = occ.filter((o) => o.termId === "CS_TERM_INDEMNIFY");
    assert.equal(hit.length, 1);
    assert.equal(hit[0].matchedText, spelling); // original casing preserved
  }
});

test("punctuation adjacency does not shift offsets", () => {
  const text = "(indemnify), and more.";
  const occ = matchTerms(text);
  const hit = occ.find((o) => o.termId === "CS_TERM_INDEMNIFY");
  assert.ok(hit);
  assert.equal(hit!.matchedText, "indemnify");
  assert.equal(text.slice(hit!.startOffset, hit!.endOffset), "indemnify");
});

test("explicit plural alias matches", () => {
  const occ = matchTerms("Two assignments were signed.");
  const hit = occ.filter((o) => o.termId === "CS_TERM_ASSIGNMENT");
  assert.equal(hit.length, 1);
  assert.equal(hit[0].matchedText, "assignments");
});

// ── Approved vocabulary edits (registry-only) ───────────────────────────────

test("bare 'agreement' is no longer a registry term; 'entire agreement' is", () => {
  const occ = matchTerms("This Agreement is the entire agreement.");
  assert.equal(occ.some((o) => o.canonicalTerm === "agreement"), false);
  const ea = occ.filter((o) => o.termId === "CS_TERM_ENTIRE_AGREEMENT");
  assert.equal(ea.length, 1);
  assert.equal(ea[0].matchedText, "entire agreement");
});

test("'shall' is not recognized on its own", () => {
  const occ = matchTerms("The Company shall pay the fees.");
  // Bare "shall" remains outside the vocabulary. The supplied phrase
  // "Company shall" is a registered term, and it is the only thing that
  // matches here.
  assert.equal(occ.some((o) => o.canonicalTerm === "shall"), false);
  assert.equal(occ.some((o) => o.matchedText.toLowerCase() === "shall"), false);
  assert.deepEqual(occ.map((o) => o.canonicalTerm), ["Company shall"]);
});

test("assignment keeps noun forms but drops the bare verb forms", () => {
  assert.equal(
    matchTerms("No assignment is permitted.").filter((o) => o.termId === "CS_TERM_ASSIGNMENT").length,
    1,
  );
  assert.equal(
    matchTerms("They assign the rights and it is assigned today.").filter(
      (o) => o.termId === "CS_TERM_ASSIGNMENT",
    ).length,
    0,
  );
  assert.equal(
    matchTerms("Binding on successors and assigns.").filter((o) => o.termId === "CS_TERM_ASSIGNMENT").length,
    0,
  );
});

test("automatic renewal recognizes verb and hyphen drafting forms", () => {
  const cases: ReadonlyArray<readonly [string, string]> = [
    ["It will automatically renew each year.", "automatically renew"],
    ["The term automatically renews.", "automatically renews"],
    ["It was automatically renewed.", "automatically renewed"],
    ["This will auto-renew.", "auto-renew"],
    ["An auto-renewal applies.", "auto-renewal"],
    ["An automatic renewal applies.", "automatic renewal"],
  ];
  for (const [text, form] of cases) {
    const occ = matchTerms(text).filter((o) => o.termId === "CS_TERM_AUTOMATIC_RENEWAL");
    assert.equal(occ.length, 1, `expected one automatic-renewal match in: ${text}`);
    assert.equal(occ[0].matchedText, form);
  }
});

test("earnout remains an active M&A entry", () => {
  const occ = matchTerms("The earnout is payable post-closing.").filter(
    (o) => o.termId === "CS_TERM_EARNOUT",
  );
  assert.equal(occ.length, 1);
  assert.equal(occ[0].category, "MERGERS_AND_TRANSACTIONS");
});

test("hyphenated and non-hyphenated earnout variants both match", () => {
  const text = "an earn-out and an earnout";
  const occ = matchTerms(text).filter((o) => o.termId === "CS_TERM_EARNOUT");
  assert.equal(occ.length, 2);
  assert.deepEqual(
    occ.map((o) => o.matchedText),
    ["earn-out", "earnout"],
  );
});

test("multiple spaces inside a phrase still match", () => {
  const text = "the limitation  of   liability clause";
  const occ = matchTerms(text).filter((o) => o.termId === "CS_TERM_LIMITATION_OF_LIABILITY");
  assert.equal(occ.length, 1);
  assert.equal(text.slice(occ[0].startOffset, occ[0].endOffset), "limitation  of   liability");
});

test("phrase split across a line break still matches with exact offsets", () => {
  const text = "the limitation of\nliability clause";
  const occ = matchTerms(text).filter((o) => o.termId === "CS_TERM_LIMITATION_OF_LIABILITY");
  assert.equal(occ.length, 1);
  assert.equal(text.slice(occ[0].startOffset, occ[0].endOffset), "limitation of\nliability");
});

test("CRLF input keeps exact original offsets", () => {
  const text = "governing law\r\nand governing law";
  const occ = matchTerms(text).filter((o) => o.termId === "CS_TERM_GOVERNING_LAW");
  assert.equal(occ.length, 2);
  for (const o of occ) assert.equal(text.slice(o.startOffset, o.endOffset), o.matchedText);
});

test("unicode curly quotes do not corrupt offsets", () => {
  const text = "“Earnout” applies here.";
  const occ = matchTerms(text).filter((o) => o.termId === "CS_TERM_EARNOUT");
  assert.equal(occ.length, 1);
  assert.equal(occ[0].matchedText, "Earnout");
  assert.equal(text.slice(occ[0].startOffset, occ[0].endOffset), "Earnout");
});

test("every occurrence satisfies the exact-slice invariant", () => {
  const text =
    "This Agreement has an Effective Date. The Company shall indemnify and hold harmless the Buyer. " +
    "The Limitation of Liability, governing law, severability, force majeure, automatic renewal, " +
    "commercially reasonable efforts, sole discretion, material breach, assignment, and earnout apply.";
  const occ = matchTerms(text);
  assert.ok(occ.length > 0);
  for (const o of occ) assert.equal(text.slice(o.startOffset, o.endOffset), o.matchedText);
});
