import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { canonicalJson, hashCanonical } from "../../src/craneShoree/proof/canonicalHash";
import { CONTRACT_TERM_CATEGORY_METADATA } from "../../src/craneShoree/terms/categories";
import { CRANE_SHOREE_TERM_REGISTRY } from "../../src/craneShoree/terms/registry";
import { CURSOR_VERSION, decodeCursor, encodeCursor } from "../analysis/cursor";
import { buildStoredAnalysis, type StoredAnalysis } from "../analysis/projectAnalysis";
import { computePageHash, computeQueryHash, measurePayload, queryAnalysis } from "../analysis/queryAnalysis";
import { JSON_RPC_ENVELOPE_RESERVE_BYTES, enforceResponseCeiling } from "../createFocusMcpServer";
import {
  DEFAULT_PAGE_ITEMS,
  MAX_PAGE_ITEMS,
  PAGE_HARD_BYTES,
  PAGE_TARGET_BYTES,
  RESPONSE_HARD_BYTES,
  SCHEMA_VERSION,
} from "../schemas";
import { TOOL_ERROR_MESSAGES } from "../toolErrors";
import { readFixtureText } from "./helpers/fixtureDocuments";
import {
  analyzeText,
  connect,
  engineProjection,
  errorOf,
  fetchAllPages,
  queryPage,
  textOf,
  type Connection,
  type QueryPageOutput,
} from "./helpers/mcpHarness";

/**
 * focus_query_analysis: pagination (C), targeted retrieval (D), proof behavior (F), cursor
 * validation, byte ceilings and the oversized-item and oversized-response refusals.
 */

let fixture: string;
let connection: Connection;
let analysisId: string;
let receipts: Record<string, string>;
let stored: StoredAnalysis;
let api: ReturnType<typeof engineProjection>;

before(async () => {
  fixture = readFixtureText();
  connection = await connect();
  const overview = await analyzeText(connection, fixture);
  analysisId = overview.analysisId as string;
  receipts = overview.receipts as Record<string, string>;
  stored = buildStoredAnalysis(fixture);
  api = engineProjection(fixture);
});

after(async () => {
  await connection.close();
});

const occurrenceKey = (item: Record<string, unknown>) => item.occurrenceId as string;

function assertPageInvariants(page: QueryPageOutput): void {
  assert.equal(page.schemaVersion, SCHEMA_VERSION);
  assert.equal(page.analysisId, analysisId);
  assert.deepEqual(page.receipts, receipts, "every page carries the complete-analysis receipts");
  assert.equal(page.page.itemCount, page.items.length);
  assert.equal(page.page.hasMore, page.page.nextCursor !== undefined);
  // payloadBytes is the canonical UTF-8 size of the structured page without payloadBytes itself.
  const { payloadBytes, ...pageFields } = page.page;
  assert.equal(payloadBytes, Buffer.byteLength(canonicalJson({ ...page, page: pageFields }), "utf8"));
  if (page.items.length > 1) assert.ok(payloadBytes <= PAGE_TARGET_BYTES, `payload ${payloadBytes}`);
  assert.ok(payloadBytes <= PAGE_HARD_BYTES);
  assert.equal(
    page.page.pageHash,
    computePageHash({
      analysisId: page.analysisId,
      view: page.view as "term_index",
      filters: page.query.filters,
      startIndex: page.page.startIndex,
      itemCount: page.page.itemCount,
      totalMatchingItems: page.page.totalMatchingItems,
      items: page.items as never,
      nextCursor: page.page.nextCursor,
    }),
  );
}

