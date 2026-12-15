import assert from "node:assert/strict";
import test from "node:test";

import { matchTerms } from "../../src/craneShoree/matching/matchTerms";
import {
  buildTermGroups,
  buildTermHighlights,
  highlightKind,
  occurrenceCountLabel,
} from "../../src/craneShoree/presentation/buildTermHighlights";


// ── Grouping ────────────────────────────────────────────────────────────────

test("one visible row per termId; repeated occurrences collapse into one group", () => {
  const text = "indemnify then indemnify and an agreement plus indemnify";
  const occ = matchTerms(text);
  const groups = buildTermGroups(occ);
  const termIds = groups.map((g) => g.termId);
  assert.equal(new Set(termIds).size, termIds.length); // one row per termId
  const indemnify = groups.find((g) => g.termId === "CS_TERM_INDEMNIFY")!;
  assert.equal(indemnify.occurrenceCount, 3);
  assert.equal(indemnify.occurrences.length, 3);
});

test("occurrence count copy is singular for one and plural otherwise", () => {
  assert.equal(occurrenceCountLabel(1), "1 occurrence");
  assert.equal(occurrenceCountLabel(7), "7 occurrences");
  assert.equal(occurrenceCountLabel(0), "0 occurrences");
});

test("groups are ordered by first appearance, not by count or category", () => {
  // governing law appears first (once); indemnify appears later (three times).
  const text = "The governing law applies. Later the parties indemnify, indemnify, and indemnify.";
  const groups = buildTermGroups(matchTerms(text));
  assert.equal(groups[0].termId, "CS_TERM_GOVERNING_LAW");
  const starts = groups.map((g) => g.firstStartOffset);
  assert.deepEqual(starts, [...starts].sort((a, b) => a - b));
  // higher count did not jump to the front
  const indemnify = groups.find((g) => g.termId === "CS_TERM_INDEMNIFY")!;
  assert.ok(groups.indexOf(indemnify) > 0);
});

test("firstStartOffset is the minimum occurrence start; within-group order ascends", () => {
  const text = "indemnify ... indemnify ... indemnify";
  const group = buildTermGroups(matchTerms(text)).find((g) => g.termId === "CS_TERM_INDEMNIFY")!;
  const starts = group.occurrences.map((o) => o.startOffset);
  assert.equal(group.firstStartOffset, Math.min(...starts));
  assert.deepEqual(starts, [...starts].sort((a, b) => a - b));
});

test("grouping preserves the full occurrence ledger without mutation", () => {
  const text = "indemnify and indemnify and agreement and earnout and earnout";
  const occ = matchTerms(text);
  const before = occ.map((o) => o.occurrenceId).sort();
  const groups = buildTermGroups(occ);
  const flattened = groups.flatMap((g) => g.occurrences.map((o) => o.occurrenceId)).sort();
  assert.deepEqual(flattened, before); // every occurrence preserved exactly once
  assert.equal(occ.length, groups.reduce((sum, g) => sum + g.occurrenceCount, 0));
});

test("groups carry registry definitions joined by termId", () => {
  const group = buildTermGroups(matchTerms("indemnify")).find((g) => g.termId === "CS_TERM_INDEMNIFY")!;
  assert.ok(group.plainDefinition.length > 0);
  assert.ok(group.whyItMatters.length > 0);
});

// ── Selection / highlight classification ────────────────────────────────────

test("first occurrence of a group is the initial active target", () => {
  const group = buildTermGroups(matchTerms("indemnify x indemnify x indemnify")).find(
    (g) => g.termId === "CS_TERM_INDEMNIFY",
  )!;
  assert.equal(group.occurrences[0].startOffset, group.firstStartOffset);
});

test("selected-term occurrences highlight; exactly one is active; other terms recognized", () => {
  const text = "indemnify and indemnify and an earnout";
  const occ = matchTerms(text);
  const segments = buildTermHighlights(text, occ).filter((s) => s.occurrenceId !== null);
  const indemnify = occ.filter((o) => o.termId === "CS_TERM_INDEMNIFY");
  const activeId = indemnify[0].occurrenceId;

  const kinds = segments.map((s) => ({
    termId: s.termId,
    kind: highlightKind(s, "CS_TERM_INDEMNIFY", activeId),
  }));

  assert.equal(kinds.filter((k) => k.kind === "active").length, 1);
  // both indemnify occurrences belong to the selected term (one active + one selected)
  const indemnifyKinds = kinds.filter((k) => k.termId === "CS_TERM_INDEMNIFY").map((k) => k.kind);
  assert.equal(indemnifyKinds.filter((k) => k === "active").length, 1);
  assert.equal(indemnifyKinds.filter((k) => k === "selected").length, 1);
  // the earnout occurrence is a different term -> recognized, never selected/active
  const earnoutKinds = kinds.filter((k) => k.termId === "CS_TERM_EARNOUT").map((k) => k.kind);
  assert.ok(earnoutKinds.length > 0);
  assert.ok(earnoutKinds.every((k) => k === "recognized"));
});

test("with no term selected, recognized terms are neither selected nor active", () => {
  const text = "indemnify and agreement";
  const segments = buildTermHighlights(text, matchTerms(text)).filter((s) => s.occurrenceId !== null);
  for (const segment of segments) {
    assert.equal(highlightKind(segment, null, null), "recognized");
  }
});

test("navigation identity is occurrence-based and unique within a group", () => {
  const group = buildTermGroups(matchTerms("indemnify a indemnify b indemnify")).find(
    (g) => g.termId === "CS_TERM_INDEMNIFY",
  )!;
  const ids = group.occurrences.map((o) => o.occurrenceId);
  assert.equal(new Set(ids).size, ids.length);
});
