"use client";

// Word add-in task pane.
//
// Office.js is loaded at runtime from the Microsoft CDN — it is not an npm
// package. @types/office-js provides the TypeScript declarations.
//
// Auth: the task pane runs in Word's embedded WebView2, which does not share
// cookies with the user's browser. It posts to /api/analyze/contract on the
// server that served it. Without Clerk (the local default) that needs no
// session; with Clerk configured, the request needs the WebView2 session.
//
// Occurrence addressing lives in src/wordAddin/mapOccurrencesToWord.ts. Word
// has no "range at character offset" primitive, so engine offsets are turned
// into (searchKey, ordinal) addresses into Body.search results.
//
// All Word writing goes through two functions — paintOccurrences for a set and
// setActiveOccurrence for the single active span — so there is one place that
// resolves ranges and one place that flushes them. Every interaction costs a
// fixed number of context.sync() round trips, independent of how many
// occurrences the document contains.

import { useCallback, useEffect, useRef, useState } from "react";

import type { ContractTermGroup } from "@/src/craneShoree/presentation/buildTermHighlights";
import type { ContractTermOccurrence } from "@/src/craneShoree/terms/types";
import {
  buildOccurrenceMappingPlan,
  findOccurrenceAtOffset,
  indexAddressesByOccurrenceId,
  planBatchRepaint,
  resolveSelectionOffset,
  type OccurrenceAddress,
  type OccurrenceMappingPlan,
} from "@/src/wordAddin/mapOccurrencesToWord";

// The web panel marks a recognized term with a hairline rule and a 5.5% ink
// wash that composites to about #F2F2F2 — the rule carries the signal, the
// wash is barely there. Word's highlighter is a fixed palette rather than free
// RGB, and its lightest grey, Gray25, is far heavier than that, so a recognized
// term takes the rule alone and leaves the fill to the active one.
const RECOGNIZED_UNDERLINE = "Single";
const NO_UNDERLINE = "None";
const ACTIVE_HIGHLIGHT = "#38BDF8";

/** What a span looked like before Klaritee touched it, so it can be handed back. */
type SpanFormatting = {
  highlightColor: string | null;
  underline: string;
};

const RECOGNIZED_FORMATTING: SpanFormatting = {
  highlightColor: null,
  underline: RECOGNIZED_UNDERLINE,
};

const ACTIVE_FORMATTING: SpanFormatting = {
  highlightColor: ACTIVE_HIGHLIGHT,
  underline: RECOGNIZED_UNDERLINE,
};

const SEARCH_OPTIONS: Word.SearchOptions | object = {
  matchCase: false,
  matchWildcards: false,
};

// Word raises DocumentSelectionChanged on every caret move, so coalesce bursts
// rather than answering each one.
const SELECTION_DEBOUNCE_MS = 200;
// A programmatic select() raises the same event. Skipping the echo saves a
// round trip; correctness does not depend on the window, because resolving it
// would land on the occurrence that is already active and no-op.
const SELECTION_ECHO_MS = 500;

type PaintMode = "recognized" | "restore";

type SearchedRanges = Map<string, Word.Range[]>;

/**
 * Queue one Body.search per key and resolve them all in a single sync, then
 * hand back only the keys whose match count agrees with the analyzed text. A
 * key that disagrees means the document no longer corresponds to what was
 * analyzed, so its ordinals cannot be trusted and it is dropped entirely.
 *
 * Each range's existing highlight rides along on the same sync so the original
 * formatting can be restored later without a further round trip.
 *
 * Word invalidates range proxies when a Word.run ends, so ranges cannot be
 * cached between interactions — every entry point re-resolves the keys it
 * needs, but only the keys it needs.
 */
async function searchRanges(
  context: Word.RequestContext,
  keys: readonly string[],
  expectedMatchCounts: Readonly<Record<string, number>>,
): Promise<SearchedRanges> {
  const pending = keys.map((key) => {
    const results = context.document.body.search(key, SEARCH_OPTIONS);
    results.load("items/font/highlightColor,items/font/underline");
    return { key, results };
  });

  await context.sync();

  const ranges: SearchedRanges = new Map();

  for (const { key, results } of pending) {
    if (results.items.length !== expectedMatchCounts[key]) continue;
    ranges.set(key, results.items);
  }

  return ranges;
}