describe("pagination (C)", () => {
  for (const [view, extra] of [
    ["term_index", {}],
    ["occurrences", {}],
    ["occurrences", { maxItems: MAX_PAGE_ITEMS }],
    ["term_index", { maxItems: 7 }],
  ] as const) {
    it(`${view} ${JSON.stringify(extra)}: pages stay under the ceilings, cursors advance, nothing is repeated or skipped`, async () => {
      const pages = await fetchAllPages(connection, { analysisId, view, ...extra });
      const expectedTotal = view === "occurrences" ? api.occurrences.length : api.groups.length;
      let expectedStart = 0;
      for (const page of pages) {
        assertPageInvariants(page);
        assert.equal(page.page.startIndex, expectedStart, "cursor advances to the next unseen item");
        assert.equal(page.page.totalMatchingItems, expectedTotal);
        assert.ok(page.items.length >= 1);
        assert.ok(page.items.length <= ((extra as { maxItems?: number }).maxItems ?? DEFAULT_PAGE_ITEMS));
        expectedStart += page.items.length;
        const response = await connection.call("focus_query_analysis", {
          analysisId,
          view,
          ...extra,
          ...(page.page.startIndex === 0 ? {} : { cursor: pages[pages.indexOf(page) - 1].page.nextCursor }),
        });
        assert.ok(Buffer.byteLength(JSON.stringify(response), "utf8") + JSON_RPC_ENVELOPE_RESERVE_BYTES <= RESPONSE_HARD_BYTES);
      }
      assert.equal(expectedStart, expectedTotal);
      const last = pages[pages.length - 1];
      assert.equal(last.page.hasMore, false);
      assert.equal("nextCursor" in last.page, false, "the final page omits nextCursor");
      const items = pages.flatMap((page) => page.items);
      const keys = items.map((item) => (view === "occurrences" ? occurrenceKey(item) : (item.termId as string)));
      assert.equal(new Set(keys).size, keys.length, "no item is repeated");
      const expectedKeys =
        view === "occurrences"
          ? api.occurrences.map((occurrence) => occurrence.occurrenceId as string)
          : api.groups.map((group) => group.termId);
      assert.deepEqual(keys, expectedKeys, "no item is skipped and the order is authoritative");
    });
  }

  it("pages by bytes, not only by count: term_details pages hold fewer items than requested when definitions are long", async () => {
    const termIds = api.groups.slice(0, 20).map((group) => group.termId);
    const pages = await fetchAllPages(connection, { analysisId, view: "term_details", termIds, maxItems: 1 });
    assert.equal(pages.length, 20);
    const occurrencePage = await queryPage(connection, { analysisId, view: "occurrences", maxItems: MAX_PAGE_ITEMS });
    assert.ok(occurrencePage.page.itemCount < MAX_PAGE_ITEMS, "the byte target stops the page before maxItems");
    assert.ok(occurrencePage.page.payloadBytes <= PAGE_TARGET_BYTES);
    const withNext = await queryPage(connection, {
      analysisId,
      view: "occurrences",
      maxItems: MAX_PAGE_ITEMS,
      cursor: occurrencePage.page.nextCursor,
    });
    // Adding the next item would have crossed the target.
    const oneMore = queryAnalysis(stored, { analysisId, view: "occurrences", maxItems: occurrencePage.page.itemCount + 1 }, {
      targetBytes: Number.MAX_SAFE_INTEGER,
      hardBytes: Number.MAX_SAFE_INTEGER,
    });
    assert.ok(oneMore.ok);
    assert.ok(measurePayload(oneMore.page) > PAGE_TARGET_BYTES);
    assert.equal(withNext.page.startIndex, occurrencePage.page.itemCount);
  });

  it("produces identical pages, page hashes and cursors for identical inputs", async () => {
    const first = await fetchAllPages(connection, { analysisId, view: "occurrences", maxItems: 40 });
    const second = await fetchAllPages(connection, { analysisId, view: "occurrences", maxItems: 40 });
    assert.equal(JSON.stringify(second), JSON.stringify(first));
    const other = await connect();
    try {
      await analyzeText(other, fixture);
      const third = await fetchAllPages(other, { analysisId, view: "occurrences", maxItems: 40 });
      assert.equal(JSON.stringify(third), JSON.stringify(first), "a separate connection produces the same pages");
    } finally {
      await other.close();
    }
  });

  it("lets maxItems change between pages without breaking the cursor", async () => {
    const first = await queryPage(connection, { analysisId, view: "term_index", maxItems: 10 });
    const second = await queryPage(connection, { analysisId, view: "term_index", maxItems: 3, cursor: first.page.nextCursor });
    assert.equal(second.page.startIndex, 10);
    assert.equal(second.items.length, 3);
    assert.deepEqual(second.items[0].termId, api.groups[10].termId);
  });

  it("rejects an old cursor when the filters or the view change", async () => {
    const first = await queryPage(connection, { analysisId, view: "occurrences", maxItems: 5 });
    const cursor = first.page.nextCursor;
    for (const altered of [
      { view: "term_index" },
      { view: "occurrences", categories: ["CONFIDENTIALITY"] },
      { view: "occurrences", offsetStart: 0 },
      { view: "occurrences", termIds: [api.groups[0].termId] },
    ]) {
      const error = errorOf(await connection.call("focus_query_analysis", { analysisId, ...altered, cursor }));
      assert.deepEqual(error, { code: "CURSOR_QUERY_MISMATCH", message: TOOL_ERROR_MESSAGES.CURSOR_QUERY_MISMATCH });
    }
  });

  it("fails safely on malformed, tampered, foreign, unsupported and out-of-range cursors", async () => {
    const first = await queryPage(connection, { analysisId, view: "occurrences", maxItems: 5 });
    const cursor = first.page.nextCursor as string;
    const decoded = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")) as Record<string, unknown>;
    const reencode = (value: Record<string, unknown>) => Buffer.from(canonicalJson(value), "utf8").toString("base64url");
    const withChecksum = (value: Record<string, unknown>) => {
      const { checksum: _drop, ...body } = value;
      void _drop;
      return reencode({ ...body, checksum: hashCanonical(body) });
    };
    const cases: [string, string][] = [
      ["x", "CURSOR_MALFORMED"],
      ["!!!", "CURSOR_MALFORMED"],
      [`${cursor}=`, "CURSOR_MALFORMED"],
      [Buffer.from("not json").toString("base64url"), "CURSOR_MALFORMED"],
      [Buffer.from("[]").toString("base64url"), "CURSOR_MALFORMED"],
      [reencode({ ...decoded, next: (decoded.next as number) + 1 }), "CURSOR_MALFORMED"],
      [Buffer.from(JSON.stringify(decoded, null, 1)).toString("base64url"), "CURSOR_MALFORMED"],
      [withChecksum({ ...decoded, extra: 1 }), "CURSOR_MALFORMED"],
      [withChecksum({ ...decoded, v: CURSOR_VERSION + 1 }), "CURSOR_VERSION_UNSUPPORTED"],
      [withChecksum({ ...decoded, analysisId: `fa1_${"0".repeat(64)}` }), "CURSOR_ANALYSIS_MISMATCH"],
      [withChecksum({ ...decoded, next: 0 }), "CURSOR_OUT_OF_RANGE"],
      [withChecksum({ ...decoded, next: api.occurrences.length }), "CURSOR_OUT_OF_RANGE"],
      [withChecksum({ ...decoded, next: -1 }), "CURSOR_OUT_OF_RANGE"],
    ];
    for (const [bad, code] of cases) {
      const result = await connection.call("focus_query_analysis", { analysisId, view: "occurrences", maxItems: 5, cursor: bad });
      assert.equal(errorOf(result).code, code, bad.slice(0, 40));
      // Cursors of one to three characters occur by chance in any text, so only real-length cursors are checked.
      if (bad.length > 16) assert.equal(JSON.stringify(result).includes(bad), false, "a refusal never echoes the cursor");
    }
  });

  it("encodes cursors deterministically and holds no contract content", () => {
    const state = { analysisId, view: "occurrences" as const, queryHash: "a".repeat(64), next: 5 };
    assert.equal(encodeCursor(state), encodeCursor(state));
    const payload = JSON.parse(Buffer.from(encodeCursor(state), "base64url").toString("utf8")) as Record<string, unknown>;
    assert.deepEqual(Object.keys(payload).sort(), ["analysisId", "checksum", "next", "queryHash", "v", "view"]);
    assert.deepEqual(decodeCursor(encodeCursor(state), { ...state, totalMatchingItems: 6 }), { ok: true, next: 5 });
    for (const page of [api.occurrences.slice(0, 3)]) {
      for (const occurrence of page) {
        assert.equal(encodeCursor(state).includes(occurrence.matchedText as string), false);
      }
    }
  });

  it("returns an empty, final page when nothing matches", async () => {
    const page = await queryPage(connection, { analysisId, view: "occurrences", offsetStart: 0, offsetEnd: 0 });
    assertPageInvariants(page);
    assert.deepEqual(page.items, []);
    assert.equal(page.page.totalMatchingItems, 0);
    assert.equal(page.page.hasMore, false);
    assert.ok(textOf(await connection.call("focus_query_analysis", { analysisId, view: "occurrences", offsetStart: 0, offsetEnd: 0 })).includes("No items match."));
  });
});

