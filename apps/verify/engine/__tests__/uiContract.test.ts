// engine/__tests__/uiContract.test.ts
// Addition A: test.each for UI contract invariants
// Addition D: Determinism / no side effects tests

import { evaluateExecutive } from "@/app/api/evaluate/evaluateExecutive";
import { buildEnrichedSpans } from "@/app/lib/evaluationState";
import { ALL_DOCS, DOC_MULTI_HIT } from "./fixtures/documents/testDocuments";

// ─── UI Contract invariants via test.each ───────────────────────────

describe("UI Contract — enriched span invariants", () => {
  test.each(ALL_DOCS)(
    "[$name] buildEnrichedSpans returns at least one span per reason",
    async ({ text }) => {
      const result = await evaluateExecutive(text);
      const spans = buildEnrichedSpans(result.reasons);

      // buildEnrichedSpans produces spans from occurrences AND legacy
      // evidence strings, so span count >= reason count.
      expect(spans.length).toBeGreaterThanOrEqual(result.reasons.length);
    }
  );

  test.each(ALL_DOCS)(
    "[$name] every enriched span has required fields",
    async ({ text }) => {
      const result = await evaluateExecutive(text);
      const spans = buildEnrichedSpans(result.reasons);

      spans.forEach((span) => {
        expect(span.phrase).toBeTruthy();
        expect(span.code).toBeTruthy();
        expect(["LOW", "MED", "HIGH", "CRITICAL"]).toContain(span.severity);
        expect(span.why).toBeTruthy();
        expect(Array.isArray(span.tags)).toBe(true);
      });
    }
  );

  test.each(ALL_DOCS)(
    "[$name] every enriched span has an occurrenceId",
    async ({ text }) => {
      const result = await evaluateExecutive(text);
      const spans = buildEnrichedSpans(result.reasons);

      spans.forEach((span) => {
        expect(span.occurrenceId).toBeTruthy();
        expect(span.occurrenceId).toMatch(/^occ-/);
      });
    }
  );
});

// ─── ADDITION D: Determinism / no side effects ──────────────────────

describe("UI Contract — determinism", () => {
  test("buildEnrichedSpans is pure: same input produces identical output", async () => {
    const result = await evaluateExecutive(DOC_MULTI_HIT);

    const spans1 = buildEnrichedSpans(result.reasons);
    const spans2 = buildEnrichedSpans(result.reasons);

    expect(spans1.length).toBe(spans2.length);
    spans1.forEach((span, i) => {
      expect(span.occurrenceId).toBe(spans2[i].occurrenceId);
      expect(span.phrase).toBe(spans2[i].phrase);
      expect(span.code).toBe(spans2[i].code);
      expect(span.severity).toBe(spans2[i].severity);
    });
  });

  test("evaluateExecutive is deterministic: same doc produces same input_hash", async () => {
    const r1 = await evaluateExecutive(DOC_MULTI_HIT);
    const r2 = await evaluateExecutive(DOC_MULTI_HIT);

    // input_hash must be identical for same document
    expect(r1.receipt.input_hash).toBe(r2.receipt.input_hash);

    // reason codes must be identical
    const codes1 = r1.reasons.map((r: any) => r.code).sort();
    const codes2 = r2.reasons.map((r: any) => r.code).sort();
    expect(codes1).toEqual(codes2);
  });
});
