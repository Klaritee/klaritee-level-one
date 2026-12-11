// engine/__tests__/smoke.test.ts
// Golden fixture smoke suite — EXACT match on deterministic engine output.
// Each fixture has a golden JSON captured from the engine. Any change
// in scores, verdicts, flag counts, or suppression behavior will fail.
//
// To regenerate golden outputs after intentional engine changes:
//   1. Delete engine/__tests__/fixtures/golden/*.json
//   2. Run the capture script (see README)
//   3. Review diffs, commit

import * as fs from "fs";
import * as path from "path";
import { evaluateExecutive } from "@/app/api/evaluate/evaluateExecutive";
import { ENGINE_VERSION } from "@/engine/utils/version";

// ─── HELPERS ──────────────────────────────────────────────────────

const FIXTURES_DIR = path.join(__dirname, "fixtures");
const GOLDEN_DIR = path.join(FIXTURES_DIR, "golden");

function loadFixture(name: string): string {
  return fs.readFileSync(path.join(FIXTURES_DIR, name), "utf-8");
}

function loadGolden(name: string): any {
  const goldenName = name.replace(".txt", ".json");
  return JSON.parse(fs.readFileSync(path.join(GOLDEN_DIR, goldenName), "utf-8"));
}

type Reason = {
  code: string;
  severity: string;
  severity_raw: number;
  why: string;
  tags: string[];
};

function stripNonDeterministic(result: any) {
  return {
    verdict: result.verdict,
    scores: result.scores,
    reasons: result.reasons.map((r: any) => ({
      code: r.code,
      severity: r.severity,
      severity_raw: r.severity_raw,
      why: r.why,
      tags: r.tags,
      occurrences: r.occurrences,
    })),
    thresholds_triggered: result.thresholds_triggered,
    engine_version: result.receipt.engine_version,
  };
}

function countBySeverity(reasons: Reason[]): Record<string, number> {
  const counts: Record<string, number> = { CRITICAL: 0, HIGH: 0, MED: 0, LOW: 0 };
  for (const r of reasons) {
    if (r.severity in counts) counts[r.severity]++;
  }
  return counts;
}

// ─── FIXTURE LIST ─────────────────────────────────────────────────

const FIXTURES = [
  "clean-short.txt",
  "buried-hedge.txt",
  "multi-contradiction.txt",
  "table-bullets.txt",
  "low-confidence-edge.txt",
  "multi-detector-collision.txt",
  "qualifier-suppression.txt",
  "financial-suppression.txt",
];

// ─── TESTS ────────────────────────────────────────────────────────

describe.each(FIXTURES)("smoke: %s", (fixture) => {
  let actual: ReturnType<typeof stripNonDeterministic>;
  let golden: any;
  let inputText: string;

  beforeAll(async () => {
    inputText = loadFixture(fixture);
    const result = await evaluateExecutive(inputText);
    actual = stripNonDeterministic(result);
    golden = loadGolden(fixture);
  });

  it("exact verdict", () => {
    expect(actual.verdict).toBe(golden.verdict);
  });

  it("exact structural_integrity score", () => {
    expect(actual.scores.structural_integrity).toBe(golden.scores.structural_integrity);
  });

  it("exact evidence_support score", () => {
    expect(actual.scores.evidence_support).toBe(golden.scores.evidence_support);
  });

  it("exact exposure_risk score", () => {
    expect(actual.scores.exposure_risk).toBe(golden.scores.exposure_risk);
  });

  it("exact HIGH/MED/LOW flag counts", () => {
    const actualCounts = countBySeverity(actual.reasons);
    const goldenCounts = countBySeverity(golden.reasons);
    expect(actualCounts).toEqual(goldenCounts);
  });

  it("exact reason codes and severities", () => {
    const actualCodes = actual.reasons.map((r: Reason) => ({
      code: r.code,
      severity: r.severity,
      severity_raw: r.severity_raw,
    }));
    const goldenCodes = golden.reasons.map((r: Reason) => ({
      code: r.code,
      severity: r.severity,
      severity_raw: r.severity_raw,
    }));
    expect(actualCodes).toEqual(goldenCodes);
  });

  it("exact thresholds triggered", () => {
    expect(actual.thresholds_triggered).toEqual(golden.thresholds_triggered);
  });

  it("engine version matches golden", () => {
    expect(actual.engine_version).toBe(golden.engine_version);
  });

  it("full golden match", () => {
    expect(actual).toEqual(golden);
  });

  it("every finding has valid occurrences", () => {
    for (const reason of actual.reasons) {
      expect(reason.occurrences).toBeDefined();
      const goldenReason = golden.reasons.find((r: Reason) => r.code === reason.code);
      // Legacy fallback may produce 0 occurrences when evidence starts mid-word
      if (goldenReason && goldenReason.occurrences.length === 0) {
        expect(reason.occurrences.length).toBe(0);
      } else {
        expect(reason.occurrences.length).toBeGreaterThan(0);
      }
      for (const occ of reason.occurrences) {
        expect(occ.id).toMatch(/^occ-/);
        expect(occ.text).toBeTruthy();
        expect(typeof occ.start).toBe("number");
        expect(typeof occ.end).toBe("number");
      }
    }
  });

  it("occurrence shape and anchor validity", () => {
    for (const reason of actual.reasons) {
      for (const occ of reason.occurrences) {
        expect(occ.id).toMatch(/^occ-/);
        expect(occ.start).toBeGreaterThanOrEqual(0);
        expect(occ.end).toBeGreaterThan(occ.start);
        expect(occ.end).toBeLessThanOrEqual(inputText.length);
        expect(inputText).toContain(occ.text);
        const phraseSlice = inputText.slice(occ.start, occ.end);
        expect(occ.text.toLowerCase()).toContain(phraseSlice.toLowerCase());
      }
    }
  });

  it("scores and severity must not shift", () => {
    expect(actual.scores.structural_integrity).toBe(golden.scores.structural_integrity);
    expect(actual.scores.evidence_support).toBe(golden.scores.evidence_support);
    expect(actual.scores.exposure_risk).toBe(golden.scores.exposure_risk);
    expect(actual.verdict).toBe(golden.verdict);
    for (const reason of actual.reasons) {
      const g = golden.reasons.find((r: Reason) => r.code === reason.code);
      if (!g) return;
      expect(reason.severity).toBe(g.severity);
      expect(reason.severity_raw).toBe(g.severity_raw);
      expect(reason.why).toBe(g.why);
    }
  });
});
