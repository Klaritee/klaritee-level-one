import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { runCraneShoreeTermAnalysis } from "../../src/craneShoree/engine/runCraneShoreeTermAnalysis";
import { buildTermGroups } from "../../src/craneShoree/presentation/buildTermHighlights";
import {
  buildTermIndex,
  compareOccurrencesWithinTerm,
  compareTermOrder,
} from "../../src/craneShoree/presentation/termOrder";
import { CRANE_SHOREE_TERM_REGISTRY } from "../../src/craneShoree/terms/registry";
import type { ContractTermOccurrence } from "../../src/craneShoree/terms/types";

// The authoritative term order now lives in presentation/termOrder.ts and is shared by
// buildTermGroups() and the MCP term index. These tests prove the extraction changed nothing.

const fixture = readFileSync(join(process.cwd(), "tests/fixtures/contracts/saas-msa.txt"), "utf8");
const aliasTexts = CRANE_SHOREE_TERM_REGISTRY.flatMap((entry) => entry.aliases.map((alias) => alias.text));

// Inputs built from the real fixture and the real registry. Together they recognize every enabled
// term and include many terms that first appear at the same offset.
const corpus: ReadonlyArray<readonly [string, string]> = [
  ["fixture", fixture],
  ["every alias, registry order", aliasTexts.join(". ")],
  ["every alias, reverse order", [...aliasTexts].reverse().join(". ")],
  ["every alias, no sentence breaks", aliasTexts.join(" ")],
  ["every canonical term", CRANE_SHOREE_TERM_REGISTRY.map((entry) => entry.canonicalTerm).join(" and ")],
];

// Frozen copy of buildTermGroups() ordering exactly as it stood before the extraction. It is the
// parity oracle for this test file only and is not used by any product code.
function preExtractionGroupOrder(occurrences: readonly ContractTermOccurrence[]) {
  const withinGroup = (a: ContractTermOccurrence, b: ContractTermOccurrence): number =>
    a.startOffset - b.startOffset || b.endOffset - a.endOffset || a.occurrenceId.localeCompare(b.occurrenceId);
  const byTermId = new Map<string, ContractTermOccurrence[]>();
  for (const occurrence of occurrences) {
    const bucket = byTermId.get(occurrence.termId);
    if (bucket) bucket.push(occurrence);
    else byTermId.set(occurrence.termId, [occurrence]);
  }
  const groups = [...byTermId.entries()].map(([termId, bucket]) => {
    const sorted = [...bucket].sort(withinGroup);
    return {
      termId,
      canonicalTerm: sorted[0].canonicalTerm,
      category: sorted[0].category,
      occurrenceCount: sorted.length,
      firstStartOffset: sorted[0].startOffset,
      occurrenceIds: sorted.map((occurrence) => occurrence.occurrenceId),
    };
  });
  return groups.sort(
    (a, b) =>
      a.firstStartOffset - b.firstStartOffset ||
      a.canonicalTerm.localeCompare(b.canonicalTerm) ||
      a.termId.localeCompare(b.termId),
  );
}

const indexFields = (group: {
  termId: string;
  canonicalTerm: string;
  category: string;
  occurrenceCount: number;
  firstStartOffset: number;
}) => ({
  termId: group.termId,
  canonicalTerm: group.canonicalTerm,
  category: group.category,
  occurrenceCount: group.occurrenceCount,
  firstStartOffset: group.firstStartOffset,
});

for (const [name, text] of corpus) {
  test(`buildTermGroups keeps the pre-extraction group order and occurrence order: ${name}`, () => {
    const occurrences = runCraneShoreeTermAnalysis(text).occurrences;
    const groups = buildTermGroups(occurrences);
    const expected = preExtractionGroupOrder(occurrences);
    assert.ok(groups.length > 0);
    assert.deepEqual(
      groups.map((group) => ({
        ...indexFields(group),
        occurrenceIds: group.occurrences.map((occurrence) => occurrence.occurrenceId),
      })),
      expected,
    );
  });

  test(`buildTermIndex equals the buildTermGroups projection, field for field and in order: ${name}`, () => {
    const occurrences = runCraneShoreeTermAnalysis(text).occurrences;
    assert.deepEqual(buildTermIndex(occurrences), buildTermGroups(occurrences).map(indexFields));
  });
}

test("the corpus exercises the canonicalTerm tie-break on real data", () => {
  let ties = 0;
  for (const [, text] of corpus) {
    const groups = buildTermGroups(runCraneShoreeTermAnalysis(text).occurrences);
    for (let index = 1; index < groups.length; index += 1) {
      if (groups[index].firstStartOffset === groups[index - 1].firstStartOffset) ties += 1;
    }
  }
  assert.ok(ties > 0, "at least one pair of terms first appears at the same offset");
});

