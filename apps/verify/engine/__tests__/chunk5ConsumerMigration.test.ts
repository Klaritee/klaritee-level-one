/**
 * Chunk 5 — Consumer Migration Tests
 *
 * Tests for the consumer view-model layer, safe calibrated extraction,
 * and all consumer-side migration invariants.
 */
import type { CalibratedBoundaryResult, BoundaryOccurrence } from "@/engine/boundary/types";
import {
  safeGetCalibratedResult,
  mapBoundaryOccurrenceToView,
  groupOccurrencesByBucket,
  buildExecutiveConsumerViewModel,
  buildExecutiveReportModel,
  buildExecutiveCertificateModel,
  requireExecutiveView,
  getHighlightAnchor,
  BUCKET_DISPLAY,
} from "@/app/lib/consumer/executiveViewModel";

// ── Fixtures ─────────────────────────────────────────────────

function makeBoundaryOccurrence(overrides: Partial<BoundaryOccurrence> = {}): BoundaryOccurrence {
  return {
    id: "occ-001",
    code: "EXEC_UNSUBSTANTIATED_CLAIM",
    severity: "HIGH",
    rawSeverity: "HIGH",
    finalSeverity: "HIGH",
    suppressed: false,
    suppressionReason: null,
    scoringChannel: "evidence",
    bucket: "fix_before_filing",
    penaltyContribution: 2.5,
    message: "Claim lacks source attribution",
    evidenceSpans: [
      { text: "revenue grew 300%", start: null, end: null, sentenceIndex: 3 },
    ],
    adjustedBy: [
      { source: "tolerance", action: "downgrade", from: "CRITICAL", to: "HIGH", reason: "within tolerance for investor_update" },
    ],
    metadata: null,
    ...overrides,
  };
}

function makeSuppressedOccurrence(): BoundaryOccurrence {
  return makeBoundaryOccurrence({
    id: "occ-002",
    code: "EXEC_HEDGE_STACKING",
    severity: "LOW",
    rawSeverity: "MED",
    finalSeverity: "LOW",
    suppressed: true,
    suppressionReason: "within tolerance for client_memo",
    scoringChannel: "structural",
    bucket: "noted",
    penaltyContribution: 0,
    message: "Multiple hedging phrases in one sentence",
    evidenceSpans: [
      { text: "we believe this might potentially", start: 100, end: 134, sentenceIndex: 7 },
    ],
    adjustedBy: [],
  });
}

function makeCalibratedResult(
  overrides: Partial<CalibratedBoundaryResult> = {},
  occurrences?: BoundaryOccurrence[]
): CalibratedBoundaryResult {
  return {
    runId: "run-test-001",
    engineVersion: "0.7.0",
    configVersion: "1.0",
    inputHash: "abc123",
    documentType: "investor_update",
    document: { sentenceCount: 42, offsetMode: "sentence" },
    occurrences: occurrences ?? [makeBoundaryOccurrence(), makeSuppressedOccurrence()],
    scores: { structural: 78, evidence: 65, exposure: 22, composite: 74 },
    verdict: { label: "WARN", band: "moderate", overriddenByGate: false },
    failGates: null,
    metadata: {
      occurrenceCount: 2,
      activeOccurrenceCount: 1,
      detectorCount: 2,
      generatedAt: "2026-03-27T00:00:00.000Z",
    },
    ...overrides,
  };
}

function makeApiResponse(calibrated: CalibratedBoundaryResult) {
  return {
    ok: true,
    calibrated,
    result: { /* legacy projection - not used in these tests */ },
  };
}

// ═══════════════════════════════════════════════════════════════
// Test 1 — safe calibrated extraction
// ═══════════════════════════════════════════════════════════════
describe("safeGetCalibratedResult", () => {
  it("returns calibrated object when present and valid", () => {
    const cal = makeCalibratedResult();
    const response = makeApiResponse(cal);
    const result = safeGetCalibratedResult(response);
    expect(result).toBe(cal);
  });

  it("returns null on absent calibrated", () => {
    expect(safeGetCalibratedResult({ ok: true })).toBeNull();
    expect(safeGetCalibratedResult({})).toBeNull();
  });

  it("returns null on null/undefined response", () => {
    expect(safeGetCalibratedResult(null)).toBeNull();
    expect(safeGetCalibratedResult(undefined)).toBeNull();
  });

  it("returns null on invalid calibrated (missing occurrences)", () => {
    expect(safeGetCalibratedResult({ calibrated: { scores: {}, verdict: {} } })).toBeNull();
  });

  it("returns null on invalid calibrated (missing scores)", () => {
    expect(safeGetCalibratedResult({ calibrated: { occurrences: [], verdict: {} } })).toBeNull();
  });

  it("returns null on invalid calibrated (missing verdict)", () => {
    expect(safeGetCalibratedResult({ calibrated: { occurrences: [], scores: {} } })).toBeNull();
  });

  it("does not throw on any input", () => {
    expect(() => safeGetCalibratedResult("string")).not.toThrow();
    expect(() => safeGetCalibratedResult(42)).not.toThrow();
    expect(() => safeGetCalibratedResult([])).not.toThrow();
    expect(() => safeGetCalibratedResult(false)).not.toThrow();
  });
});

