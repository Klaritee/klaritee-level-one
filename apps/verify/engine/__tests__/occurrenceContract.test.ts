// engine/__tests__/occurrenceContract.test.ts
// Addition A: test.each pattern for multi-doc occurrence invariants
// Addition B: Fixture sanity checks

import { evaluateExecutive } from "@/app/api/evaluate/evaluateExecutive";
import { ALL_DOCS } from "./fixtures/documents/testDocuments";

// ─── ADDITION B: Fixture Sanity — all docs produce output ──────────

describe("Fixture Sanity — all docs produce output", () => {
  test.each(ALL_DOCS)(
    "[$name] evaluation completes and returns reasons array",
    async ({ text }) => {
      const result = await evaluateExecutive(text);
      expect(result).toBeDefined();
      expect(result.reasons).toBeDefined();
      expect(Array.isArray(result.reasons)).toBe(true);
      expect(result.receipt?.run_id).toBeTruthy();
    }
  );

  test.each(ALL_DOCS)(
    "[$name] at least one reason fires",
    async ({ text }) => {
      const result = await evaluateExecutive(text);
      // Every fixture document is deliberately written to trigger detectors.
      // If zero reasons fire, a detector regression has silently occurred.
      expect(result.reasons.length).toBeGreaterThan(0);
    }
  );

  test.each(ALL_DOCS)(
    "[$name] reasons have either occurrences or legacy evidence",
    async ({ text }) => {
      const result = await evaluateExecutive(text);
      // Every reason should have at least occurrences or evidence strings.
      // Some detectors still use the legacy evidence->indexOf path.
      result.reasons.forEach((r: any) => {
        const hasOccurrences = (r.occurrences?.length ?? 0) > 0;
        const hasEvidence = (r.evidence?.length ?? 0) > 0;
        expect(hasOccurrences || hasEvidence).toBe(true);
      });
    }
  );
});

// ─── ADDITION A: Occurrence invariants via test.each ────────────────

describe("Occurrence Contract — cross-fixture invariants", () => {
  test.each(ALL_DOCS)(
    "[$name] every occurrence has non-empty id",
    async ({ text }) => {
      const result = await evaluateExecutive(text);
      result.reasons.forEach((r: any) => {
        (r.occurrences ?? []).forEach((o: any) => {
          expect(o.id).toBeTruthy();
          expect(typeof o.id).toBe("string");
        });
      });
    }
  );

  test.each(ALL_DOCS)(
    "[$name] every occurrence id starts with occ-",
    async ({ text }) => {
      const result = await evaluateExecutive(text);
      result.reasons.forEach((r: any) => {
        (r.occurrences ?? []).forEach((o: any) => {
          expect(o.id).toMatch(/^occ-/);
        });
      });
    }
  );

  test.each(ALL_DOCS)(
    "[$name] every occurrence has valid start/end offsets",
    async ({ text }) => {
      const result = await evaluateExecutive(text);
      result.reasons.forEach((r: any) => {
        (r.occurrences ?? []).forEach((o: any) => {
          expect(typeof o.start).toBe("number");
          expect(typeof o.end).toBe("number");
          expect(o.start).toBeGreaterThanOrEqual(0);
          expect(o.end).toBeGreaterThan(o.start);
          expect(o.end).toBeLessThanOrEqual(text.length);
        });
      });
    }
  );

  test.each(ALL_DOCS)(
    "[$name] every occurrence text is present in the source document",
    async ({ text }) => {
      const result = await evaluateExecutive(text);
      result.reasons.forEach((r: any) => {
        (r.occurrences ?? []).forEach((o: any) => {
          expect(o.text).toBeTruthy();
          expect(text).toContain(o.text);
        });
      });
    }
  );

  test.each(ALL_DOCS)(
    "[$name] occurrence ids are unique within a run",
    async ({ text }) => {
      const result = await evaluateExecutive(text);
      const allIds = result.reasons.flatMap(
        (r: any) => (r.occurrences ?? []).map((o: any) => o.id)
      );
      const uniqueIds = new Set(allIds);
      expect(uniqueIds.size).toBe(allIds.length);
    }
  );
});
