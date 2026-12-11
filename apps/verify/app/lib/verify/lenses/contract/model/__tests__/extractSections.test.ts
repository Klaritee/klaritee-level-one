import { extractSections } from "../extractSections";

describe("extractSections", () => {
  it("parses numbered headings (1., 1.1, 2.)", () => {
    const raw = [
      "1. Introduction",
      "This is the intro paragraph.",
      "",
      "1.1 Background",
      "Some background text here.",
      "",
      "2. Terms and Conditions",
      "The terms follow.",
    ].join("\n");

    const sections = extractSections(raw);
    expect(sections).toHaveLength(3);
    expect(sections[0].number).toBe("1");
    expect(sections[0].title).toBe("Introduction");
    expect(sections[0].level).toBe(1);
    expect(sections[0].parentId).toBeNull();
    expect(sections[0].bodyText).toContain("intro paragraph");

    expect(sections[1].number).toBe("1.1");
    expect(sections[1].level).toBe(2);
    expect(sections[1].parentId).toBe("section-1");

    expect(sections[2].number).toBe("2");
    expect(sections[2].level).toBe(1);
    expect(sections[2].parentId).toBeNull();
  });

  it("parses ARTICLE headings", () => {
    const raw = [
      "ARTICLE I Definitions",
      'The term "Company" means Acme Corp.',
      "",
      "ARTICLE II Obligations",
      "The Vendor shall deliver goods.",
    ].join("\n");

    const sections = extractSections(raw);
    expect(sections).toHaveLength(2);
    expect(sections[0].number).toBe("ARTICLE I");
    expect(sections[0].title).toBe("Definitions");
    expect(sections[0].level).toBe(1);
    expect(sections[1].number).toBe("ARTICLE II");
    expect(sections[1].title).toBe("Obligations");
  });

  it("parses ALL CAPS headings", () => {
    const raw = [
      "TERMS AND CONDITIONS",
      "The following terms apply to this agreement.",
      "",
      "PAYMENT OBLIGATIONS",
      "All payments are due within 30 days.",
    ].join("\n");

    const sections = extractSections(raw);
    expect(sections).toHaveLength(2);
    expect(sections[0].title).toBe("TERMS AND CONDITIONS");
    expect(sections[1].title).toBe("PAYMENT OBLIGATIONS");
  });

  it("returns one section for documents with no headings", () => {
    const raw =
      "This is a plain contract with no headings. " +
      "All terms apply as stated herein. " +
      "The parties agree to the following.";

    const sections = extractSections(raw);
    expect(sections).toHaveLength(1);
    expect(sections[0].title).toBe("(Full Document)");
    expect(sections[0].number).toBe("");
    expect(sections[0].bodyText).toBe(raw);
    expect(sections[0].sourceSpan.start).toBe(0);
    expect(sections[0].sourceSpan.end).toBe(raw.length);
  });

  it("preserves document order and sourceSpan anchors", () => {
    const raw = [
      "SECTION 1 Overview",
      "Overview body.",
      "",
      "SECTION 2 Scope",
      "Scope body.",
    ].join("\n");

    const sections = extractSections(raw);
    expect(sections).toHaveLength(2);
    // Section 2 starts after section 1
    expect(sections[1].sourceSpan.start).toBeGreaterThan(
      sections[0].sourceSpan.start
    );
    expect(sections[0].sourceSpan.text).toContain("Overview");
    expect(sections[1].sourceSpan.text).toContain("Scope");
  });
});