// ═══════════════════════════════════════════════════════════════
// Test 2 — consumer view-model integrity
// ═══════════════════════════════════════════════════════════════
describe("buildExecutiveConsumerViewModel", () => {
  const cal = makeCalibratedResult();
  const vm = buildExecutiveConsumerViewModel(cal);

  it("summary matches calibrated scores exactly", () => {
    expect(vm.summary.structural).toBe(78);
    expect(vm.summary.evidence).toBe(65);
    expect(vm.summary.exposure).toBe(22);
    expect(vm.summary.composite).toBe(74);
  });

  it("summary matches calibrated verdict exactly", () => {
    expect(vm.summary.verdictLabel).toBe("WARN");
    expect(vm.summary.verdictBand).toBe("moderate");
    expect(vm.summary.overriddenByGate).toBe(false);
  });

  it("all occurrences preserved", () => {
    expect(vm.findings.all).toHaveLength(2);
  });

  it("active/suppressed grouping correct", () => {
    expect(vm.findings.active).toHaveLength(1);
    expect(vm.findings.suppressed).toHaveLength(1);
    expect(vm.findings.active[0].suppressed).toBe(false);
    expect(vm.findings.suppressed[0].suppressed).toBe(true);
  });

  it("bucket groups derived from row.bucket only", () => {
    // Active rows grouped by bucket
    expect(vm.findings.byBucket.length).toBeGreaterThanOrEqual(1);
    const fixBucket = vm.findings.byBucket.find(g => g.bucket === "fix_before_filing");
    expect(fixBucket).toBeDefined();
    expect(fixBucket!.count).toBe(1);
  });

  it("detectorCount correct", () => {
    expect(vm.summary.detectorCount).toBe(2);
  });

  it("document info preserved", () => {
    expect(vm.document.offsetMode).toBe("sentence");
    expect(vm.document.sentenceCount).toBe(42);
  });

  it("raw calibrated preserved", () => {
    expect(vm.raw).toBe(cal);
  });

  it("occurrence counts match metadata", () => {
    expect(vm.summary.occurrenceCount).toBe(2);
    expect(vm.summary.activeOccurrenceCount).toBe(1);
  });
});

// ═══════════════════════════════════════════════════════════════
// Test 3 — mapBoundaryOccurrenceToView preserves identity
// ═══════════════════════════════════════════════════════════════
describe("mapBoundaryOccurrenceToView", () => {
  const occ = makeBoundaryOccurrence();
  const view = mapBoundaryOccurrenceToView(occ);

  it("preserves row identity", () => {
    expect(view.id).toBe("occ-001");
  });

  it("preserves severity (uses finalSeverity)", () => {
    expect(view.severity).toBe("HIGH");
  });

  it("preserves bucket exactly", () => {
    expect(view.bucket).toBe("fix_before_filing");
  });

  it("preserves scoringChannel exactly", () => {
    expect(view.scoringChannel).toBe("evidence");
  });

  it("preserves evidence spans exactly", () => {
    expect(view.evidenceSpans).toHaveLength(1);
    expect(view.evidenceSpans[0].text).toBe("revenue grew 300%");
    expect(view.evidenceSpans[0].start).toBeNull();
    expect(view.evidenceSpans[0].end).toBeNull();
    expect(view.evidenceSpans[0].sentenceIndex).toBe(3);
  });

  it("preserves adjustedBy exactly", () => {
    expect(view.adjustedBy).toHaveLength(1);
    expect(view.adjustedBy[0].source).toBe("tolerance");
    expect(view.adjustedBy[0].action).toBe("downgrade");
  });

  it("maps code to human title", () => {
    expect(view.title).toBe("Unsubstantiated Claim");
  });

  it("preserves message", () => {
    expect(view.message).toBe("Claim lacks source attribution");
  });
});

