import { extractDefinitions } from "../extractDefinitions";
import type { Section } from "../../types";

function makeSection(bodyText: string, id = "section-1"): Section {
  return {
    id,
    number: "1",
    title: "Test",
    level: 1,
    parentId: null,
    bodyText,
    sourceSpan: { start: 0, end: bodyText.length, text: bodyText },
  };
}

describe("extractDefinitions", () => {
  it('detects "Term" means ... pattern', () => {
    const section = makeSection(
      '"Confidential Information" means any proprietary data disclosed by either party.'
    );
    const defs = extractDefinitions([section]);
    expect(defs).toHaveLength(1);
    expect(defs[0].term).toBe("Confidential Information");
    expect(defs[0].meaning).toContain("proprietary data");
  });

  it('detects "Term" shall mean ... pattern', () => {
    const section = makeSection(
      '"Effective Date" shall mean the date on which this Agreement is executed.'
    );
    const defs = extractDefinitions([section]);
    expect(defs).toHaveLength(1);
    expect(defs[0].term).toBe("Effective Date");
  });

  it("detects parenthetical definitions", () => {
    const section = makeSection(
      'The "Services" (as defined in Section 2) shall be delivered promptly.'
    );
    const defs = extractDefinitions([section]);
    expect(defs).toHaveLength(1);
    expect(defs[0].term).toBe("Services");
    expect(defs[0].meaning).toContain("as defined in Section 2");
  });
});
