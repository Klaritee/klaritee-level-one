import { extractObligations } from "../extractObligations";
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

describe("extractObligations", () => {
  it("extracts shall obligations with known actor", () => {
    const section = makeSection(
      "The Vendor shall deliver all goods within 30 days of the order date."
    );
    const obls = extractObligations([section], []);
    expect(obls).toHaveLength(1);
    expect(obls[0].obligor).toMatch(/Vendor/i);
    expect(obls[0].action).toBeTruthy();
    expect(obls[0].trigger).toMatch(/within 30 days/i);
  });

  it("extracts must obligations", () => {
    const section = makeSection(
      "The Customer must provide written notice prior to cancellation."
    );
    const obls = extractObligations([section], []);
    expect(obls).toHaveLength(1);
    expect(obls[0].obligor).toMatch(/Customer/i);
  });

  it("does not capture may (rights, not obligations)", () => {
    const section = makeSection(
      "The Vendor may terminate this agreement at any time."
    );
    const obls = extractObligations([section], []);
    expect(obls).toHaveLength(0);
  });

  it("sets actor to unknown when unresolvable", () => {
    const section = makeSection(
      "It shall be completed no later than December 31, 2025."
    );
    const obls = extractObligations([section], []);
    expect(obls).toHaveLength(1);
    expect(obls[0].obligor).toBe("unknown");
  });
});