function resolveRange(
  ranges: SearchedRanges,
  address: OccurrenceAddress | undefined,
): Word.Range | null {
  if (!address) return null;
  return ranges.get(address.searchKey)?.[address.ordinal] ?? null;
}

/**
 * Write both properties on every transition, so recognized, active and
 * restored are whole states rather than partial edits that could stack — an
 * active span that later becomes recognized must lose its fill, not keep it
 * under a rule.
 *
 * Word clears a highlight when highlightColor is set to null, which
 * @types/office-js does not model: it types the property as string.
 */
function writeFormatting(range: Word.Range, formatting: SpanFormatting): void {
  const font = range.font as unknown as {
    highlightColor: string | null;
    underline: string;
  };

  font.highlightColor =
    formatting.highlightColor && formatting.highlightColor.length > 0
      ? formatting.highlightColor
      : null;
  font.underline = formatting.underline || NO_UNDERLINE;
}

/** Word reports "no highlight" inconsistently across builds. */
function readFormatting(range: Word.Range): SpanFormatting {
  const font = range.font as unknown as {
    highlightColor: string | null;
    underline: string;
  };

  return {
    highlightColor:
      font.highlightColor && font.highlightColor.length > 0
        ? font.highlightColor
        : null,
    underline: font.underline || NO_UNDERLINE,
  };
}

function DetailSection({ title, body }: { title: string; body: string }) {
  if (!body) return null;

  return (
    <section style={{ marginTop: 10 }}>
      <h3
        style={{
          margin: "0 0 3px",
          fontSize: 10,
          fontWeight: 800,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "#9b948a",
        }}
      >
        {title}
      </h3>
      <p style={{ margin: 0, fontSize: 12, lineHeight: 1.55, color: "#3f3b36" }}>
        {body}
      </p>
    </section>
  );
}