describe("targeted retrieval (D)", () => {
  it("filters occurrences by termIds, preserving engine order", async () => {
    const termIds = [api.groups[3].termId, api.groups[0].termId];
    const pages = await fetchAllPages(connection, { analysisId, view: "occurrences", termIds });
    const expected = api.occurrences.filter((occurrence) => termIds.includes(occurrence.termId as string));
    assert.deepEqual(pages.flatMap((page) => page.items), expected);
    assert.deepEqual(pages[0].query.filters, { termIds: [...termIds].sort() });
  });

  it("filters term_index and occurrences by category", async () => {
    const categories = ["CONFIDENTIALITY", "INDEMNIFICATION"];
    const terms = (await fetchAllPages(connection, { analysisId, view: "term_index", categories })).flatMap((page) => page.items);
    assert.deepEqual(
      terms.map((item) => item.termId),
      api.groups.filter((group) => categories.includes(group.category as string)).map((group) => group.termId),
    );
    const occurrences = (await fetchAllPages(connection, { analysisId, view: "occurrences", categories })).flatMap((page) => page.items);
    assert.deepEqual(occurrences, api.occurrences.filter((occurrence) => categories.includes(occurrence.category as string)));
    assert.ok(occurrences.length > 0);
  });

  it("filters occurrences by offset range: startOffset >= offsetStart and endOffset <= offsetEnd", async () => {
    for (const [offsetStart, offsetEnd] of [
      [1000, 2000],
      [0, 50],
      [fixture.length - 500, fixture.length],
    ]) {
      const items = (await fetchAllPages(connection, { analysisId, view: "occurrences", offsetStart, offsetEnd })).flatMap(
        (page) => page.items,
      );
      const expected = api.occurrences.filter(
        (occurrence) => (occurrence.startOffset as number) >= offsetStart && (occurrence.endOffset as number) <= offsetEnd,
      );
      assert.deepEqual(items, expected);
    }
    const onlyStart = (await fetchAllPages(connection, { analysisId, view: "occurrences", offsetStart: 30000 })).flatMap((page) => page.items);
    assert.deepEqual(onlyStart, api.occurrences.filter((occurrence) => (occurrence.startOffset as number) >= 30000));
    const onlyEnd = (await fetchAllPages(connection, { analysisId, view: "occurrences", offsetEnd: 400 })).flatMap((page) => page.items);
    assert.deepEqual(onlyEnd, api.occurrences.filter((occurrence) => (occurrence.endOffset as number) <= 400));
  });

  it("combines termIds, categories and an offset range", async () => {
    const termIds = api.groups.slice(0, 10).map((group) => group.termId);
    const categories = [...new Set(api.groups.slice(0, 10).map((group) => group.category as string))].slice(0, 2);
    const args = { analysisId, view: "occurrences", termIds, categories, offsetStart: 0, offsetEnd: 20000 };
    const items = (await fetchAllPages(connection, args)).flatMap((page) => page.items);
    const expected = api.occurrences.filter(
      (occurrence) =>
        termIds.includes(occurrence.termId as string) &&
        categories.includes(occurrence.category as string) &&
        (occurrence.endOffset as number) <= 20000,
    );
    assert.deepEqual(items, expected);
    assert.ok(items.length > 0);
  });

  it("returns term_details once per term with the registry's definitions, in term-index order", async () => {
    const termIds = [api.groups[5].termId, api.groups[1].termId, api.groups[2].termId];
    const items = (await fetchAllPages(connection, { analysisId, view: "term_details", termIds })).flatMap((page) => page.items);
    const byId = new Map(CRANE_SHOREE_TERM_REGISTRY.map((entry) => [entry.termId, entry]));
    const expected = [api.groups[1], api.groups[2], api.groups[5]].map((group) => {
      const entry = byId.get(group.termId);
      assert.ok(entry);
      return {
        termId: group.termId,
        canonicalTerm: group.canonicalTerm,
        category: group.category,
        technicalDefinition: entry.technicalDefinition,
        plainDefinition: entry.plainDefinition,
        whyItMatters: entry.whyItMatters,
        inspectNearby: [...entry.inspectNearby],
        occurrenceCount: group.occurrenceCount,
        firstStartOffset: group.firstStartOffset,
      };
    });
    assert.deepEqual(items, expected);
  });

  it("refuses unknown term ids, more than 20 term ids, and term_details without term ids", async () => {
    const unknown = errorOf(
      await connection.call("focus_query_analysis", { analysisId, view: "occurrences", termIds: ["no-such-term"] }),
    );
    assert.deepEqual(unknown, { code: "INVALID_TERM_ID", message: TOOL_ERROR_MESSAGES.INVALID_TERM_ID });
    const twentyOne = api.groups.slice(0, 21).map((group) => group.termId);
    for (const view of ["term_details", "term_index", "occurrences"]) {
      assert.equal(errorOf(await connection.call("focus_query_analysis", { analysisId, view, termIds: twentyOne })).code, "TOO_MANY_TERM_IDS");
    }
    const twenty = await queryPage(connection, { analysisId, view: "term_details", termIds: twentyOne.slice(0, 20), maxItems: 100 });
    assert.equal(twenty.page.totalMatchingItems, 20);
    const duplicates = await queryPage(connection, { analysisId, view: "term_index", termIds: [...twentyOne.slice(0, 20), twentyOne[0]] });
    assert.equal(duplicates.page.totalMatchingItems, 20, "duplicates are removed before the maximum is applied");
    assert.equal(errorOf(await connection.call("focus_query_analysis", { analysisId, view: "term_details" })).code, "TERM_IDS_REQUIRED");
  });

  it("refuses filters a view does not support instead of ignoring them", async () => {
    for (const args of [
      { view: "term_index", offsetStart: 0 },
      { view: "term_index", offsetEnd: 10 },
      { view: "term_details", termIds: [api.groups[0].termId], categories: ["CONFIDENTIALITY"] },
      { view: "term_details", termIds: [api.groups[0].termId], offsetStart: 0 },
    ]) {
      assert.equal(errorOf(await connection.call("focus_query_analysis", { analysisId, ...args })).code, "FILTER_NOT_SUPPORTED_FOR_VIEW");
    }
  });

  it("refuses unordered, negative, fractional and non-numeric offsets, unknown categories and bad maxItems", async () => {
    assert.equal(
      errorOf(await connection.call("focus_query_analysis", { analysisId, view: "occurrences", offsetStart: 10, offsetEnd: 9 })).code,
      "INVALID_OFFSET_RANGE",
    );
    for (const args of [
      { view: "occurrences", offsetStart: -1 },
      { view: "occurrences", offsetStart: 1.5 },
      { view: "occurrences", offsetEnd: "10" },
      { view: "occurrences", categories: ["NOT_A_CATEGORY"] },
      { view: "occurrences", maxItems: 0 },
      { view: "occurrences", maxItems: MAX_PAGE_ITEMS + 1 },
      { view: "occurrences", unknownFilter: true },
      { view: "everything" },
    ]) {
      const outcome = await connection.client
        .callTool({ name: "focus_query_analysis", arguments: { analysisId, ...args } })
        .catch((error: unknown) => ({ thrown: error }));
      assert.ok("thrown" in outcome || (outcome as { isError?: boolean }).isError === true, JSON.stringify(args));
    }
  });

  it("orders normalized categories by registry order", async () => {
    const reversed = [...CONTRACT_TERM_CATEGORY_METADATA].reverse().map((entry) => entry.id);
    const requested = [...reversed.slice(0, 20), reversed[0]];
    const page = await queryPage(connection, { analysisId, view: "term_index", categories: requested });
    assert.deepEqual(
      page.query.filters.categories,
      CONTRACT_TERM_CATEGORY_METADATA.map((entry) => entry.id).filter((id) => requested.includes(id)),
    );
  });
});

