import assert from "node:assert/strict";
import test from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { matchTerms } from "../../src/craneShoree/matching/matchTerms";
import { runCraneShoreeTermAnalysis } from "../../src/craneShoree/engine/runCraneShoreeTermAnalysis";
import { hashTermRegistry } from "../../src/craneShoree/terms/hashRegistry";
import {
  buildTermHighlights,
  buildTermListItems,
  highlightKind,
} from "../../src/craneShoree/presentation/buildTermHighlights";
import type {
  ContractTermAlias,
  ContractTermEntry,
} from "../../src/craneShoree/terms/types";

const makeEntry = (
  termId: string,
  canonicalTerm: string,
  aliases: ContractTermAlias[],
  matchPriority: number,
): ContractTermEntry => ({
  termId,
  canonicalTerm,
  aliases,
  category: "TERMINATION",
  technicalDefinition: "t",
  plainDefinition: "p",
  whyItMatters: "w",
  inspectNearby: [],
  matchPriority,
  enabled: true,
  version: "1.0.0",
});

// ── Overlap Gauntlet ────────────────────────────────────────────────────────

const NESTED_REGISTRY: ContractTermEntry[] = [
  makeEntry("CS_TERM_RTF", "reverse termination fee", [
    { aliasId: "RTF1", text: "reverse termination fee", matchMode: "EXACT_PHRASE" },
  ], 10),
  makeEntry("CS_TERM_TF", "termination fee", [
    { aliasId: "TF1", text: "termination fee", matchMode: "EXACT_PHRASE" },
  ], 20),
  makeEntry("CS_TERM_T", "termination", [
    { aliasId: "T1", text: "termination", matchMode: "BOUNDARY_TERM" },
  ], 30),
];

test("nested terms all remain in the ledger", () => {
  const occ = matchTerms("A reverse termination fee may apply.", NESTED_REGISTRY);
  assert.deepEqual(occ.map((o) => o.termId), ["CS_TERM_RTF", "CS_TERM_TF", "CS_TERM_T"]);
});

test("same-start longer phrase is ordered first", () => {
  const occ = matchTerms("A reverse termination fee may apply.", NESTED_REGISTRY);
  const tf = occ.find((o) => o.termId === "CS_TERM_TF")!;
  const t = occ.find((o) => o.termId === "CS_TERM_T")!;
  assert.equal(tf.startOffset, t.startOffset); // same start
  assert.ok(tf.endOffset > t.endOffset); // longer
  assert.ok(occ.indexOf(tf) < occ.indexOf(t)); // longer first
});

test("same-term overlapping aliases collapse to one occurrence", () => {
  const registry: ContractTermEntry[] = [
    makeEntry("CS_TERM_HH", "hold harmless", [
      { aliasId: "HH_SPACED", text: "hold harmless", matchMode: "EXACT_PHRASE" },
      { aliasId: "HH_HYPHEN", text: "hold-harmless", matchMode: "EXACT_PHRASE" },
    ], 10),
  ];
  assert.equal(matchTerms("a hold-harmless clause", registry).length, 1);
  assert.equal(matchTerms("a hold harmless clause", registry).length, 1);
});

test("repeated occurrences are preserved with distinct ids", () => {
  const occ = matchTerms("indemnify then indemnify then indemnify").filter(
    (o) => o.termId === "CS_TERM_INDEMNIFY",
  );
  assert.equal(occ.length, 3);
  assert.equal(new Set(occ.map((o) => o.occurrenceId)).size, 3);
  assert.equal(new Set(occ.map((o) => o.startOffset)).size, 3);
});

// ── Reading-order Gauntlet ──────────────────────────────────────────────────

test("results follow document reading order", () => {
  const text = "Earnout first. Then indemnify. Finally the governing law applies.";
  const occ = matchTerms(text);
  const starts = occ.map((o) => o.startOffset);
  const sorted = [...starts].sort((a, b) => a - b);
  assert.deepEqual(starts, sorted);
  assert.deepEqual(
    occ.map((o) => o.canonicalTerm),
    ["earnout", "indemnify", "governing law"],
  );
});

// ── Replay Gauntlet ─────────────────────────────────────────────────────────

const REPLAY_TEXT =
  "This Agreement (Effective Date) requires the Company to indemnify and hold harmless the Buyer. " +
  "A Limitation of Liability, governing law, force majeure, and earnout also apply.";

test("100 identical runs produce identical occurrences, JSON, and hashes", () => {
  const jsons = new Set<string>();
  const outputHashes = new Set<string>();
  const occHashes = new Set<string>();
  for (let i = 0; i < 100; i += 1) {
    const r = runCraneShoreeTermAnalysis(REPLAY_TEXT);
    jsons.add(JSON.stringify(r.occurrences));
    outputHashes.add(r.deterministicOutputHash);
    occHashes.add(r.occurrencesHash);
  }
  assert.equal(jsons.size, 1);
  assert.equal(outputHashes.size, 1);
  assert.equal(occHashes.size, 1);
});

test("registry hash is stable across calls", () => {
  assert.equal(
    hashTermRegistry([]).registryHash === hashTermRegistry([]).registryHash,
    true,
  );
  const r1 = runCraneShoreeTermAnalysis(REPLAY_TEXT);
  const r2 = runCraneShoreeTermAnalysis(REPLAY_TEXT);
  assert.equal(r1.registryHash, r2.registryHash);
});