export default function WordAddinPage() {
  const [isOfficeReady, setIsOfficeReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [highlighting, setHighlighting] = useState(false);
  const [groups, setGroups] = useState<ContractTermGroup[]>([]);
  const [expandedTermId, setExpandedTermId] = useState<string | null>(null);
  const [activeOccurrenceId, setActiveOccurrenceId] = useState<string | null>(null);
  const [occurrenceIndexByTermId, setOccurrenceIndexByTermId] = useState<
    Record<string, number>
  >({});
  const [reviewedTermIds, setReviewedTermIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [unmappedCount, setUnmappedCount] = useState(0);
  const [isStale, setIsStale] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // One stable UUID per logical run. Cleared after a successful response so
  // that the next run generates a fresh key. Kept on failure so a retry is
  // not double-charged.
  const idempotencyKeyRef = useRef<string | null>(null);
  // Rebuilt only when a run completes; every later interaction reuses it.
  const planRef = useRef<OccurrenceMappingPlan | null>(null);
  const occurrencesRef = useRef<readonly ContractTermOccurrence[]>([]);
  const sourceTextRef = useRef("");
  // What each span's highlight was before Klaritee painted it, so reviewing a
  // term and New Run both restore the reader's own formatting.
  const originalFormattingRef = useRef(new Map<string, SpanFormatting>());
  const activeOccurrenceIdRef = useRef<string | null>(null);
  const isStaleRef = useRef(false);
  // The selection handler is registered once, so anything it reads lives in a
  // ref rather than a closure that would go stale on the next render.
  const groupsRef = useRef<readonly ContractTermGroup[]>([]);
  const reviewedTermIdsRef = useRef<ReadonlySet<string>>(new Set());
  // Only the newest selection may apply its result; an older one that was
  // still in flight when the caret moved again is discarded.
  const selectionVersionRef = useRef(0);
  const suppressSelectionUntilRef = useRef(0);
  const cardRefs = useRef(new Map<string, HTMLElement>());

  groupsRef.current = groups;
  reviewedTermIdsRef.current = reviewedTermIds;

  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://appsforoffice.microsoft.com/lib/1/hosted/office.js";
    script.onload = () => {
      Office.onReady(() => setIsOfficeReady(true));
    };
    document.head.appendChild(script);
  }, []);

  const markStale = useCallback(() => {
    isStaleRef.current = true;
    setIsStale(true);
  }, []);

  /**
   * Repaint a set of occurrences in one batch: one search per distinct key,
   * one flush for every write. Two syncs whether the set holds one occurrence
   * or several hundred.
   *
   * `capture` records what was in the document before Klaritee touched it, and
   * is set only on the first pass of a run.
   */
  const paintOccurrences = useCallback(
    async (
      occurrenceIds: readonly string[],
      mode: PaintMode,
      options: { capture?: boolean } = {},
    ) => {
      const plan = planRef.current;
      if (!plan) return 0;

      const { searchKeys, addresses } = planBatchRepaint(plan, occurrenceIds);
      if (addresses.length === 0) return 0;

      let unresolved = 0;

      await Word.run(async (context) => {
        const ranges = await searchRanges(
          context,
          searchKeys,
          plan.expectedMatchCounts,
        );

        for (const address of addresses) {
          const range = resolveRange(ranges, address);

          if (!range) {
            unresolved += 1;
            continue;
          }

          if (
            options.capture &&
            !originalFormattingRef.current.has(address.occurrenceId)
          ) {
            originalFormattingRef.current.set(
              address.occurrenceId,
              readFormatting(range),
            );
          }

          writeFormatting(
            range,
            mode === "recognized"
              ? RECOGNIZED_FORMATTING
              : originalFormattingRef.current.get(address.occurrenceId) ?? {
                  highlightColor: null,
                  underline: NO_UNDERLINE,
                },
          );
        }

        await context.sync();
      });

      return unresolved;
    },
    [],
  );

  /**
   * Make one occurrence active: return the previously active span to the
   * recognized colour and mark the new one. `select` is set when the panel
   * drove the move and left off when Word's own caret did — re-selecting there
   * would fight the reader.
   *
   * At most two searches and two syncs, whatever the document size.
   */
  const setActiveOccurrence = useCallback(
    async (occurrenceId: string, options: { select: boolean }) => {
      const plan = planRef.current;
      if (!plan) return;

      const addressById = indexAddressesByOccurrenceId(plan);
      const target = addressById.get(occurrenceId);
      if (!target) return;

      const previousId = activeOccurrenceIdRef.current;
      const previous =
        previousId && previousId !== occurrenceId
          ? addressById.get(previousId)
          : undefined;

      // A previously active span whose term has since been reviewed must go
      // back to the reader's own formatting, not to the recognized colour.
      const previousOccurrence = previous
        ? occurrencesRef.current.find(
            (occurrence) => occurrence.occurrenceId === previous.occurrenceId,
          )
        : undefined;
      const previousIsReviewed =
        previousOccurrence !== undefined &&
        reviewedTermIdsRef.current.has(previousOccurrence.termId);

      const keys =
        previous && previous.searchKey !== target.searchKey
          ? [target.searchKey, previous.searchKey]
          : [target.searchKey];

      activeOccurrenceIdRef.current = occurrenceId;
      setActiveOccurrenceId(occurrenceId);

      try {
        await Word.run(async (context) => {
          const ranges = await searchRanges(
            context,
            keys,
            plan.expectedMatchCounts,
          );

          if (ranges.size === 0) {
            markStale();
            return;
          }

          if (previous) {
            const previousRange = resolveRange(ranges, previous);
            if (previousRange) {
              writeFormatting(
                previousRange,
                previousIsReviewed
                  ? originalFormattingRef.current.get(previous.occurrenceId) ?? {
                      highlightColor: null,
                      underline: NO_UNDERLINE,
                    }
                  : RECOGNIZED_FORMATTING,
              );
            }
          }

          const targetRange = resolveRange(ranges, target);

          if (!targetRange) {
            markStale();
            return;
          }

          writeFormatting(targetRange, ACTIVE_FORMATTING);

          if (options.select) {
            suppressSelectionUntilRef.current = Date.now() + SELECTION_ECHO_MS;
            targetRange.select();
          }

          await context.sync();
        });
      } catch {
        // Never guess at a location — flag it and let the reader rerun.
        markStale();
      }
    },
    [markStale],
  );

  /**
   * Document to panel.
   *
   * Word hands back the text from the start of the body to the caret; its
   * length is the caret's offset into the analyzed text, which the occurrence
   * ledger answers directly. One load, no per-occurrence work, and a collapsed
   * caret — what a single mouse click produces — is just a position.
   *
   * This opens its own Word.run and finishes it before handing off to
   * setActiveOccurrence: Office.js rejects a Word.run started inside a live
   * one, so the repaint must not be nested here.
   */
  const resolveSelection = useCallback(async () => {
    const plan = planRef.current;
    if (!plan || plan.addresses.length === 0) return;
    if (isStaleRef.current) return;
    if (Date.now() < suppressSelectionUntilRef.current) return;

    const version = (selectionVersionRef.current += 1);

    let caretOffset: number | null = null;

    try {
      await Word.run(async (context) => {
        const body = context.document.body;
        const prefix = body
          .getRange("Start")
          .expandTo(context.document.getSelection().getRange("Start"));

        prefix.load("text");
        await context.sync();

        caretOffset = resolveSelectionOffset(sourceTextRef.current, prefix.text);
      });
    } catch {
      return;
    }

    if (version !== selectionVersionRef.current) return;
    if (caretOffset === null) return;

    const occurrence = findOccurrenceAtOffset(occurrencesRef.current, caretOffset);
    if (!occurrence) return;
    if (occurrence.occurrenceId === activeOccurrenceIdRef.current) return;
    // A reviewed term carries no highlight, so a caret landing in it is the
    // reader editing their document, not asking for the card.
    if (reviewedTermIdsRef.current.has(occurrence.termId)) return;

    const group = groupsRef.current.find(
      (candidate) => candidate.termId === occurrence.termId,
    );
    if (!group) return;

    const index = group.occurrences.findIndex(
      (candidate) => candidate.occurrenceId === occurrence.occurrenceId,
    );
    if (index === -1) return;

    setExpandedTermId(occurrence.termId);
    setOccurrenceIndexByTermId((state) => ({
      ...state,
      [occurrence.termId]: index,
    }));

    cardRefs.current
      .get(occurrence.termId)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });

    await setActiveOccurrence(occurrence.occurrenceId, { select: false });
  }, [setActiveOccurrence]);

  const resolveSelectionRef = useRef(resolveSelection);
  resolveSelectionRef.current = resolveSelection;

  useEffect(() => {
    if (!isOfficeReady) return;

    let timer: ReturnType<typeof setTimeout> | undefined;

    const handler = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        void resolveSelectionRef.current();
      }, SELECTION_DEBOUNCE_MS);
    };

    Office.context.document.addHandlerAsync(
      Office.EventType.DocumentSelectionChanged,
      handler,
    );

    return () => {
      if (timer) clearTimeout(timer);
      Office.context.document.removeHandlerAsync(
        Office.EventType.DocumentSelectionChanged,
        { handler },
      );
    };
  }, [isOfficeReady]);

  const analyzeContract = useCallback(async () => {
    if (!isOfficeReady || loading) return;

    setLoading(true);
    setError(null);
    idempotencyKeyRef.current ??= crypto.randomUUID();

    try {
      let documentText = "";

      await Word.run(async (context) => {
        const body = context.document.body;
        context.load(body, "text");
        await context.sync();
        documentText = body.text;
      });

      if (!documentText.trim()) {
        setError("Document is empty.");
        return;
      }

      const response = await fetch("/api/analyze/contract", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKeyRef.current,
        },
        body: JSON.stringify({ text: documentText }),
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(
          typeof payload?.error === "string"
            ? payload.error
            : `Analysis failed (${response.status}).`,
        );
      }

      const data = await response.json();

      if (!Array.isArray(data?.groups) || !Array.isArray(data?.occurrences)) {
        throw new Error("Klaritee returned an invalid contract result.");
      }

      // The offsets are only meaningful against the exact text that was
      // analyzed. The extension enforces the same equality before it maps.
      if (data.sourceText !== documentText) {
        throw new Error("The analyzed contract does not match the open document.");
      }

      const occurrences = data.occurrences as ContractTermOccurrence[];
      const nextGroups = data.groups as ContractTermGroup[];
      const plan = buildOccurrenceMappingPlan(data.sourceText, occurrences);

      planRef.current = plan;
      occurrencesRef.current = occurrences;
      sourceTextRef.current = data.sourceText;
      originalFormattingRef.current = new Map();
      activeOccurrenceIdRef.current = null;
      isStaleRef.current = false;
      idempotencyKeyRef.current = null;

      setGroups(nextGroups);
      setOccurrenceIndexByTermId({});
      setExpandedTermId(null);
      setActiveOccurrenceId(null);
      setReviewedTermIds(new Set());
      setIsStale(false);
      setUnmappedCount(plan.unmappedOccurrenceIds.length);

      // Results are on screen and the button is released before the document
      // is painted, so highlighting never holds the UI.
      setLoading(false);
      setHighlighting(true);

      try {
        const unresolved = await paintOccurrences(
          plan.addresses.map((address) => address.occurrenceId),
          "recognized",
          { capture: true },
        );
        setUnmappedCount(plan.unmappedOccurrenceIds.length + unresolved);
      } finally {
        setHighlighting(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred.");
    } finally {
      setLoading(false);
    }
  }, [isOfficeReady, loading, paintOccurrences]);

  const handleNewRun = useCallback(async () => {
    const plan = planRef.current;

    if (plan) {
      await paintOccurrences(
        plan.addresses.map((address) => address.occurrenceId),
        "restore",
      );
    }

    planRef.current = null;
    occurrencesRef.current = [];
    sourceTextRef.current = "";
    originalFormattingRef.current = new Map();
    activeOccurrenceIdRef.current = null;
    isStaleRef.current = false;
    idempotencyKeyRef.current = null;
    cardRefs.current = new Map();

    setGroups([]);
    setExpandedTermId(null);
    setActiveOccurrenceId(null);
    setOccurrenceIndexByTermId({});
    setReviewedTermIds(new Set());
    setUnmappedCount(0);
    setIsStale(false);
    setError(null);
  }, [paintOccurrences]);

  const toggleTerm = useCallback(
    (group: ContractTermGroup) => {
      const next = expandedTermId === group.termId ? null : group.termId;
      setExpandedTermId(next);

      if (!next) return;
      if (reviewedTermIds.has(group.termId)) return;

      const index = occurrenceIndexByTermId[group.termId] ?? 0;
      const occurrence = group.occurrences[index];
      if (occurrence) {
        void setActiveOccurrence(occurrence.occurrenceId, { select: true });
      }
    },
    [expandedTermId, occurrenceIndexByTermId, reviewedTermIds, setActiveOccurrence],
  );

  const stepOccurrence = useCallback(
    (group: ContractTermGroup, delta: number) => {
      const current = occurrenceIndexByTermId[group.termId] ?? 0;
      const next = current + delta;
      if (next < 0 || next >= group.occurrences.length) return;

      setOccurrenceIndexByTermId((state) => ({ ...state, [group.termId]: next }));
      void setActiveOccurrence(group.occurrences[next].occurrenceId, {
        select: true,
      });
    },
    [occurrenceIndexByTermId, setActiveOccurrence],
  );

  /**
   * Review state is task-pane only — it never reaches the engine, the
   * occurrence ledger, the API or any store — but it does own the term's
   * highlighting: a reviewed term hands its spans back to the reader looking
   * exactly as they did before the run, and unreviewing paints them again.
   */
  const toggleReviewed = useCallback(
    (group: ContractTermGroup) => {
      const nextReviewed = !reviewedTermIds.has(group.termId);
      const occurrenceIds = group.occurrences.map(
        (occurrence) => occurrence.occurrenceId,
      );

      setReviewedTermIds((state) => {
        const next = new Set(state);
        if (nextReviewed) next.add(group.termId);
        else next.delete(group.termId);
        return next;
      });

      // Reviewing the term that owns the active span must not leave the active
      // colour behind — clear it first so the repaint below covers every span.
      if (
        nextReviewed &&
        activeOccurrenceIdRef.current !== null &&
        occurrenceIds.includes(activeOccurrenceIdRef.current)
      ) {
        activeOccurrenceIdRef.current = null;
        setActiveOccurrenceId(null);
      }

      void paintOccurrences(
        occurrenceIds,
        nextReviewed ? "restore" : "recognized",
      );
    },
    [paintOccurrences, reviewedTermIds],
  );

  if (!isOfficeReady) {
    return (
      <div
        style={{
          padding: 20,
          fontFamily: "system-ui, sans-serif",
          color: "#171513",
        }}
      >
        Initializing Office.js…
      </div>
    );
  }

  return (
    <div
      style={{
        padding: 16,
        fontFamily: "system-ui, sans-serif",
        color: "#171513",
        fontSize: 14,
        background: "#f7f4ee",
        minHeight: "100vh",
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16,
          paddingBottom: 14,
          borderBottom: "1px solid rgba(17,16,15,0.08)",
        }}
      >
        <span style={{ fontSize: 17, fontWeight: 700, letterSpacing: "-0.035em" }}>
          Klaritee
        </span>

        <div style={{ display: "flex", gap: 8 }}>
          {groups.length > 0 && (
            <button
              type="button"
              onClick={() => void handleNewRun()}
              style={{
                border: "1px solid rgba(17,16,15,0.14)",
                background: "#fff",
                color: "#6f6a64",
                padding: "6px 11px",
                borderRadius: 6,
                cursor: "pointer",
                fontSize: 12,
                fontFamily: "inherit",
              }}
            >
              New Run
            </button>
          )}
          <button
            type="button"
            onClick={() => void analyzeContract()}
            disabled={loading}
            style={{
              background: "#171513",
              color: "#fff",
              border: "none",
              padding: "7px 13px",
              borderRadius: 6,
              cursor: loading ? "default" : "pointer",
              fontWeight: 600,
              fontSize: 13,
              fontFamily: "inherit",
              opacity: loading ? 0.55 : 1,
            }}
          >
            {loading ? "Analyzing…" : "Run Focus"}
          </button>
        </div>
      </header>

      {error && (
        <div
          style={{
            background: "#fff1f2",
            color: "#9f1239",
            padding: "10px 12px",
            borderRadius: 7,
            fontSize: 12,
            lineHeight: 1.5,
            marginBottom: 14,
          }}
        >
          {error}
        </div>
      )}

      {isStale && (
        <div
          style={{
            background: "#fffbeb",
            color: "#92400e",
            padding: "10px 12px",
            borderRadius: 7,
            fontSize: 12,
            lineHeight: 1.5,
            marginBottom: 12,
          }}
        >
          The document changed since this analysis. Navigation is paused so it
          cannot move to the wrong place — run Focus again to remap.
        </div>
      )}

      {groups.length > 0 && (
        <div
          style={{
            marginBottom: 10,
            color: "#6f6a64",
            fontSize: 10,
            fontWeight: 800,
            letterSpacing: "0.09em",
            textTransform: "uppercase",
          }}
        >
          Recognized — {reviewedTermIds.size} of {groups.length} reviewed
          {highlighting ? " · highlighting…" : ""}
        </div>
      )}

      {unmappedCount > 0 && (
        <div
          style={{
            background: "#fffbeb",
            color: "#92400e",
            padding: "8px 11px",
            borderRadius: 7,
            fontSize: 11,
            lineHeight: 1.5,
            marginBottom: 12,
          }}
        >
          {unmappedCount} recognized occurrence{unmappedCount === 1 ? "" : "s"} could
          not be located in the document.
        </div>
      )}

      {groups.length === 0 && !loading && !error && (
        <p style={{ color: "#9b948a", fontSize: 13, margin: 0, lineHeight: 1.5 }}>
          Click <strong>Run Focus</strong> to analyze the open document.
        </p>
      )}

      <ol style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 7 }}>
        {groups.map((group, index) => {
          const isExpanded = expandedTermId === group.termId;
          const isReviewed = reviewedTermIds.has(group.termId);
          const activeIndex = occurrenceIndexByTermId[group.termId] ?? 0;
          const total = group.occurrences.length;
          const holdsActive =
            activeOccurrenceId !== null &&
            group.occurrences.some(
              (occurrence) => occurrence.occurrenceId === activeOccurrenceId,
            );

          return (
            <li
              key={group.termId}
              ref={(node) => {
                if (node) cardRefs.current.set(group.termId, node);
                else cardRefs.current.delete(group.termId);
              }}
              style={{ display: "flex", gap: 8, alignItems: "flex-start" }}
            >
              <span
                style={{
                  fontSize: 10,
                  color: "#b3aca2",
                  fontWeight: 700,
                  paddingTop: 12,
                  minWidth: 14,
                  textAlign: "right",
                }}
                aria-hidden="true"
              >
                {index + 1}
              </span>

              <article
                style={{
                  flex: 1,
                  background: "#fff",
                  border: `1px solid ${
                    holdsActive ? "rgba(56,189,248,0.7)" : "rgba(17,16,15,0.07)"
                  }`,
                  borderRadius: 9,
                  boxShadow: "0 1px 3px rgba(17,16,15,0.04)",
                  overflow: "hidden",
                  opacity: isReviewed ? 0.62 : 1,
                  transition: "opacity 120ms ease",
                }}
              >
                <div style={{ display: "flex", alignItems: "center" }}>
                  <button
                    type="button"
                    onClick={() => toggleTerm(group)}
                    aria-expanded={isExpanded}
                    style={{
                      flex: 1,
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "10px 4px 10px 12px",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      font: "inherit",
                      color: "inherit",
                      textAlign: "left",
                    }}
                  >
                    <span
                      style={{
                        flex: 1,
                        fontWeight: 600,
                        fontSize: 13,
                        textDecoration: isReviewed ? "line-through" : "none",
                        textDecorationColor: "rgba(17,16,15,0.28)",
                      }}
                    >
                      {group.canonicalTerm.charAt(0).toUpperCase() +
                        group.canonicalTerm.slice(1)}
                    </span>

                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: "#6f6a64",
                        background: "#f1ede6",
                        borderRadius: 20,
                        padding: "1px 7px",
                        minWidth: 18,
                        textAlign: "center",
                      }}
                    >
                      {group.occurrenceCount}
                    </span>

                    <span
                      aria-hidden="true"
                      style={{
                        color: "#b3aca2",
                        fontSize: 15,
                        transform: isExpanded ? "rotate(90deg)" : "none",
                        transition: "transform 120ms ease",
                      }}
                    >
                      ›
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      toggleReviewed(group);
                    }}
                    aria-pressed={isReviewed}
                    aria-label={
                      isReviewed
                        ? `Mark ${group.canonicalTerm} as not reviewed`
                        : `Mark ${group.canonicalTerm} as reviewed`
                    }
                    style={{
                      width: 20,
                      height: 20,
                      margin: "0 12px 0 4px",
                      padding: 0,
                      flexShrink: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: "50%",
                      cursor: "pointer",
                      fontSize: 11,
                      lineHeight: 1,
                      fontFamily: "inherit",
                      border: isReviewed
                        ? "1px solid #0369a1"
                        : "1px solid rgba(17,16,15,0.22)",
                      background: isReviewed ? "#0369a1" : "#fff",
                      color: isReviewed ? "#fff" : "transparent",
                    }}
                  >
                    ✓
                  </button>
                </div>

                {isExpanded && (
                  <div
                    style={{
                      padding: "0 12px 12px",
                      borderTop: "1px solid rgba(17,16,15,0.06)",
                    }}
                  >
                    <DetailSection
                      title="What it means"
                      body={group.technicalDefinition}
                    />
                    <DetailSection
                      title="Plain English"
                      body={group.plainDefinition}
                    />
                    <DetailSection
                      title="Why it matters"
                      body={group.whyItMatters}
                    />
                    {group.inspectNearby.length > 0 && (
                      <DetailSection
                        title="Look nearby for"
                        body={group.inspectNearby.join(", ")}
                      />
                    )}

                    {total > 1 && (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 8,
                          marginTop: 12,
                          paddingTop: 10,
                          borderTop: "1px solid rgba(17,16,15,0.06)",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => stepOccurrence(group, -1)}
                          disabled={activeIndex <= 0}
                          style={{
                            border: "1px solid rgba(17,16,15,0.14)",
                            background: "#fff",
                            color: "#3f3b36",
                            padding: "4px 9px",
                            borderRadius: 5,
                            fontSize: 11,
                            fontFamily: "inherit",
                            cursor: activeIndex <= 0 ? "default" : "pointer",
                            opacity: activeIndex <= 0 ? 0.4 : 1,
                          }}
                        >
                          Previous
                        </button>

                        <span style={{ fontSize: 11, color: "#6f6a64" }}>
                          {activeIndex + 1} of {total}
                        </span>

                        <button
                          type="button"
                          onClick={() => stepOccurrence(group, 1)}
                          disabled={activeIndex >= total - 1}
                          style={{
                            border: "1px solid rgba(17,16,15,0.14)",
                            background: "#fff",
                            color: "#3f3b36",
                            padding: "4px 9px",
                            borderRadius: 5,
                            fontSize: 11,
                            fontFamily: "inherit",
                            cursor: activeIndex >= total - 1 ? "default" : "pointer",
                            opacity: activeIndex >= total - 1 ? 0.4 : 1,
                          }}
                        >
                          Next
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </article>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
