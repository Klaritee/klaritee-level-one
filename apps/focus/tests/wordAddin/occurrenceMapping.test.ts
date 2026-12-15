import test from "node:test";
import assert from "node:assert/strict";

import { runCraneShoreeTermAnalysis } from "../../src/craneShoree/engine/runCraneShoreeTermAnalysis";
import {
  buildOccurrenceMappingPlan,
  findMatchIndices,
  findOccurrenceAtOffset,
  indexAddressesByOccurrenceId,
  planBatchRepaint,
  resolveSelectionOffset,
} from "../../src/wordAddin/mapOccurrencesToWord";

/**
 * Stand-in for Word's Body.search: every non-overlapping, case-insensitive
 * match in document order. The mapping layer's ordinals are indices into
 * exactly this list, so resolving through it proves the addressing.
 */
function wordSearch(documentText: string, key: string): string[] {
  return findMatchIndices(documentText, key).map((index) =>
    documentText.slice(index, index + key.length),
  );
}

function resolveThroughWord(
  documentText: string,
  plan: ReturnType<typeof buildOccurrenceMappingPlan>,
  occurrenceId: string,
): { text: string; startOffset: number } | null {
  const address = indexAddressesByOccurrenceId(plan).get(occurrenceId);
  if (!address) return null;

  const indices = findMatchIndices(documentText, address.searchKey);
  const startOffset = indices[address.ordinal];
  if (startOffset === undefined) return null;

  return {
    text: documentText.slice(startOffset, startOffset + address.searchKey.length),
    startOffset,
  };
}

test("findMatchIndices returns non-overlapping matches in document order", () => {
  assert.deepEqual(findMatchIndices("aaaa", "aa"), [0, 2]);
  assert.deepEqual(findMatchIndices("abcabc", "abc"), [0, 3]);
  assert.deepEqual(findMatchIndices("no match here", "zzz"), []);
  assert.deepEqual(findMatchIndices("anything", ""), []);
});

test("findMatchIndices folds case the way Word search does", () => {
  assert.deepEqual(findMatchIndices("Indemnify and indemnify", "indemnify"), [0, 14]);
  assert.deepEqual(findMatchIndices("INDEMNIFY", "indemnify"), [0]);
});

test("every occurrence of a repeated phrase gets its own ordinal", () => {
  const documentText =
    "The Provider shall indemnify the Client. " +
    "The Client shall indemnify the Provider. " +
    "Each party shall indemnify the other.";

  const occurrences = [0, 1, 2].map((n) => {
    const starts = findMatchIndices(documentText, "indemnify");
    return {
      occurrenceId: `occ-${n}`,
      matchedText: "indemnify",
      startOffset: starts[n],
      endOffset: starts[n] + "indemnify".length,
    };
  });

  const plan = buildOccurrenceMappingPlan(documentText, occurrences);

  // One search for three occurrences of the same phrase.
  assert.deepEqual(plan.searchKeys, ["indemnify"]);
  assert.equal(plan.expectedMatchCounts["indemnify"], 3);
  assert.deepEqual(plan.unmappedOccurrenceIds, []);

  assert.deepEqual(
    plan.addresses.map((address) => address.ordinal),
    [0, 1, 2],
  );

  // Resolving through the Word stand-in lands on the right span each time —
  // this is the behaviour the old items[0] approach could not produce.
  for (const [index, occurrence] of occurrences.entries()) {
    const resolved = resolveThroughWord(documentText, plan, `occ-${index}`);
    assert.equal(resolved?.startOffset, occurrence.startOffset);
    assert.equal(resolved?.text, "indemnify");
  }
});