// ═══════════════════════════════════════════════════════════════
// Test 4 — groupOccurrencesByBucket
// ═══════════════════════════════════════════════════════════════
describe("groupOccurrencesByBucket", () => {
  const rows = [
    mapBoundaryOccurrenceToView(makeBoundaryOccurrence({ bucket: "fix_before_filing" })),
    mapBoundaryOccurrenceToView(makeBoundaryOccurrence({ id: "occ-003", bucket: "fix_before_filing" })),
    mapBoundaryOccurrenceToView(makeBoundaryOccurrence({ id: "occ-004", bucket: "review_and_decide" })),
    mapBoundaryOccurrenceToView(makeBoundaryOccurrence({ id: "occ-005", bucket: null })),
  ];

  it("groups correctly by existing bucket", () => {
    const groups = groupOccurrencesByBucket(rows);
    const fixGroup = groups.find(g => g.bucket === "fix_before_filing");
    expect(fixGroup).toBeDefined();
    expect(fixGroup!.count).toBe(2);
  });

  it("handles null bucket as 'unbucketed'", () => {
    const groups = groupOccurrencesByBucket(rows);
    const unbucketed = groups.find(g => g.bucket === "unbucketed");
    expect(unbucketed).toBeDefined();
    expect(unbucketed!.count).toBe(1);
  });

  it("does not compute buckets — just groups existing values", () => {
    const groups = groupOccurrencesByBucket(rows);
    // All buckets must come from the rows themselves
    const allBuckets = groups.map(g => g.bucket);
    expect(allBuckets).toContain("fix_before_filing");
    expect(allBuckets).toContain("review_and_decide");
    expect(allBuckets).toContain("unbucketed");
  });
});

// ═══════════════════════════════════════════════════════════════
// Test 5 — document review anchor honesty
// ═══════════════════════════════════════════════════════════════
describe("getHighlightAnchor", () => {
  it("uses sentence anchor mode when only sentenceIndex is present", () => {
    const anchor = getHighlightAnchor({ start: null, end: null, sentenceIndex: 5 });
    expect(anchor.mode).toBe("sentence");
    if (anchor.mode === "sentence") {
      expect(anchor.sentenceIndex).toBe(5);
    }
  });

  it("uses char anchor mode when real start/end are present", () => {
    const anchor = getHighlightAnchor({ start: 100, end: 134, sentenceIndex: 7 });
    expect(anchor.mode).toBe("char");
    if (anchor.mode === "char") {
      expect(anchor.start).toBe(100);
      expect(anchor.end).toBe(134);
    }
  });

  it("returns 'none' when no anchoring data is available", () => {
    const anchor = getHighlightAnchor({ start: null, end: null, sentenceIndex: null });
    expect(anchor.mode).toBe("none");
  });

  it("does not fabricate char offsets from sentence-only spans", () => {
    const anchor = getHighlightAnchor({ start: null, end: null, sentenceIndex: 3 });
    expect(anchor.mode).toBe("sentence");
    // Must not have start/end properties
    expect("start" in anchor).toBe(false);
    expect("end" in anchor).toBe(false);
  });

  it("rejects invalid char ranges (start >= end)", () => {
    const anchor = getHighlightAnchor({ start: 100, end: 100, sentenceIndex: 3 });
    expect(anchor.mode).toBe("sentence"); // falls back to sentence
  });

  it("rejects negative start", () => {
    const anchor = getHighlightAnchor({ start: -1, end: 10, sentenceIndex: 3 });
    expect(anchor.mode).toBe("sentence");
  });
});

// ═══════════════════════════════════════════════════════════════
// Test 6 — bucket rendering truth
// ═══════════════════════════════════════════════════════════════
describe("bucket rendering truth", () => {
  it("BUCKET_DISPLAY is label formatting only", () => {
    // BUCKET_DISPLAY must not derive buckets — just map strings
    expect(BUCKET_DISPLAY["fix_before_filing"]).toBe("Fix Before Filing");
    expect(BUCKET_DISPLAY["critical-risk"]).toBe("Critical Risk");
  });

  it("null bucket handled safely", () => {
    const row = mapBoundaryOccurrenceToView(makeBoundaryOccurrence({ bucket: null }));
    expect(row.bucket).toBeNull();
    // grouping handles null bucket
    const groups = groupOccurrencesByBucket([row]);
    expect(groups[0].bucket).toBe("unbucketed");
  });

  it("no consumer bucket derivation from severity", () => {
    // Verify that the view-model does not change bucket based on severity
    const highRow = mapBoundaryOccurrenceToView(
      makeBoundaryOccurrence({ severity: "HIGH", bucket: "noted" })
    );
    expect(highRow.bucket).toBe("noted"); // bucket preserved as-is, not derived from HIGH
  });
});