describe("proof behavior (F)", () => {
  it("queryHash is the hash of the normalized query and changes with the filters", async () => {
    const a = await queryPage(connection, { analysisId, view: "occurrences", termIds: [api.groups[1].termId, api.groups[0].termId] });
    const b = await queryPage(connection, { analysisId, view: "occurrences", termIds: [api.groups[0].termId, api.groups[1].termId, api.groups[0].termId] });
    assert.equal(a.query.queryHash, b.query.queryHash, "equivalent filters normalize to the same query");
    assert.equal(a.query.queryHash, computeQueryHash(analysisId, "occurrences", a.query.filters as never));
    assert.equal(
      a.query.queryHash,
      hashCanonical({ schemaVersion: SCHEMA_VERSION, analysisId, view: "occurrences", filters: a.query.filters }),
    );
    const c = await queryPage(connection, { analysisId, view: "occurrences", termIds: [api.groups[0].termId] });
    const d = await queryPage(connection, { analysisId, view: "term_index", termIds: [api.groups[0].termId, api.groups[1].termId] });
    assert.notEqual(c.query.queryHash, a.query.queryHash);
    assert.notEqual(d.query.queryHash, a.query.queryHash);
  });

  it("identical pages have identical pageHash, and different page content has a different pageHash", async () => {
    const first = await queryPage(connection, { analysisId, view: "occurrences", maxItems: 10 });
    const again = await queryPage(connection, { analysisId, view: "occurrences", maxItems: 10 });
    assert.equal(again.page.pageHash, first.page.pageHash);
    const shorter = await queryPage(connection, { analysisId, view: "occurrences", maxItems: 9 });
    const next = await queryPage(connection, { analysisId, view: "occurrences", maxItems: 10, cursor: first.page.nextCursor });
    assert.notEqual(shorter.page.pageHash, first.page.pageHash);
    assert.notEqual(next.page.pageHash, first.page.pageHash);
    const tampered = { ...first, items: [{ ...first.items[0], matchedText: "altered" }, ...first.items.slice(1)] };
    assert.notEqual(
      computePageHash({
        analysisId,
        view: "occurrences",
        filters: tampered.query.filters,
        startIndex: tampered.page.startIndex,
        itemCount: tampered.page.itemCount,
        totalMatchingItems: tampered.page.totalMatchingItems,
        items: tampered.items as never,
        nextCursor: tampered.page.nextCursor,
      }),
      first.page.pageHash,
    );
  });

  it("a changed source produces a different analysisId, so old cursors do not apply to it", async () => {
    const page = await queryPage(connection, { analysisId, view: "occurrences", maxItems: 5 });
    const edited = await analyzeText(connection, fixture.replace("indemnif", "xndemnif"));
    assert.notEqual(edited.analysisId, analysisId);
    const result = await connection.call("focus_query_analysis", {
      analysisId: edited.analysisId,
      view: "occurrences",
      maxItems: 5,
      cursor: page.page.nextCursor,
    });
    assert.equal(errorOf(result).code, "CURSOR_ANALYSIS_MISMATCH");
    await connection.call("focus_release_analysis", { analysisId: edited.analysisId });
  });

  it("renders a concise text block with the analysis, view, page evidence and the next call", async () => {
    const result = await connection.call("focus_query_analysis", { analysisId, view: "occurrences", maxItems: 5 });
    const page = result.structuredContent as unknown as QueryPageOutput;
    const text = textOf(result);
    assert.ok(text.includes(analysisId));
    assert.ok(text.includes("View occurrences."));
    assert.ok(text.includes(page.page.pageHash));
    for (const item of page.items) assert.ok(text.includes(item.occurrenceId as string));
    assert.ok(text.includes(`"cursor":"${page.page.nextCursor}"`));
    assert.equal(text.includes(JSON.stringify(page.items)), false, "no duplicate JSON of the items");
  });
});