test("occurrences whose offsets do not read as the matched text are reported unmapped", () => {
  const documentText = "The Provider shall indemnify the Client.";

  const plan = buildOccurrenceMappingPlan(documentText, [
    {
      occurrenceId: "wrong-offset",
      matchedText: "indemnify",
      startOffset: 0,
      endOffset: 9,
    },
    {
      occurrenceId: "past-end",
      matchedText: "indemnify",
      startOffset: documentText.length - 2,
      endOffset: documentText.length + 7,
    },
    {
      occurrenceId: "inverted",
      matchedText: "indemnify",
      startOffset: 20,
      endOffset: 10,
    },
  ]);

  assert.deepEqual(plan.addresses, []);
  assert.deepEqual(
    [...plan.unmappedOccurrenceIds].sort(),
    ["inverted", "past-end", "wrong-offset"],
  );
});

test("text Word cannot search for is reported unmapped rather than guessed at", () => {
  const documentText = `a paragraph\rbreak and a caret ^ here and ${"x".repeat(300)}`;

  const plan = buildOccurrenceMappingPlan(documentText, [
    {
      occurrenceId: "crosses-paragraph",
      matchedText: "paragraph\rbreak",
      startOffset: documentText.indexOf("paragraph\rbreak"),
      endOffset: documentText.indexOf("paragraph\rbreak") + "paragraph\rbreak".length,
    },
    {
      occurrenceId: "contains-caret",
      matchedText: "caret ^ here",
      startOffset: documentText.indexOf("caret ^ here"),
      endOffset: documentText.indexOf("caret ^ here") + "caret ^ here".length,
    },
    {
      occurrenceId: "too-long",
      matchedText: "x".repeat(300),
      startOffset: documentText.indexOf("x".repeat(300)),
      endOffset: documentText.indexOf("x".repeat(300)) + 300,
    },
  ]);

  assert.deepEqual(plan.addresses, []);
  assert.deepEqual(
    [...plan.unmappedOccurrenceIds].sort(),
    ["contains-caret", "crosses-paragraph", "too-long"],
  );
});

test("case variants of one term share a single Word search", () => {
  const documentText = "Indemnify, indemnify, and INDEMNIFY again.";
  const starts = findMatchIndices(documentText, "indemnify");

  const plan = buildOccurrenceMappingPlan(
    documentText,
    starts.map((start, index) => ({
      occurrenceId: `occ-${index}`,
      matchedText: documentText.slice(start, start + "indemnify".length),
      startOffset: start,
      endOffset: start + "indemnify".length,
    })),
  );

  assert.equal(plan.searchKeys.length, 1);
  assert.equal(plan.addresses.length, 3);
  assert.deepEqual(
    plan.addresses.map((address) => address.ordinal),
    [0, 1, 2],
  );
});

test("the real engine ledger maps onto Word searches without loss", () => {
  const documentText = [
    "MASTER SERVICES AGREEMENT",
    "The Provider shall indemnify and hold harmless the Client from any claim.",
    "The Client shall indemnify the Provider for its own negligence.",
    "Liability is limited to the fees paid. Liability is capped in all cases.",
    "This agreement is governed by the laws of Delaware and may be terminated for convenience.",
  ].join("\n");

  const result = runCraneShoreeTermAnalysis(documentText);

  assert.ok(result.occurrences.length > 0, "engine produced no occurrences");
  assert.equal(result.sourceText, documentText);

  const plan = buildOccurrenceMappingPlan(result.sourceText, result.occurrences);

  assert.deepEqual(
    plan.unmappedOccurrenceIds,
    [],
    "every engine occurrence should be addressable in Word",
  );
  assert.equal(plan.addresses.length, result.occurrences.length);

  // One search per unique matched phrase, never one per occurrence.
  assert.ok(
    plan.searchKeys.length <= result.occurrences.length,
    "search count must not exceed occurrence count",
  );

  // Each address resolves back to the exact span the engine recorded.
  for (const occurrence of result.occurrences) {
    const resolved = resolveThroughWord(
      documentText,
      plan,
      occurrence.occurrenceId,
    );

    assert.equal(
      resolved?.startOffset,
      occurrence.startOffset,
      `occurrence ${occurrence.occurrenceId} (${occurrence.matchedText}) resolved to the wrong span`,
    );
  }

  // Word's own match count must agree with the plan, or the caller drops the key.
  for (const key of plan.searchKeys) {
    assert.equal(
      wordSearch(documentText, key).length,
      plan.expectedMatchCounts[key],
    );
  }
});