// ═══════════════════════════════════════════════════════════════
// Test 7 — report model truth
// ═══════════════════════════════════════════════════════════════
describe("buildExecutiveReportModel", () => {
  const cal = makeCalibratedResult();
  const report = buildExecutiveReportModel(cal);

  it("report model summary matches calibrated summary", () => {
    expect(report.summary.composite).toBe(74);
    expect(report.summary.verdictLabel).toBe("WARN");
    expect(report.summary.structural).toBe(78);
  });

  it("report findings originate from calibrated occurrences", () => {
    expect(report.findings).toHaveLength(2);
    expect(report.findings[0].id).toBe("occ-001");
  });

  it("report does not recompute verdict", () => {
    // Verdict comes directly from calibrated.verdict.label
    expect(report.summary.verdictLabel).toBe(cal.verdict.label);
  });

  it("report does not recompute bucket", () => {
    // Bucket comes from occurrence row
    const fixFindings = report.findings.filter(f => f.bucket === "fix_before_filing");
    expect(fixFindings.length).toBeGreaterThanOrEqual(1);
  });

  it("report buckets come from occurrence grouping", () => {
    expect(report.buckets.length).toBeGreaterThanOrEqual(1);
  });
});

// ═══════════════════════════════════════════════════════════════
// Test 8 — certificate truth
// ═══════════════════════════════════════════════════════════════
describe("certificate truth (via view-model)", () => {
  const cal = makeCalibratedResult();
  const vm = buildExecutiveConsumerViewModel(cal);

  it("certificate composite matches calibrated", () => {
    expect(vm.summary.composite).toBe(cal.scores.composite);
  });

  it("certificate verdict matches calibrated", () => {
    expect(vm.summary.verdictLabel).toBe(cal.verdict.label);
  });

  it("certificate counts match calibrated metadata", () => {
    expect(vm.summary.occurrenceCount).toBe(cal.metadata.occurrenceCount);
    expect(vm.summary.activeOccurrenceCount).toBe(cal.metadata.activeOccurrenceCount);
  });

  it("no independent threshold logic — overriddenByGate from calibrated", () => {
    expect(vm.summary.overriddenByGate).toBe(cal.verdict.overriddenByGate);
  });
});

// ═══════════════════════════════════════════════════════════════
// Test 9 — legacyProjection is not primary
// ═══════════════════════════════════════════════════════════════
describe("legacyProjection is not primary", () => {
  it("safeGetCalibratedResult prefers calibrated when present", () => {
    const cal = makeCalibratedResult();
    const response = {
      ok: true,
      calibrated: cal,
      result: { scores: { structural_integrity: 0, evidence_support: 0, exposure_risk: 0 }, verdict: "FAIL" },
    };
    const result = safeGetCalibratedResult(response);
    expect(result).toBe(cal);
    expect(result!.scores.composite).toBe(74); // calibrated composite, not legacy
  });

  it("returns null when calibrated is absent (forces fallback)", () => {
    const response = {
      ok: true,
      result: { scores: { structural_integrity: 50 }, verdict: "PASS" },
    };
    expect(safeGetCalibratedResult(response)).toBeNull();
  });
});

