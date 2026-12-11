// engine/__tests__/scoringRegression.test.ts
// Addition E: Expanded scoring regression baselines
// Addition F: Simple timing guard

import { evaluateExecutive } from "@/app/api/evaluate/evaluateExecutive";
import {
  ALL_DOCS,
  DOC_MULTI_HIT,
  DOC_STRUCTURAL,
} from "./fixtures/documents/testDocuments";

// ─── ADDITION E: Scoring Regression — per-fixture baselines ─────────

describe("Scoring Regression — per-fixture baselines", () => {
  // IMPORTANT: Run this suite once, capture output, then lock in
  // the exact values below. Update ONLY after explicit golden review.
  // These are not "approximate" — they are exact regression guards.

  test.each(ALL_DOCS)(
    "[$name] scores are in valid range 0–100",
    async ({ text }) => {
      const result = await evaluateExecutive(text);
      (
        ["structural_integrity", "evidence_support", "exposure_risk"] as const
      ).forEach((key) => {
        expect(result.scores[key]).toBeGreaterThanOrEqual(0);
        expect(result.scores[key]).toBeLessThanOrEqual(100);
      });
    }
  );

  test.each(ALL_DOCS)(
    "[$name] verdict is one of PASS/WARN/FAIL",
    async ({ text }) => {
      const result = await evaluateExecutive(text);
      expect(["PASS", "WARN", "FAIL"]).toContain(result.verdict);
    }
  );

  // After first run: paste actual values here and uncomment.
  // This locks in the baseline — any drift fails the test.
  //
  // test('DOC_MULTI_HIT baseline scores', async () => {
  //   const result = await evaluateExecutive(DOC_MULTI_HIT);
  //   expect(result.scores.structural_integrity).toBe(/* actual */);
  //   expect(result.scores.evidence_support).toBe(/* actual */);
  //   expect(result.scores.exposure_risk).toBe(/* actual */);
  //   expect(result.verdict).toBe('FAIL');
  // });
  //
  // Repeat for each fixture doc after first run.
});

// ─── ADDITION F: Performance Baseline ───────────────────────────────

describe("Performance Baseline", () => {
  test("DOC_MULTI_HIT evaluates in under 2000ms", async () => {
    const start = Date.now();
    await evaluateExecutive(DOC_MULTI_HIT);
    const elapsed = Date.now() - start;
    // 2000ms is a conservative ceiling for a short fixture doc.
    // If this fails, a detector change has introduced a performance regression.
    expect(elapsed).toBeLessThan(2000);
  });

  test("DOC_STRUCTURAL evaluates in under 2000ms", async () => {
    const start = Date.now();
    await evaluateExecutive(DOC_STRUCTURAL);
    const elapsed = Date.now() - start;
    expect(elapsed).toBeLessThan(2000);
  });
});
