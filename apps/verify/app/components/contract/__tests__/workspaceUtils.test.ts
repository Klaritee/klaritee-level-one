import type { ContractFinding, Section } from "@/app/lib/verify/lenses/contract/types";
import { buildHighlightMap, resolveSectionIndexForFinding, resolveSectionIndexForStart } from "../workspaceUtils";

function makeFinding(overrides: Partial<ContractFinding> = {}): ContractFinding {
  return {
    code: "CONTRACT_TEST_FINDING",
    severity: "MED",
    severity_raw: 50,
    why: "Test finding",
    evidence: [],
    tags: [],
    occurrences: [],
    contractCategory: "structural",
    ...overrides,
  };
}

const sections: Section[] = [
  {
    id: "section-1",
    number: "1",
    title: "Intro",
    level: 1,
    parentId: null,
    bodyText: "intro",
    sourceSpan: { start: 0, end: 49, text: "intro" },
  },
  {
    id: "section-2",
    number: "2",
    title: "Payment",
    level: 1,
    parentId: null,
    bodyText: "payment",
    sourceSpan: { start: 50, end: 120, text: "payment" },
  },
];

describe("workspaceUtils", () => {
  describe("resolveSectionIndexForStart", () => {
    it("returns the matching section index for an anchored start offset", () => {
      expect(resolveSectionIndexForStart(sections, 15)).toBe(0);
      expect(resolveSectionIndexForStart(sections, 75)).toBe(1);
    });

    it("treats section end offsets as inclusive", () => {
      expect(resolveSectionIndexForStart(sections, 49)).toBe(0);
      expect(resolveSectionIndexForStart(sections, 120)).toBe(1);
    });

    it("returns undefined when the start offset is missing or out of range", () => {
      expect(resolveSectionIndexForStart(sections, undefined)).toBeUndefined();
      expect(resolveSectionIndexForStart(sections, 500)).toBeUndefined();
    });
  });

  describe("resolveSectionIndexForFinding", () => {
    it("uses the first occurrence anchor when selecting a finding", () => {
      const finding = makeFinding({
        occurrences: [
          { id: "occ-1", start: 78, end: 92, text: "payment clause" },
          { id: "occ-2", start: 10, end: 20, text: "secondary clause" },
        ],
      });

      expect(resolveSectionIndexForFinding(sections, finding)).toBe(1);
    });
  });

  describe("buildHighlightMap", () => {
    it("filters invalid spans and sorts equal starts by severity priority", () => {
      const lowFinding = makeFinding({
        code: "LOW_FINDING",
        severity: "LOW",
        occurrences: [{ id: "occ-low", start: 10, end: 18, text: "low" }],
      });
      const criticalFinding = makeFinding({
        code: "CRITICAL_FINDING",
        severity: "CRITICAL",
        occurrences: [{ id: "occ-critical", start: 10, end: 15, text: "critical" }],
      });
      const invalidFinding = makeFinding({
        code: "INVALID_FINDING",
        severity: "HIGH",
        occurrences: [
          { id: "occ-invalid-1", start: -1, end: 3, text: "invalid" },
          { id: "occ-invalid-2", start: 30, end: 30, text: "invalid" },
        ],
      });

      const highlights = buildHighlightMap([lowFinding, criticalFinding, invalidFinding]);

      expect(highlights).toHaveLength(2);
      expect(highlights[0].finding.code).toBe("CRITICAL_FINDING");
      expect(highlights[1].finding.code).toBe("LOW_FINDING");
    });
  });
});