test("deterministic output excludes any timestamp or random metadata keys", () => {
  const r = runCraneShoreeTermAnalysis(REPLAY_TEXT);
  const collectKeys = (value: unknown, keys: Set<string>): Set<string> => {
    if (Array.isArray(value)) value.forEach((item) => collectKeys(item, keys));
    else if (value && typeof value === "object") {
      for (const key of Object.keys(value as Record<string, unknown>)) {
        keys.add(key.toLowerCase());
        collectKeys((value as Record<string, unknown>)[key], keys);
      }
    }
    return keys;
  };
  const keys = collectKeys(r, new Set<string>());
  // Metadata-key names must never appear (values like "Effective Date" are fine).
  for (const banned of ["timestamp", "createdat", "updatedat", "runid", "random", "uuid", "duration", "date"]) {
    assert.equal(keys.has(banned), false, `result must not contain a "${banned}" key`);
  }
});

// ── Neutrality Gauntlet ─────────────────────────────────────────────────────

test("neutral results carry no severity/risk fields", () => {
  const r = runCraneShoreeTermAnalysis(REPLAY_TEXT);
  const bannedKeys = ["severity", "severity_raw", "riskScore", "confidence", "harm", "remediation", "score"];
  for (const key of bannedKeys) assert.equal(key in r, false);
  for (const occ of r.occurrences) {
    for (const key of bannedKeys) assert.equal(key in occ, false);
  }
});

test("engine requires no contract type", () => {
  // arity is 1 (sourceText); registry is an optional defaulted arg
  assert.equal(runCraneShoreeTermAnalysis.length, 1);
  const r = runCraneShoreeTermAnalysis("The effective date is set.");
  assert.ok(r.occurrenceCount >= 1);
});

// ── Isolation Gauntlet ──────────────────────────────────────────────────────

function collectTsFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return collectTsFiles(path);
    return entry.isFile() && path.endsWith(".ts") ? [path] : [];
  });
}

test("no craneShoree source imports the substantive Contracts engine or Jargonee", () => {
  const root = join(process.cwd(), "src", "craneShoree");
  const files = collectTsFiles(root);
  assert.ok(files.length > 0, "expected craneShoree source files to exist");
  const importSpecifier = /from\s+["']([^"']+)["']/g;
  for (const file of files) {
    const content = readFileSync(file, "utf8");
    let match: RegExpExecArray | null;
    while ((match = importSpecifier.exec(content)) !== null) {
      const spec = match[1];
      assert.equal(/contracts/.test(spec), false, `${file} imports ${spec}`);
      assert.equal(/jargonee/i.test(spec), false, `${file} imports ${spec}`);
    }
    // no substantive-engine identifiers anywhere in the source
    for (const banned of ["runContractLens", "runContractIntegrityPipeline", "ContractFinding"]) {
      assert.equal(content.includes(banned), false, `${file} references ${banned}`);
    }
  }
});

test("matcher contains no hardcoded jargon-style term ids", () => {
  const source = readFileSync(join(process.cwd(), "src", "craneShoree", "matching", "matchTerms.ts"), "utf8");
  assert.equal(/["']term\.[a-z]/.test(source), false);
});

// ── Presentation Gauntlet ───────────────────────────────────────────────────

test("highlight segments reconstruct the source exactly", () => {
  const occ = matchTerms(REPLAY_TEXT);
  const segments = buildTermHighlights(REPLAY_TEXT, occ);
  assert.equal(segments.map((s) => s.text).join(""), REPLAY_TEXT);
});

test("every highlighted segment equals an exact term span, never a sentence", () => {
  const occ = matchTerms(REPLAY_TEXT);
  const segments = buildTermHighlights(REPLAY_TEXT, occ);
  const matchedTexts = new Set(occ.map((o) => o.matchedText));
  for (const segment of segments) {
    if (segment.occurrenceId !== null) assert.ok(matchedTexts.has(segment.text));
  }
});

test("selecting a term classifies its occurrences, exactly one active", () => {
  const text = "indemnify and indemnify";
  const occ = matchTerms(text).filter((o) => o.termId === "CS_TERM_INDEMNIFY");
  assert.equal(occ.length, 2);

  const segments = buildTermHighlights(text, occ);
  const kinds = segments
    .filter((segment) => segment.occurrenceId !== null)
    .map((segment) => highlightKind(segment, "CS_TERM_INDEMNIFY", occ[1].occurrenceId));

  assert.equal(kinds.filter((kind) => kind === "active").length, 1);
  assert.equal(kinds.filter((kind) => kind === "selected").length, 1);
});

test("term list items follow reading order and carry definitions", () => {
  const occ = matchTerms(REPLAY_TEXT);
  const items = buildTermListItems(occ);
  assert.equal(items.length, occ.length);
  const starts = items.map((i) => i.startOffset);
  assert.deepEqual(starts, [...starts].sort((a, b) => a - b));
  const indemnify = items.find((i) => i.termId === "CS_TERM_INDEMNIFY");
  assert.ok(indemnify);
  assert.ok(indemnify!.plainDefinition.length > 0);
  assert.ok(indemnify!.whyItMatters.length > 0);
});