// ═══════════════════════════════════════════════════════════════
// Test 10 — full flow regression with hostile sample
// ═══════════════════════════════════════════════════════════════
describe("full flow regression", () => {
  it("handles hostile response with empty occurrences without crash", () => {
    const cal = makeCalibratedResult({}, []);
    const vm = buildExecutiveConsumerViewModel(cal);
    expect(vm.findings.all).toHaveLength(0);
    expect(vm.findings.active).toHaveLength(0);
    expect(vm.findings.suppressed).toHaveLength(0);
    expect(vm.findings.byBucket).toHaveLength(0);
    expect(vm.summary.detectorCount).toBe(0);
  });

  it("handles occurrences with empty evidence spans", () => {
    const occ = makeBoundaryOccurrence({ evidenceSpans: [] });
    const cal = makeCalibratedResult({}, [occ]);
    const vm = buildExecutiveConsumerViewModel(cal);
    expect(vm.findings.all[0].evidenceSpans).toHaveLength(0);
  });

  it("handles occurrences with null optional fields", () => {
    const occ = makeBoundaryOccurrence({
      finalSeverity: null,
      scoringChannel: null,
      bucket: null,
      penaltyContribution: null,
      message: null,
      metadata: null,
    });
    const vm = buildExecutiveConsumerViewModel(makeCalibratedResult({}, [occ]));
    const row = vm.findings.all[0];
    // Falls back to severity when finalSeverity is null
    expect(row.severity).toBe("HIGH");
    expect(row.scoringChannel).toBeNull();
    expect(row.bucket).toBeNull();
    expect(row.penaltyContribution).toBeNull();
    expect(row.message).toBeNull();
  });

  it("handles missing document field gracefully", () => {
    const cal = makeCalibratedResult({ document: undefined as any });
    const vm = buildExecutiveConsumerViewModel(cal);
    expect(vm.document.offsetMode).toBe("unknown");
    expect(vm.document.sentenceCount).toBe(0);
  });

  it("counts remain internally consistent", () => {
    const occs = [
      makeBoundaryOccurrence({ id: "a", code: "EXEC_A", bucket: "fix_before_filing" }),
      makeBoundaryOccurrence({ id: "b", code: "EXEC_A", bucket: "fix_before_filing" }),
      makeBoundaryOccurrence({ id: "c", code: "EXEC_B", bucket: "review_and_decide", suppressed: true }),
    ];
    const cal = makeCalibratedResult(
      { metadata: { occurrenceCount: 3, activeOccurrenceCount: 2, detectorCount: 2, generatedAt: "2026-03-27T00:00:00.000Z" } },
      occs
    );
    const vm = buildExecutiveConsumerViewModel(cal);
    expect(vm.findings.all.length).toBe(3);
    expect(vm.findings.active.length).toBe(2);
    expect(vm.findings.suppressed.length).toBe(1);
    expect(vm.findings.active.length + vm.findings.suppressed.length).toBe(vm.findings.all.length);
    expect(vm.summary.detectorCount).toBe(2); // EXEC_A + EXEC_B
  });

  it("rendered buckets match boundary truth exactly", () => {
    const occs = [
      makeBoundaryOccurrence({ id: "a", bucket: "fix_before_filing" }),
      makeBoundaryOccurrence({ id: "b", bucket: "review_and_decide" }),
      makeBoundaryOccurrence({ id: "c", bucket: "noted" }),
    ];
    const cal = makeCalibratedResult({}, occs);
    const vm = buildExecutiveConsumerViewModel(cal);
    const bucketNames = vm.findings.byBucket.map(g => g.bucket).sort();
    expect(bucketNames).toEqual(["fix_before_filing", "noted", "review_and_decide"]);
  });

  it("multiple evidence spans preserved per occurrence", () => {
    const occ = makeBoundaryOccurrence({
      evidenceSpans: [
        { text: "span one", start: 0, end: 8, sentenceIndex: 0 },
        { text: "span two", start: 50, end: 58, sentenceIndex: 3 },
        { text: "span three", start: null, end: null, sentenceIndex: 7 },
      ],
    });
    const vm = buildExecutiveConsumerViewModel(makeCalibratedResult({}, [occ]));
    expect(vm.findings.all[0].evidenceSpans).toHaveLength(3);
  });
});