test("distinct occurrences never collide on one address", () => {
  const documentText = [
    "The Provider shall indemnify the Client.",
    "The Client shall indemnify the Provider.",
    "Liability is limited. Liability is capped. Liability is excluded.",
  ].join("\n");

  const result = runCraneShoreeTermAnalysis(documentText);
  const plan = buildOccurrenceMappingPlan(result.sourceText, result.occurrences);

  const seen = new Set<string>();

  for (const address of plan.addresses) {
    const identity = `${address.searchKey}#${address.ordinal}`;
    assert.equal(seen.has(identity), false, `two occurrences share ${identity}`);
    seen.add(identity);
  }

  assert.equal(seen.size, plan.addresses.length);
});


// ── Document -> panel: a caret offset resolves to an occurrence ─────────────
//
// A single mouse click leaves a collapsed caret. The pane asks Word for the
// text from the start of the body to that caret; its length is the offset.
// These cover that translation and the lookup it feeds.

test("an exact prefix resolves to its own length", () => {
  const sourceText = "The Provider shall indemnify the Client.";

  assert.equal(resolveSelectionOffset(sourceText, ""), 0);
  assert.equal(resolveSelectionOffset(sourceText, "The Provider shall "), 19);
  assert.equal(resolveSelectionOffset(sourceText, sourceText), sourceText.length);
});

test("a prefix that drifted re-anchors on the text before the caret", () => {
  // Word normalised a paragraph mark differently than Body.text did, so the
  // prefix is no longer a literal prefix — every later offset would be wrong
  // if its raw length were trusted.
  const sourceText = "Section One\nThe Provider shall indemnify the Client fully.";
  const caretAt = sourceText.indexOf("indemnify");

  const drifted = "Section One\r\nThe Provider shall ";
  assert.notEqual(
    drifted.length,
    caretAt,
    "the raw prefix length must actually be wrong for this to prove anything",
  );

  assert.equal(resolveSelectionOffset(sourceText, drifted), caretAt);
});

test("a prefix that cannot be placed declines rather than guessing", () => {
  assert.equal(
    resolveSelectionOffset("The Provider shall indemnify.", "nothing like this text at all"),
    null,
  );
});

test("a caret resolves to the occurrence it sits in, not the first match", () => {
  const documentText =
    "The Provider shall indemnify the Client. " +
    "The Client shall indemnify the Provider. " +
    "Each party shall indemnify the other.";

  const result = runCraneShoreeTermAnalysis(documentText);
  const starts = findMatchIndices(documentText, "indemnify");
  const plan = buildOccurrenceMappingPlan(result.sourceText, result.occurrences);
  const addressById = indexAddressesByOccurrenceId(plan);

  for (const [ordinal, start] of starts.entries()) {
    // Click in the middle of the nth "indemnify".
    const prefix = documentText.slice(0, start + 4);
    const offset = resolveSelectionOffset(documentText, prefix);
    assert.ok(offset !== null);

    const occurrence = findOccurrenceAtOffset(result.occurrences, offset);
    assert.ok(occurrence, `no occurrence found for click ${ordinal + 1}`);
    assert.equal(occurrence.matchedText.toLowerCase(), "indemnify");
    assert.equal(
      occurrence.startOffset,
      start,
      `click ${ordinal + 1} resolved to the wrong occurrence`,
    );
    assert.equal(
      addressById.get(occurrence.occurrenceId)?.ordinal,
      ordinal,
      `click ${ordinal + 1} must address ordinal ${ordinal}`,
    );
  }
});