describe("oversized items and responses", () => {
  it("returns a single item larger than the target alone, and refuses one larger than the hard ceiling", () => {
    const alone = queryAnalysis(stored, { analysisId: stored.analysisId, view: "term_details", termIds: [stored.termIndex[0].termId, stored.termIndex[1].termId] }, {
      targetBytes: 100,
      hardBytes: PAGE_HARD_BYTES,
    });
    assert.ok(alone.ok);
    assert.equal(alone.page.items.length, 1, "an item above the target is returned alone");
    assert.equal(alone.page.page.hasMore, true);
    const refused = queryAnalysis(stored, { analysisId: stored.analysisId, view: "term_details", termIds: [stored.termIndex[0].termId] }, {
      targetBytes: 100,
      hardBytes: 200,
    });
    assert.deepEqual(refused, { ok: false, error: { code: "ITEM_TOO_LARGE", message: TOOL_ERROR_MESSAGES.ITEM_TOO_LARGE } });
  });

  it("no single item in the fixture comes near the hard page ceiling", () => {
    for (const item of stored.termIndex) {
      const result = queryAnalysis(stored, { analysisId: stored.analysisId, view: "term_details", termIds: [item.termId] });
      assert.ok(result.ok);
      assert.ok(result.page.page.payloadBytes < PAGE_TARGET_BYTES);
    }
  });

  it("refuses a result that could break the complete-response ceiling", () => {
    const small = { content: [{ type: "text" as const, text: "x" }], structuredContent: { a: 1 } };
    assert.deepEqual(enforceResponseCeiling(small), small);
    const large = { content: [{ type: "text" as const, text: "x".repeat(RESPONSE_HARD_BYTES) }] };
    const refused = enforceResponseCeiling(large);
    assert.deepEqual(errorOf(refused), {
      code: "RESPONSE_TOO_LARGE",
      message: TOOL_ERROR_MESSAGES.RESPONSE_TOO_LARGE,
    });
  });
});