// ═══════════════════════════════════════════════════════════════
// Test 11 — report model is calibrated-only
// ═══════════════════════════════════════════════════════════════
describe("report model is calibrated-only", () => {
  const cal = makeCalibratedResult();
  const report = buildExecutiveReportModel(cal);

  it("derives findings from calibrated.occurrences", () => {
    expect(report.findings).toHaveLength(2);
    expect(report.findings[0].id).toBe("occ-001");
    expect(report.findings[1].id).toBe("occ-002");
  });

  it("activeFindings derived from suppressed === false", () => {
    expect(report.activeFindings).toHaveLength(1);
    expect(report.activeFindings[0].suppressed).toBe(false);
  });

  it("suppressedFindings derived from suppressed === true", () => {
    expect(report.suppressedFindings).toHaveLength(1);
    expect(report.suppressedFindings[0].suppressed).toBe(true);
  });

  it("no dependency on result.reasons — all fields from calibrated", () => {
    // Every finding field must be traceable to calibrated occurrence row
    const f = report.findings[0];
    expect(f.id).toBe("occ-001");
    expect(f.code).toBe("EXEC_UNSUBSTANTIATED_CLAIM");
    expect(f.severity).toBe("HIGH");
    expect(f.bucket).toBe("fix_before_filing");
    expect(f.scoringChannel).toBe("evidence");
    expect(f.evidenceSpans).toHaveLength(1);
    expect(f.adjustedBy).toHaveLength(1);
  });

  it("counts and buckets match calibrated truth", () => {
    expect(report.summary.composite).toBe(cal.scores.composite);
    expect(report.summary.verdictLabel).toBe(cal.verdict.label);
    expect(report.buckets.length).toBeGreaterThanOrEqual(1);
  });
});

// ═══════════════════════════════════════════════════════════════
// Test 12 — certificate model is calibrated-only
// ═══════════════════════════════════════════════════════════════
describe("certificate model is calibrated-only", () => {
  const cal = makeCalibratedResult();
  const cert = buildExecutiveCertificateModel(cal);

  it("severity counts come from calibrated occurrences", () => {
    // Two occurrences: HIGH and LOW
    expect(cert.severityCounts["HIGH"]).toBe(1);
    expect(cert.severityCounts["LOW"]).toBe(1);
  });

  it("bucket counts come from calibrated occurrences (active only)", () => {
    // Only 1 active occurrence with bucket "fix_before_filing"
    expect(cert.bucketCounts["fix_before_filing"]).toBe(1);
  });

  it("no dependency on result.reasons", () => {
    // All fields come from calibrated
    expect(cert.composite).toBe(cal.scores.composite);
    expect(cert.structural).toBe(cal.scores.structural);
    expect(cert.evidence).toBe(cal.scores.evidence);
    expect(cert.exposure).toBe(cal.scores.exposure);
    expect(cert.verdictLabel).toBe(cal.verdict.label);
    expect(cert.verdictBand).toBe(cal.verdict.band);
    expect(cert.overriddenByGate).toBe(cal.verdict.overriddenByGate);
    expect(cert.occurrenceCount).toBe(cal.metadata.occurrenceCount);
    expect(cert.activeOccurrenceCount).toBe(cal.metadata.activeOccurrenceCount);
    expect(cert.detectorCount).toBe(2);
  });
});

// ═══════════════════════════════════════════════════════════════
// Test 13 — no active fallback when calibrated exists
// ═══════════════════════════════════════════════════════════════
describe("no active fallback when calibrated exists", () => {
  it("requireExecutiveView builds from calibrated when executiveView is null", () => {
    const cal = makeCalibratedResult();
    const ev = requireExecutiveView(cal, null);
    expect(ev).not.toBeNull();
    expect(ev!.summary.composite).toBe(74);
    expect(ev!.findings.all).toHaveLength(2);
  });

  it("requireExecutiveView returns existing executiveView when provided", () => {
    const cal = makeCalibratedResult();
    const existing = buildExecutiveConsumerViewModel(cal);
    const ev = requireExecutiveView(cal, existing);
    expect(ev).toBe(existing);
  });

  it("calibrated present implies executiveView can always be built", () => {
    const cal = makeCalibratedResult();
    // Even with null executiveView, requireExecutiveView produces one
    const ev = requireExecutiveView(cal, null);
    expect(ev).not.toBeNull();
    // Report and certificate models can be built
    const report = buildExecutiveReportModel(cal);
    const cert = buildExecutiveCertificateModel(cal);
    expect(report.findings).toHaveLength(2);
    expect(cert.composite).toBe(74);
  });

  it("export/report/certificate path does not need legacy findings", () => {
    const cal = makeCalibratedResult();
    const report = buildExecutiveReportModel(cal);
    const cert = buildExecutiveCertificateModel(cal);
    // All findings from calibrated, no result.reasons needed
    expect(report.findings.every(f => f.id && f.code && f.severity)).toBe(true);
    expect(Object.values(cert.severityCounts).reduce((a, b) => a + b, 0)).toBe(2);
  });
});