test("the term index covers every occurrence once and does not change the ledger", () => {
  const occurrences = runCraneShoreeTermAnalysis(fixture).occurrences;
  const before = JSON.stringify(occurrences);
  const index = buildTermIndex(occurrences);
  assert.equal(JSON.stringify(occurrences), before);
  assert.equal(
    index.reduce((total, entry) => total + entry.occurrenceCount, 0),
    occurrences.length,
  );
  assert.equal(new Set(index.map((entry) => entry.termId)).size, index.length);
});

test("the term index does not depend on ledger order", () => {
  const occurrences = runCraneShoreeTermAnalysis(fixture).occurrences;
  const expected = buildTermIndex(occurrences);
  assert.deepEqual(buildTermIndex([...occurrences].reverse()), expected);
  const interleaved = [
    ...occurrences.filter((_, index) => index % 2 === 1),
    ...occurrences.filter((_, index) => index % 2 === 0),
  ];
  assert.deepEqual(buildTermIndex(interleaved), expected);
});

// The registry never yields two different terms with the same first offset and the same canonical
// term, so the final termId tie-break and the within-term tie-breaks are proven on minimal
// occurrence records built here. These records are test inputs only.
function occurrence(overrides: Partial<ContractTermOccurrence>): ContractTermOccurrence {
  return {
    occurrenceId: "occ-0",
    termId: "TERM_A",
    canonicalTerm: "term",
    matchedText: "term",
    category: "CONTRACT_BASICS",
    startOffset: 0,
    endOffset: 4,
    aliasId: "ALIAS_A",
    matchPriority: 1,
    ...overrides,
  };
}

test("terms order by firstStartOffset, then canonicalTerm, then termId", () => {
  const ledger = [
    occurrence({ occurrenceId: "o1", termId: "TERM_C", canonicalTerm: "same", startOffset: 5, endOffset: 9 }),
    occurrence({ occurrenceId: "o2", termId: "TERM_B", canonicalTerm: "same", startOffset: 5, endOffset: 9 }),
    occurrence({ occurrenceId: "o3", termId: "TERM_A", canonicalTerm: "zeta", startOffset: 5, endOffset: 9 }),
    occurrence({ occurrenceId: "o4", termId: "TERM_D", canonicalTerm: "alpha", startOffset: 5, endOffset: 9 }),
    occurrence({ occurrenceId: "o5", termId: "TERM_E", canonicalTerm: "zzz", startOffset: 1, endOffset: 3 }),
  ];
  const expectedOrder = ["TERM_E", "TERM_D", "TERM_B", "TERM_C", "TERM_A"];
  assert.deepEqual(buildTermIndex(ledger).map((entry) => entry.termId), expectedOrder);
  assert.deepEqual(buildTermGroups(ledger).map((group) => group.termId), expectedOrder);
  assert.deepEqual(preExtractionGroupOrder(ledger).map((group) => group.termId), expectedOrder);
});

test("a term's first occurrence is the earliest start, then the longest span, then the lowest occurrenceId", () => {
  const ledger = [
    occurrence({ occurrenceId: "o9", startOffset: 10, endOffset: 14, canonicalTerm: "late" }),
    occurrence({ occurrenceId: "o3", startOffset: 2, endOffset: 6, canonicalTerm: "short" }),
    occurrence({ occurrenceId: "o4", startOffset: 2, endOffset: 9, canonicalTerm: "long" }),
    occurrence({ occurrenceId: "o2", startOffset: 2, endOffset: 9, canonicalTerm: "long-lower-id" }),
  ];
  const [entry] = buildTermIndex(ledger);
  assert.equal(entry.canonicalTerm, "long-lower-id");
  assert.equal(entry.firstStartOffset, 2);
  assert.equal(entry.occurrenceCount, 4);
  const [group] = buildTermGroups(ledger);
  assert.deepEqual(indexFields(group), entry);
  assert.deepEqual(
    group.occurrences.map((item) => item.occurrenceId),
    ["o2", "o4", "o3", "o9"],
  );
});

test("the shared comparators are the ones buildTermGroups applies", () => {
  const occurrences = runCraneShoreeTermAnalysis(fixture).occurrences;
  const groups = buildTermGroups(occurrences);
  for (let index = 1; index < groups.length; index += 1) {
    assert.ok(compareTermOrder(groups[index - 1], groups[index]) < 0);
  }
  for (const group of groups) {
    for (let index = 1; index < group.occurrences.length; index += 1) {
      assert.ok(compareOccurrencesWithinTerm(group.occurrences[index - 1], group.occurrences[index]) < 0);
    }
  }
});