test("a term repeated 235 times resolves each click to its own position", () => {
  const sentence = "The Parent shall indemnify the Client. ";
  const documentText = sentence.repeat(235);

  const starts = findMatchIndices(documentText, "Parent");
  assert.equal(starts.length, 235);

  const occurrences = starts.map((start, index) => ({
    occurrenceId: `parent-${String(index).padStart(3, "0")}`,
    termId: "parent",
    matchedText: "Parent",
    startOffset: start,
    endOffset: start + "Parent".length,
  }));

  const plan = buildOccurrenceMappingPlan(documentText, occurrences);
  const addressById = indexAddressesByOccurrenceId(plan);

  // 235 occurrences, one Word search.
  assert.deepEqual(plan.searchKeys, ["Parent"]);
  assert.equal(plan.addresses.length, 235);

  // Clicking the 1st, 27th and 235th must land on 1 of 235, 27 of 235, 235 of 235.
  for (const position of [1, 27, 235]) {
    const start = starts[position - 1];
    const offset = resolveSelectionOffset(documentText, documentText.slice(0, start + 2));
    assert.ok(offset !== null);

    const occurrence = findOccurrenceAtOffset(occurrences, offset);
    assert.ok(occurrence, `click ${position} found nothing`);

    const index = occurrences.findIndex(
      (candidate) => candidate.occurrenceId === occurrence.occurrenceId,
    );

    assert.equal(index + 1, position, `click ${position} opened ${index + 1} of 235`);
    assert.equal(addressById.get(occurrence.occurrenceId)?.ordinal, position - 1);
  }
});

// ── Reviewed: repainting a whole group in one batch ─────────────────────────

test("reviewing a 235-occurrence term costs one search, not 235", () => {
  const documentText = "The Parent shall indemnify the Client. ".repeat(235);
  const starts = findMatchIndices(documentText, "Parent");

  const occurrences = starts.map((start, index) => ({
    occurrenceId: `parent-${index}`,
    matchedText: "Parent",
    startOffset: start,
    endOffset: start + "Parent".length,
  }));

  const plan = buildOccurrenceMappingPlan(documentText, occurrences);
  const batch = planBatchRepaint(
    plan,
    occurrences.map((occurrence) => occurrence.occurrenceId),
  );

  assert.equal(batch.addresses.length, 235, "every occurrence must be repainted");
  assert.deepEqual(
    batch.searchKeys,
    ["Parent"],
    "235 occurrences of one term must collapse to a single search",
  );
});

test("a batch covers every occurrence of the reviewed term and nothing else", () => {
  const documentText = [
    "The Provider shall indemnify the Client.",
    "The Client shall indemnify the Provider.",
    "Liability is limited. Liability is capped.",
  ].join("\n");

  const result = runCraneShoreeTermAnalysis(documentText);
  const plan = buildOccurrenceMappingPlan(result.sourceText, result.occurrences);

  const groupTermId = result.occurrences[0].termId;
  const groupOccurrenceIds = result.occurrences
    .filter((occurrence) => occurrence.termId === groupTermId)
    .map((occurrence) => occurrence.occurrenceId);

  const batch = planBatchRepaint(plan, groupOccurrenceIds);

  assert.equal(batch.addresses.length, groupOccurrenceIds.length);

  for (const address of batch.addresses) {
    assert.ok(
      groupOccurrenceIds.includes(address.occurrenceId),
      "a batch must not touch an occurrence outside the reviewed term",
    );
  }

  // Unreviewing repaints exactly the same set, so the two directions are
  // symmetrical and cannot drift apart.
  assert.deepEqual(
    planBatchRepaint(plan, groupOccurrenceIds).addresses.map((a) => a.occurrenceId),
    batch.addresses.map((a) => a.occurrenceId),
  );
});

test("a batch skips occurrences that were never addressable", () => {
  const documentText = "The Provider shall indemnify the Client.";

  const plan = buildOccurrenceMappingPlan(documentText, [
    {
      occurrenceId: "mapped",
      matchedText: "indemnify",
      startOffset: documentText.indexOf("indemnify"),
      endOffset: documentText.indexOf("indemnify") + 9,
    },
  ]);

  const batch = planBatchRepaint(plan, ["mapped", "never-mapped"]);

  assert.deepEqual(
    batch.addresses.map((address) => address.occurrenceId),
    ["mapped"],
  );
  assert.deepEqual(batch.searchKeys, ["indemnify"]);
});