// ═══════════════════════════════════════════════════════════════
// Test 14 — compatibility-only fallback quarantined
// ═══════════════════════════════════════════════════════════════
describe("compatibility-only fallback quarantined", () => {
  it("returns null only when both calibrated and executiveView are absent", () => {
    const ev = requireExecutiveView(null, null);
    expect(ev).toBeNull();
  });

  it("never returns null when calibrated is present", () => {
    const cal = makeCalibratedResult();
    const ev = requireExecutiveView(cal, null);
    expect(ev).not.toBeNull();
  });

  it("safeGetCalibratedResult returns null only when genuinely absent", () => {
    expect(safeGetCalibratedResult({ ok: true })).toBeNull();
    expect(safeGetCalibratedResult({})).toBeNull();
    expect(safeGetCalibratedResult(null)).toBeNull();
  });
});

// ═══════════════════════════════════════════════════════════════
// Test 15 — no stale legacy consumer path remains
// ═══════════════════════════════════════════════════════════════
describe("no stale legacy consumer path remains", () => {
  it("active Executive report path uses calibrated findings only", () => {
    const cal = makeCalibratedResult();
    const report = buildExecutiveReportModel(cal);
    // Report findings all have calibrated-derived fields
    for (const f of report.findings) {
      expect(f.id).toBeTruthy();
      expect(f.code).toBeTruthy();
      expect(f.severity).toBeTruthy();
      expect(typeof f.suppressed).toBe("boolean");
    }
  });

  it("active Executive certificate path uses calibrated counts only", () => {
    const cal = makeCalibratedResult();
    const cert = buildExecutiveCertificateModel(cal);
    // All counts derived from calibrated
    const totalSevCount = Object.values(cert.severityCounts).reduce((a, b) => a + b, 0);
    expect(totalSevCount).toBe(cal.occurrences.length);
  });

  it("active Executive UI path has executiveView available from calibrated", () => {
    const cal = makeCalibratedResult();
    const ev = requireExecutiveView(cal, null);
    expect(ev).not.toBeNull();
    // UI summary is from calibrated
    expect(ev!.summary.composite).toBe(cal.scores.composite);
    expect(ev!.summary.verdictLabel).toBe(cal.verdict.label);
  });
});

// ═══════════════════════════════════════════════════════════════
// Test 16 — report/certificate parity with executiveView
// ═══════════════════════════════════════════════════════════════
describe("report/certificate parity with executiveView", () => {
  const cal = makeCalibratedResult();
  const ev = buildExecutiveConsumerViewModel(cal);
  const report = buildExecutiveReportModel(cal);
  const cert = buildExecutiveCertificateModel(cal);

  it("summary numbers in report match executiveView.summary", () => {
    expect(report.summary.composite).toBe(ev.summary.composite);
    expect(report.summary.structural).toBe(ev.summary.structural);
    expect(report.summary.evidence).toBe(ev.summary.evidence);
    expect(report.summary.exposure).toBe(ev.summary.exposure);
    expect(report.summary.verdictLabel).toBe(ev.summary.verdictLabel);
  });

  it("findings counts match executiveView.findings", () => {
    expect(report.findings.length).toBe(ev.findings.all.length);
    expect(report.activeFindings.length).toBe(ev.findings.active.length);
    expect(report.suppressedFindings.length).toBe(ev.findings.suppressed.length);
  });

  it("certificate numbers match executiveView.summary", () => {
    expect(cert.composite).toBe(ev.summary.composite);
    expect(cert.verdictLabel).toBe(ev.summary.verdictLabel);
    expect(cert.occurrenceCount).toBe(ev.summary.occurrenceCount);
    expect(cert.activeOccurrenceCount).toBe(ev.summary.activeOccurrenceCount);
    expect(cert.detectorCount).toBe(ev.summary.detectorCount);
  });

  it("bucket counts match grouped engine bucket truth", () => {
    const evBucketTotal = ev.findings.byBucket.reduce((sum, g) => sum + g.count, 0);
    const certBucketTotal = Object.values(cert.bucketCounts).reduce((a, b) => a + b, 0);
    expect(certBucketTotal).toBe(evBucketTotal);
  });

  it("no client-side recomputation is happening", () => {
    // All values trace back to calibrated directly
    expect(cert.composite).toBe(cal.scores.composite);
    expect(report.summary.composite).toBe(cal.scores.composite);
    expect(cert.verdictLabel).toBe(cal.verdict.label);
    expect(report.summary.verdictLabel).toBe(cal.verdict.label);
  });
});
