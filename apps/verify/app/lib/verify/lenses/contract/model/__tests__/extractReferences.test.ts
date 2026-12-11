import { extractReferences } from "../extractReferences";
import type { Section } from "../../types";

function makeSections(): Section[] {
  return [
    {
      id: "section-1",
      number: "1",
      title: "Definitions",
      level: 1,
      parentId: null,
      bodyText: "Terms are defined in this section.",
      sourceSpan: { start: 0, end: 50, text: "1. Definitions\nTerms are defined in this section." },
    },
    {
      id: "section-2",
      number: "2",
      title: "Obligations",
      level: 1,
      parentId: null,
      bodyText: "As described in Section 1, the Vendor shall comply. See also Section 99 for details.",
      sourceSpan: {
        start: 51,
        end: 150,
        text: "2. Obligations\nAs described in Section 1, the Vendor shall comply. See also Section 99 for details.",
      },
    },
  ];
}

describe("extractReferences", () => {
  it("resolves a valid cross-reference", () => {
    const sections = makeSections();
    const raw = sections.map((s) => s.sourceSpan.text).join("\n");
    const refs = extractReferences(raw, sections);

    const resolved = refs.find(
      (r) => r.toTarget.includes("1") && r.isResolved
    );
    expect(resolved).toBeDefined();
    expect(resolved!.isResolved).toBe(true);
  });

  it("flags a broken cross-reference", () => {
    const sections = makeSections();
    const raw = sections.map((s) => s.sourceSpan.text).join("\n");
    const refs = extractReferences(raw, sections);

    const broken = refs.find(
      (r) => r.toTarget.includes("99") && !r.isResolved
    );
    expect(broken).toBeDefined();
    expect(broken!.isResolved).toBe(false);
  });
});
